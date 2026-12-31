// The launcher prepends the original preservation client's helpers for real
// 20-ply reference reviews, storage reads, fingerprints and frame handoff.
const doc=x=>x.frame.contentDocument;
const select=(x,css)=>doc(x).querySelector(css);
const fault=x=>x.frame.contentWindow.storageFault;
const textOf=(x,css)=>select(x,css)?.textContent;
const eq=(a,b)=>canonical(a)===canonical(b);
const alter=(v,fn)=>{const copy=structuredClone(v);fn(copy);return copy;};
const full=async id=>[await saved(id),await library(id)];
const pending=x=>Array.from(x.api.pending.values()).filter(v=>v.failed);
const quota='QUOTA_BYTES quota exceeded';
let template;
async function seed(id,record){
  const rows=(await store.get('library')).library.filter(row=>row.id!==id);
  const rec={...template,id,meta:{gameId:id,libraryId:id},solved:true,fav:true};
  await store.set({['analysis:'+id]:record,library:[rec,...rows]});
  return rec;
}
async function restored(id='reference'){
  // Iframes share this disposable top-level tab's session storage. Clear the
  // previous frame's handoff so every opener resolves the intended game.
  sessionStorage.removeItem('job:'+id);
  const x=await open(id,'clean');
  await until(()=>x.s.restoredAnalysis,'restore '+id);
  check(x.s.meta.gameId===id&&!x.s.protectSavedReview&&x.s.activeEngineBuild==='sf19lite','invalid reference');
  return x;
}
async function storageRetry(x){
  const button=await until(()=>select(x,'.review-save-status button'),'retry save button');
  check(button.textContent==='Retry saving','wrong status');
  button.click();
  await until(()=>!pending(x).length||pending(x).some(p=>p.conflict),'retry completion');
}
async function imports(x,ids,firstPgn){
  const hooks=x.api.libraryImportHooks;
  hooks.gap=0;
  const games=ids.map((id,i)=>({
    white:'River',black:'Guest'+id,date:Math.floor(Date.now()/1000)-i,
    pgn:'[White "River"]\n[Black "Guest'+id+'"]\n[Result "1-0"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 1-0',
    result:'w',speed:'blitz',meta:{gameId:id,timeClass:'blitz'},
  }));
  if(firstPgn)games[0].pgn=firstPgn;
  hooks.archive=()=>async(month,signal,publish)=>{
    if(!signal.aborted&&month.getUTCMonth()===new Date().getUTCMonth())publish(games);
  };
  select(x,'.lib-import-btn').click();
  await until(()=>select(x,'#libraryImport').dataset.state==='form','import form');
  const input=select(x,'.li-input');
  input.value='River';
  input.dispatchEvent(new x.frame.contentWindow.Event('input'));
  await until(()=>textOf(x,'.li-go').startsWith('Import '+ids.length+' '),'import count');
  select(x,'.li-form').requestSubmit();
}
const waitDone=async x=>{
  await until(()=>select(x,'#libraryImport').dataset.state==='done','import completion');
  return {headline:textOf(x,'.li-head'),message:textOf(x,'.li-game')};
};
try{
  const c=await open('reference','clean');
  const ref=await c.ready();
  template=await library('reference');
  check(ref.engineBuild==='sf19lite'&&c.frame.contentWindow.navigator.locks?.request,'web locks unavailable');
  await report({case:'start',proposal,ua:navigator.userAgent,locks:true});
  if(proposal)await report({case:'guard read and compare',cost:await c.api.storageProbe()});
  c.close();

  // Two independent analysis documents update different keys concurrently.
  await seed('peer',ref);
  const a=await restored(),b=await restored('peer');
  stage='different keys';
  const results=await Promise.all([a.api.saveToLibrary(),b.api.saveToLibrary(),a.api.toggleFav('peer')]);
  check(results.every(Boolean)&&!(await library('peer')).fav&&(await library('peer')).solved,'lost update');
  check(eq(await saved('peer'),ref)&&eq(await saved('reference'),ref),'scores changed');
  await report({case:stage,bothSaved:true,favoriteMerged:true});
  a.close();b.close();

  // Hold the real library lock so two auto-saves for a brand new game both
  // queue before either writer can commit. Real engine runs remain sequential.
  const key='fresh-race';
  let first,second;
  await navigator.locks.request('chess-review-library',async()=>{
    first=await open(key,'clean');
    await until(()=>first.api.pending.size===1,'first queued auto-save');
    sessionStorage.removeItem('job:'+key);
    second=await open(key,'fallback');
    await until(()=>second.api.pending.size===1,'second queued auto-save');
    stage='fresh race';
    check(first.s.activeEngineBuild==='sf19lite'&&second.s.activeEngineBuild==='nnue','unexpected race builds');
    check(!await saved(key)&&!await library(key),'write bypassed library lock');
  });
  await until(()=>!first.api.pending.size&&(!second.api.pending.size||pending(second).length),'pending writes settled');
  const winner=await saved(key);
  check(winner.engineBuild===(proposal?'sf19lite':'nnue'),'unexpected race winner');
  check(!!pending(second)[0]?.conflict===proposal,'race conflict status');
  check((await store.get('library')).library.filter(r=>r.id===key).length===1,'duplicate row');
  await report({case:stage,firstBuild:'sf19lite',secondBuild:'nnue',savedBuild:winner.engineBuild});
  first.close();second.close();

  // A single mount can save twice while the previous write is still queued.
  const queue=await restored();
  stage='same document queue';
  let promises;
  await navigator.locks.request('chess-review-library',()=>{
    queue.s.settings.ratingMode='moves';
    const one=queue.api.saveToLibrary();
    queue.s.settings.ratingMode='context';
    promises=[one,queue.api.saveToLibrary()];
  });
  check((await Promise.all(promises)).every(Boolean)&&fault(queue).writes.length===2,'rejected same-document sequence');
  check(eq(ref,await saved('reference')),'last queued write missing');
  await report({case:stage,bothSaved:true});
  queue.close();

  for(const retry of [false,true]){
    const id=retry?'stale-retry':'stale-save';
    await seed(id,ref);
    const old=await restored(id),fresh=await restored(id);
    stage=id;
    if(retry){
      fault(old).arm('set','analysis:'+id,quota);
      check(!await old.api.saveToLibrary()&&pending(old).length===1,'failed write missing from queue');
    }
    fresh.s.settings.enginePath='nnue';
    await fresh.api.startAnalysis();
    await until(async()=>(await saved(id))?.engineBuild==='nnue','second review saved');
    const before=await full(id);
    check(fingerprint(before[0])!==fingerprint(ref),'expected different SF18 scores');
    if(retry)await storageRetry(old);else await old.api.saveToLibrary();
    const after=await full(id);
    const kept=eq(before,after);
    check(kept===proposal,'unexpected concurrent write outcome');
    if(proposal){
      check(pending(old).some(p=>p.conflict)&&!select(old,'.review-save-status').hidden,'silent conflict');
      await old.api.retryReviewSaves();
      check(eq(before,await full(id))&&pending(old).some(p=>p.conflict),'retry bypassed conflict');
    }
    else check(fingerprint(after[0])===fingerprint(ref),'expected SF19 overwrite');
    await report({case:id,newBuild:before[0].engineBuild,afterStaleWrite:after[0].engineBuild,newerReviewKept:kept});
    old.close();fresh.close();
  }

  // Verify fail-closed opening in both library and direct handoff branches.
  for(const path of ['library','direct']){
    const id='read-'+path;
    const rec=await seed(id,ref);
    const before=await full(id);
    const x=await restored();
    stage=id;
    fault(x).arm('get','analysis:'+id,'simulated read failure');
    if(path==='library')await x.api.openLibraryGame(rec);
    else await x.api.applyGame({pgn,meta:{gameId:id},source:'pgn'});
    check(fault(x).hits.length===1&&x.s.protectSavedReview&&!x.s.analyzing,'read error ignored');
    check(!await x.api.saveToLibrary()&&eq(before,await full(id))&&!x.trace.starts,'read error caused write or search');
    await report({case:stage,protected:true});
    x.close();
  }

  for(const [name,method,key,reason] of [
    ['quota','set','analysis:reference',quota],['write','set','analysis:reference','simulated write failure'],
    ['library-read','get','library','simulated index read failure'],
    ...(proposal?[['guard-read','get','analysis:reference','simulated commit read failure']]:[])
  ]){
    const x=await restored();
    stage=name;
    const before=await full('reference');
    fault(x).arm(method,key,reason);
    check(!await x.api.saveToLibrary()&&fault(x).hits.length===1,'missing failure');
    check(eq(before,await full('reference'))&&pending(x).length===1,'partial write or missing retry');
    await storageRetry(x);
    check(!pending(x).length&&eq(ref,await saved('reference'))&&fault(x).writes.length===1,'retry failed');
    await report({case:name,originalIntact:true,retrySaved:true});
    x.close();
  }

  // Historical key and root layouts from 7afa66f4, dc8c4e73, a80d678b
  // and 6486d5ba. The numerical inputs remain today's synthetic SF19 run.
  const historical=version=>alter(ref,r=>{
    const key=JSON.parse(r.settingsKey);
    check(key[1]==='2026-10-02'&&key[2]==='6831eefd4d91d35c2ec6d07824f111cb6091f19a76ec618006b4dd31590e77b5'
      &&r.bests[0].ratingEvidence.candidateVersion==='19b8d9a3b905cef8d1a7a669ae093956d814430d0f79cafe019cca8b0bc81d78',
      'calibration changed, refresh historical fixtures');
    key[0]='public-scoring-v'+version;
    if(version<3){
      key.splice(2,1);
      for(const root of roots(r))delete root.calibration.contextVersion;
    }
    r.settingsKey=JSON.stringify(key);
    delete r.panelNeedsLive;
    delete r.depth;
  });
  const older=[
    ...[1,2,3,4].map(v=>['historical-v'+v,historical(v)]),
    ['truncated-schema',alter(ref,r=>{r.settingsKey=JSON.stringify(['public-scoring-v3']);})],
    ['untagged',alter(ref,r=>{for(const root of roots(r))delete root.calibration;})],
    ['old-rating',alter(ref,r=>{delete r.bests[0].ratingEvidence;})],
    ['missing-header',alter(ref,r=>{delete r.engineBuild;})],
    ['null-record',null],
  ];
  for(const [id,value] of older){
    const rec=await seed(id,value);
    const before=await full(id);
    const x=await restored();
    stage=id;
    await x.api.openLibraryGame(rec);
    if(['missing-header','historical-v4'].includes(id))check(x.s.restoredAnalysis&&x.s.activeEngineBuild==='sf19lite','supported old cache unavailable');
    else if(id==='null-record'&&!proposal)await until(()=>saved(id),'replacement of null record');
    else check(x.s.protectSavedReview&&!x.s.analyzing,'unsafe archive restored');
    await wait(120);
    const kept=eq(before,await full(id));
    check(kept===(id!=='null-record'||proposal),'unexpected historical record change');
    check(!kept||x.trace.starts===0,'history triggered worker');
    await report({case:id,unchanged:kept,restored:x.s.restoredAnalysis,starts:x.trace.starts});
    x.close();
  }

  // A genuinely absent key is different from an existing, unreadable value.
  const rec=await seed('index-only',null);
  await store.remove('analysis:index-only');
  const absent=await restored();
  stage='library row without analysis';
  await absent.api.openLibraryGame(rec);
  const recomputed=await until(()=>saved('index-only'),'reanalysis of missing key');
  const rebuilt=await library('index-only');
  check(fingerprint(recomputed)===fingerprint(ref)&&rebuilt.fav&&rebuilt.solved,'index-only restoration lost state');
  await report({case:stage,saved:true,flagsRetained:true});
  absent.close();

  const stop=await restored();
  stage='interrupted import';
  stop.frame.contentWindow.holdGame='602';
  await imports(stop,['601','602','603']);
  await until(()=>stop.trace.held,'held second game');
  check(!!await saved('601')&&!await saved('602'),'partial import before interrupt');
  select(stop,'.li-stop').click();
  const stopped=await waitDone(stop);
  await until(()=>stop.s.meta.gameId==='601'&&stop.s.restoredAnalysis&&!stop.s.analyzing,'last completed game restored');
  check(!await saved('602')&&!await saved('603')&&!await library('602')&&!await library('603'),'partial import persisted');
  await report({case:stage,...stopped,completedOnly:true});
  stop.close();

  const interrupted=await restored();
  stage='import unreadable historical scores';
  const damaged=alter(ref,r=>{delete r.bests[6].calibration;});
  await store.set({'analysis:621':damaged});
  await imports(interrupted,['621','622'],pgn);
  const unreadable=await waitDone(interrupted);
  check(interrupted.s.protectSavedReview&&interrupted.trace.starts===0&&unreadable.message.startsWith('Stopped'),'unsafe import');
  check(eq(damaged,await saved('621'))&&!await saved('622'),'stale import overwrote scores');
  await report({case:stage,...unreadable,unchanged:true});
  interrupted.close();

  const imp=await restored();
  stage='import quota';
  fault(imp).arm('set','analysis:611',quota);
  await imports(imp,['611','612']);
  const outcome=await waitDone(imp);
  check(fault(imp).hits.length===1&&pending(imp).length===1&&!await saved('611'),'unexpected unsuccessful import');
  const continued=!!await saved('612');
  check(continued!==proposal,'unexpected continuation on quota');
  check(proposal?/save/.test(outcome.message):outcome.message==='All done.','unexpected import result');
  await storageRetry(imp);
  check(!!await saved('611')&&!!await library('611')&&!pending(imp).length,'queued import retry failed');
  await report({case:stage,...outcome,continued,retrySaved:true});
  imp.close();

  const cached=await restored();
  stage='import quota on restored analysis';
  await store.set({'analysis:631':ref});
  fault(cached).arm('set','analysis:631',quota);
  await imports(cached,['631','632'],pgn);
  const restoredOutcome=await waitDone(cached);
  check(cached.frame.contentWindow.storageFault.hits.length===1&&pending(cached).length===1,'missing cached quota failure');
  check(!await library('631')&&eq(ref,await saved('631')),'failed cached save changed record');
  check(!!await saved('632')!==proposal,'unexpected cached quota continuation');
  check(proposal?/save/.test(restoredOutcome.message):restoredOutcome.message==='All done.','unexpected cached import status');
  await storageRetry(cached);
  check(!!await library('631')&&eq(ref,await saved('631')),'restored quota retry');
  await report({case:stage,...restoredOutcome,continued:!!await saved('632'),retrySaved:true});
  cached.close();
  await report({done:true,ok:true});
}catch(error){
  await report({done:true,ok:false,stage,error:error.message,stack:error.stack?.slice(0,320),
    frames:Array.from(document.querySelectorAll('iframe'),f=>{
      const w=f.contentWindow,s=w.recovery?.S;
      return {id:s?.meta?.gameId,trace:w.recoveryTrace,analysisError:s?.analysisError,hits:w.storageFault?.hits};
    })});
}
