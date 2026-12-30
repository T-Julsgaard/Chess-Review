// Browser-side driver for a fresh, test-only extension.
import {browserAPI} from './browser-compat.js';
const store=browserAPI.storage.local;
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const report=entry=>fetch(endpoint,{method:'POST',body:JSON.stringify(entry)});
const pgn='[WhiteElo "1500"]\n[BlackElo "1500"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6 8. c3 O-O 9. h3 Nb8 10. d4 Nbd7 *';
const check=(condition,message)=>{if(!condition)throw Error(message);};
let stage='startup';
async function until(fn,reason) {
  const begin=Date.now();
  while(Date.now()-begin<18000){const value=await fn();if(value)return value;await wait(40);}
  throw Error('Timed out: '+reason);
}
const saved=async id=>(await store.get('analysis:'+id))['analysis:'+id];
const library=async id=>(await store.get('library')).library?.find(r=>r.id===id);
const roots=r=>r.bests.slice(0,-1);
const fingerprint=r=>JSON.stringify(roots(r).map(b=>[b.bestmove,b.score,b.playedScore,b.ratingEvidence]));
async function open(id,mode) {
  stage=id+'-'+mode;
  await store.set({settingsResetFor040:true,tabStylesResetFor050:true,
    settings:{enginePath:'sf19lite',ratingMode:'context',engineDepth:8,engineHash:16,engineSkill:20,
      ...(mode==='slow'?{}:{engineWorkers:1}),classifyLines:1,depthBumped:true,sound:false,coachPlain:true,uiAnim:false},
    ['job:'+id]:{pgn,meta:{gameId:id},source:'pgn'}});
  const frame=document.createElement('iframe');
  frame.style='width:1680px;height:1000px';
  frame.src='analysis.html?fault='+mode+'#'+id;
  document.body.append(frame);
  const api=await until(()=>frame.contentWindow?.recovery,'analysis module');
  const trace=frame.contentWindow.recoveryTrace;
  const s=api.S;
  await report({stage,frame:'mounted'});
  const ready=async()=>{
    await until(()=>s.total===20&&!s.analyzing&&(s.analysisError||s.completed===20),'completion');
    check(!s.analysisError&&s.bests.every(Boolean)&&s.evals.every(Boolean),'partial analysis');
    check([s.calibrated.w.rating,s.calibrated.b.rating].every(Number.isFinite),'missing estimate');
    const r=await until(async()=>{
      const record=await saved(id);
      return record?.engineBuild===s.bests[0].calibration.build&&record;
    },'saved review');
    check(r.pgn===pgn&&r.bests.length===21&&r.evals.every(Boolean)&&roots(r).every(b=>b.calibration.build===r.engineBuild),'mixed saved builds');
    check((await library(id))?.pgn===pgn,'missing library PGN');
    return r;
  };
  return {api,s,trace,ready,frame,close:()=>frame.remove()};
}

