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
const canonical=v=>JSON.stringify(v,(_key,x)=>x&&typeof x==='object'&&!Array.isArray(x)
  ?Object.fromEntries(Object.keys(x).sort().map(k=>[k,x[k]])):x);
const fingerprint=r=>canonical(roots(r).map(b=>[b.bestmove,b.score,b.playedScore,b.ratingEvidence]));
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

const change=(v,fn)=>{const copy=structuredClone(v);fn(copy);return copy;};
const mutations={
  mixed:r=>{r.bests[6].calibration.build='nnue';},
  incomplete:r=>{r.bests[7]=null;},
  stale:r=>{r.bests[9].calibration.version='old';},
  settings:r=>{r.settingsKey='bad';},
  role:r=>{r.bests[6].calibration.contextVersion='old';},
  nodes:r=>{r.bests[14].calibration.nodes=1;},
  wdl:r=>{r.bests[4].ratingEvidence.best.wdl=[1,1,1];},
  illegal:r=>{r.bests[3].bestmove='a1a1';},
  evaluation:r=>{r.evals[4].cp+=99;},
  truncated:r=>{r.evals.pop();},
  unknown:r=>{r.engineBuild='unsupported';},
  pgn:r=>{r.pgn+=' changed';},
  rating:r=>{delete r.bests[5].ratingEvidence;},
  tag:r=>{delete r.bests[5].calibration;},
  depth:r=>{r.depth=11;},
  finalScore:r=>{r.evals.at(-1).cp+=99;},
  finalBuild:r=>{r.bests.at(-1).calibration={build:'nnue'};},
  finalMove:r=>{r.bests.at(-1).bestmove='a1a1';},
  protocol:r=>{const key=JSON.parse(r.settingsKey);key[0]='old';r.settingsKey=JSON.stringify(key);},
  missingSettings:r=>{delete r.settingsKey;},
};
async function retry(x){
  const button=await until(()=>Array.from(x.frame.contentDocument.querySelectorAll('button'))
    .find(b=>b.textContent.trim()==='Retry analysis'),'retry button');
  button.click();
}
try {
  await report({stage,ua:navigator.userAgent});
  const control=await open('control','clean');
  const reference=await control.ready();
  check(reference.engineBuild==='sf19lite','missing SF19 reference');
  check(control.api.canMountSavedReview(reference),'SF19 reference rejected');
  for(const [name,mutate] of Object.entries(mutations)){
    check(!control.api.canMountSavedReview(change(reference,mutate)),'accepted '+name);
  }
  await report({case:'rejected invalid fixtures',names:Object.keys(mutations)});
  control.close();
  const fallback=await open('legacy','fallback');
  const legacy=await fallback.ready();
  check(fallback.trace.fired&&legacy.engineBuild==='nnue','fallback did not occur');
  check(fallback.api.canMountSavedReview(legacy),'SF18 fallback rejected');
  check(!fallback.api.canMountSavedReview(change(legacy,r=>{r.bests[6].calibration.qualityVersion='bad';})),'stale quality accepted');
  fallback.close();
  for(const [id,original,header] of [['legacy',legacy,'sf19lite'],['legacy',legacy,null],['control',reference,'nnue']]){
    const record=change(original,r=>{if(header)r.engineBuild=header;else delete r.engineBuild;});
    const key='analysis:'+id;
    const list=(await store.get('library')).library;
    list.find(row=>row.id===id).fav=true;
    await store.set({[key]:record,library:list});
    const before=JSON.stringify(await saved(id));
    const x=await open(id,'clean');
    await until(()=>x.s.restoredAnalysis||x.s.protectSavedReview,'stored review');
    await wait(300);
    check(x.s.restoredAnalysis&&!x.s.protectSavedReview&&x.s.activeEngineBuild===original.engineBuild,'incorrect restoration');
    const label=x.api.activeEngineName();
    if(id==='legacy')check(label.includes('fallback'),'incorrect saved label');
    check(!x.trace.go&&!x.trace.starts&&fingerprint(x.s)===fingerprint(original),'worker or changed score on open');
    check(JSON.stringify(await saved(id))===before,'implicit save');
    const helper=await x.api.getHelperEngine();
    check(helper.buildKey==='sf19lite','helper did not recover');
    x.api.resetHelperEngine();
    await x.api.saveToLibrary();
    const resaved=await saved(id);
    check(resaved.engineBuild===original.engineBuild&&fingerprint(resaved)===fingerprint(original),'incorrect explicit save');
    check((await library(id)).fav,'lost favorite');
    await report({case:'restored',id,header,label,startsOnOpen:0,resaved:resaved.engineBuild});
    x.close();
  }
  for(const [name,action] of [['mixed','interrupt'],['incomplete','none'],['settings','none'],['stale','finish']]){
    await store.set({'analysis:control':change(reference,mutations[name])});
    const snapshot=async()=>JSON.stringify([await saved('control'),await library('control')]);
    const before=await snapshot();
    const x=await open('control',action==='interrupt'?'hold':'clean');
    stage=name+'-'+action;
    await until(()=>x.s.protectSavedReview&&x.s.analysisError,'protection');
    await wait(300);
    check(!x.trace.starts&&!x.s.restoredAnalysis&&!x.s.analyzing,'automatic search or restore');
    check(x.frame.contentDocument.querySelector('.review-save-status')?.hidden===false,'warning missing');
    check(before===await snapshot(),'automatic replacement');
    if(action!=='none'){
      await retry(x);
      if(action==='interrupt'){
        await until(()=>x.trace.fired,'held search');
        x.api.closeReviewGame();
        await wait(300);
        check(!x.s.analyzing&&!x.s.protectSavedReview,'close did not clear state');
      }else{
        await until(()=>!x.s.analyzing&&!x.s.analysisError&&x.s.completed===20,'temporary completion');
        check(fingerprint(x.s)===fingerprint(reference),'changed temporary scores at '+roots(x.s).findIndex((b,i)=>canonical(b.score)!==canonical(reference.bests[i].score)));
        check(await x.api.saveToLibrary()===false,'explicit temporary save');
        await x.api.applyGame({pgn,meta:{gameId:'fresh'},source:'pgn'});
        await until(()=>saved('fresh'),'save after switching games');
        check(!x.s.protectSavedReview,'protection leaked');
        const mate='1. f3 e5 2. g4 Qh4# 0-1';
        await x.api.applyGame({pgn:mate,meta:{gameId:'mate'},source:'pgn'});
        const finished=await until(()=>saved('mate'),'checkmate review');
        check(x.api.canMountSavedReview(finished),'terminal board rejected');
        check(!x.api.canMountSavedReview(change(finished,r=>{r.evals.at(-1).mate*= -1;})),'incorrect terminal score accepted');
      }
    }
    await wait(150);
    check(before===await snapshot(),'original changed');
    await report({case:'protected',name,action,unchanged:true});
    x.close();
  }
  await report({done:true,ok:true});
}catch(error){
  const w=document.querySelector('iframe')?.contentWindow;
  const s=w?.recovery?.S;
  await report({done:true,ok:false,stage,error:error.message,trace:w?.recoveryTrace,
    total:s?.total,analyzing:s?.analyzing,errorState:s?.analysisError,completed:s?.completed});
}