try {
  await report({stage,ua:navigator.userAgent});
  const control=await open('control','slow');
  const reference=await control.ready();
  check(reference.engineBuild==='sf19lite'&&control.trace.delayed>=20,'slow fixture missing');
  check(control.s.settings.engineWorkers===1,'unexpected worker default');
  await report({case:'delayed',delayedSearches:control.trace.delayed,workers:control.s.settings.engineWorkers});
  control.close();
  const matches=r=>check(fingerprint(r)===fingerprint(reference),'changed scores');
  for(const mode of ['crash','critical','timeout']){
    const x=await open(mode,mode);
    await until(()=>x.s.analysisError,'failure');
    const completed=roots(x.s).filter(Boolean).length;
    check(completed>0&&completed<20&&x.trace.fired,'fault must interrupt a partially complete run');
    check(!await saved(mode)&&!await library(mode),'partial record was saved');
    check(!x.frame.contentDocument.body.innerText.includes('SYNTHETIC_FAULT_TOKEN'),'marker visible');
    if(mode==='timeout')check(x.trace.deadlines===1,'deadline injection skipped');
    const retry=await until(()=>Array.from(x.frame.contentDocument.querySelectorAll('button'))
      .find(b=>b.textContent.trim()==='Retry analysis'),'retry button');
    retry.click();
    matches(await x.ready());
    await report({case:mode,completed,retry:true,identical:true,deadlines:x.trace.deadlines});
    x.close();
  }
  const interrupted=await open('resume','hold');
  await until(()=>interrupted.trace.fired,'blocked review');
  const refs=roots(interrupted.s).filter(Boolean);
  check(refs.length>0&&refs.length<20&&!await saved('resume'),'unexpected partial review');
  const generation=interrupted.s.batchGen;
  interrupted.api.startAnalysis({preserveCompleted:true});
  matches(await interrupted.ready());
  check(generation!==interrupted.s.batchGen&&refs.every((r,i)=>r===interrupted.s.bests[i]),'did not preserve completed prefix');
  await report({case:'replace stalled run',retained:refs.length,identical:true});
  interrupted.close();
  const first=await open('restart','hold');
  await until(()=>first.trace.fired,'before closing');
  first.close();await wait(100);
  check(!await saved('restart')&&!await library('restart'),'partial review persisted on close');
  const fresh=await open('restart','clean');
  matches(await fresh.ready());
  check(!fresh.s.restoredAnalysis,'unexpected restored partial');
  await report({case:'close and reopen',identical:true});
  fresh.close();
  const legacy=await open('legacy','fallback');
  const original=await legacy.ready();
  check(legacy.trace.fired&&original.engineBuild==='nnue','fallback did not occur');
  const helper=await legacy.api.getHelperEngine();
  check(helper.buildKey==='sf19lite','helper did not recover');
  await legacy.api.saveToLibrary();
  const resaved=await saved('legacy');
  check(resaved.engineBuild==='nnue'&&fingerprint(resaved)===fingerprint(original),'helper changed review');
  legacy.api.resetHelperEngine();
  legacy.close();
  delete resaved.engineBuild;
  await store.set({'analysis:legacy':resaved});
  const restored=await open('legacy','clean');
  await until(()=>restored.s.restoredAnalysis,'missing build inferred');
  const label=restored.api.activeEngineName();
  check(restored.s.activeEngineBuild==='nnue'&&restored.s.engineFallbackBuild==='nnue'&&label.includes('fallback'),'incorrect saved label');
  await report({case:'fallback and missing metadata',label,helper:helper.buildKey});
  restored.close();
  await store.set({'analysis:legacy':{...original,engineBuild:'sf19lite'}});
  const conflict=await open('legacy','hold');
  await until(()=>conflict.trace.fired,'conflicting metadata detection');
  check(!conflict.s.restoredAnalysis&&fingerprint(await saved('legacy'))===fingerprint(original),'legacy changed before completion');
  conflict.close();
  await wait(100);
  check(fingerprint(await saved('legacy'))===fingerprint(original),'legacy changed on interrupted close');
  // No resume, click, repair or explicit save. Let a second ordinary opening finish.
  const automatic=await open('legacy','clean');
  await until(async()=>fingerprint(await saved('legacy'))===fingerprint(reference),'automatic replacement saved');
  matches(await automatic.ready());
  check(!automatic.s.restoredAnalysis&&automatic.trace.go>0,'expected fresh work after reopening');
  check(fingerprint(original)!==fingerprint(reference),'fixtures did not distinguish scoring builds');
  await report({case:'conflicting metadata',retainedWhileInterrupted:true,automaticReanalysis:true,
    legacyScoresReplacedOnOrdinaryOpen:true,searches:automatic.trace.go});
  automatic.close();
  await report({done:true,ok:true});
}catch(error){
  const w=document.querySelector('iframe')?.contentWindow;
  const s=w?.recovery?.S;
  await report({done:true,ok:false,stage,error:error.message,trace:w?.recoveryTrace,
    total:s?.total,analyzing:s?.analyzing,errorState:s?.analysisError,completed:s?.completed});
}
