// The launcher prepends the pinned synthetic game, review helpers and archive
// form driver. A POST checkpoint waits for forced process exit.
let preferred='sf19lite';
const select=(x,css)=>x.frame.contentDocument.querySelector(css);
const textOf=(x,css)=>select(x,css)?.textContent;
const ids=['701','702','703'];
function snapshot(data){
  const keys=Object.keys(data).filter(key=>key.startsWith('analysis:')).sort();
  const records=data.library||[];
  check(keys.length===records.length,'analysis/library count divergence');
  const results={};
  for(const key of keys){
    const id=key.slice('analysis:'.length),rows=records.filter(row=>row.id===id);
    check(rows.length===1&&rows[0].pgn===data[key].pgn,'missing, duplicated or mismatched row');
    results[id]=canonical([data[key],rows[0]]);
  }
  return results;
}
async function load(id,build){
  const x=await open(id,'clean');
  await until(()=>x.s.restoredAnalysis||x.s.protectSavedReview,'saved review status');
  if(build)check(x.s.restoredAnalysis&&x.s.activeEngineBuild===build,'unexpected restored engine');
  else check(x.s.protectSavedReview&&!!x.s.analysisError,'historical protection lost');
  check(!x.trace.starts&&!x.s.analyzing&&!x.api.pending.size,'unexpected work on open');
  return x;
}
async function twoTabs(){
  const ticket=crypto.randomUUID(),bus=new BroadcastChannel(ticket),events=[];
  bus.onmessage=({data})=>events.push(data);
  const seen=async(role,event)=>until(()=>{
    const error=events.find(msg=>msg.event==='error');
    if(error)throw Error(error.role+' '+error.message);
    return events.find(msg=>msg.role===role&&msg.event===event);
  },role+' '+event);
  const actual=[];
  for(const role of ['older','newer']){
    const job='tab-'+role;
    await store.set({['job:'+job]:{pgn,meta:{gameId:'reference'},source:'pgn'}});
    const url=browserAPI.runtime.getURL('analysis.html?fault=clean&testRole='+role+'&ticket='+ticket+'#'+job);
    const tab=await browserAPI.tabs.create({url,active:true});
    const ready=await seen(role,'ready');
    check(tab.id===ready.id,'unexpected tab identity');
    actual.push(ready.id);
  }
  check(actual[0]!==actual[1],'same tab used twice');
  bus.postMessage({to:'older',command:'queue'});
  await seen('older','queued');
  bus.postMessage({to:'newer',command:'replace'});
  await seen('newer','committed');
  const before=snapshot(await store.get(null));
  await report({newTabCommitted:true,disk:before,build:'nnue'});
  bus.postMessage({to:'older',command:'retry'});
  check((await seen('older','retried')).conflict===!prior,'unexpected stale retry status');
  const data=await store.get(null);
  check((snapshot(data).reference===before.reference)===!prior,'unexpected stored evidence');
  check(data['analysis:reference'].engineBuild===(prior?'sf19lite':'nnue'),'unexpected winning build');
  return data;
}
async function discardAndRestore(){
  if(!browserAPI.tabs.discard)return {discarded:false,reason:'API absent'};
  const ticket=crypto.randomUUID(),bus=new BroadcastChannel(ticket),events=[];
  bus.onmessage=({data})=>events.push(data);
  const event=async(type,n=0)=>until(()=>{
    const error=events.find(msg=>msg.event==='error');
    if(error)throw Error(error.message);
    return events.filter(msg=>msg.event===type)[n];
  },type+' on discard trial');
  const job='tab-suspend';
  await store.set({['job:'+job]:{pgn,meta:{gameId:'reference'},source:'pgn'}});
  const url=browserAPI.runtime.getURL('analysis.html?fault=hold&testRole=suspend&ticket='+ticket+'#'+job);
  const tab=await browserAPI.tabs.create({url,active:false});
  const ready=await event('ready');
  check(Number.isInteger(tab.id)&&ready.id===tab.id&&!ready.starts,'unverified discard target');
  bus.postMessage({to:'suspend',command:'startHeld'});
  const held=await event('held');
  check(!(await browserAPI.tabs.get(tab.id)).active,'discard target is active');
  let replacement;
  try{replacement=await browserAPI.tabs.discard(tab.id);}
  catch(error){return {discarded:false,reason:error.message};}
  // Chromium can return a replacement tab. Firefox returns no tab object.
  const discarded=replacement??await browserAPI.tabs.get(tab.id);
  if(!discarded.discarded)return {discarded:false,reason:'discard not confirmed'};
  check(Number.isInteger(discarded.id),'missing discarded tab id');
  await report({discarded:true,replacedId:discarded.id!==tab.id});
  await browserAPI.tabs.update(discarded.id,{active:true});
  const reopened=await event('ready',1);
  check(reopened.id===discarded.id&&!reopened.starts,'discarded review did not restore in place');
  return {discarded:true,held:held.completed,total:held.total,restored:true,workerStarts:reopened.starts};
}
try{
  const {phase,token}=await (await fetch(endpoint,{cache:'no-store'})).json();
  check(['import','quota','tabs','lock','ack','verify'].includes(phase),'unknown restart phase');
  const initial=await store.get(null);
  const inventory={extension:browserAPI.runtime.id,ua:navigator.userAgent};
  if(phase==='import'){
    check(!initial.restartSentinel&&!initial.library,'expected a fresh disposable profile');
    await report(inventory);
    await store.set({restartSentinel:token});
  }else{
    check(initial.restartSentinel===token,'fresh profile or lost sentinel');
    await report({...inventory,disk:snapshot(initial),restoredBeforeReview:true});
  }
  const checkpoint=(data,details)=>report({checkpoint:phase,disk:snapshot(data),...details});
  if(phase==='import'){
    const a=await open('reference','clean');
    const reference=await a.ready();
    check(reference.engineBuild==='sf19lite','missing 19 reference');
    a.close();
    const b=await open('legacy','fallback');
    const legacy=await b.ready();
    check(legacy.engineBuild==='nnue'&&b.trace.fired,'missing fallback');
    b.close();
    const library=(await store.get('library')).library;
    const damaged=structuredClone(reference);
    delete damaged.bests[6].calibration;
    const old=library.find(r=>r.id==='legacy');
    old.fav=true;old.solved=true;
    library.push({...old,id:'protected',meta:{gameId:'protected',libraryId:'protected'}});
    await store.set({library,'analysis:legacy':{...legacy,engineBuild:'sf19lite'},'analysis:protected':damaged});
    const x=await load('reference','sf19lite');
    x.frame.contentWindow.holdGame='702';
    await imports(x,ids,3);
    await until(()=>x.trace.held,'held second game');
    check(x.s.analyzing&&x.s.meta.gameId==='702'&&x.s.completed>0&&x.s.completed<x.s.total,'wrong game at shutdown');
    check(await saved('701')&&!await saved('702')&&!await saved('703'),'partial import leaked');
    await checkpoint(await store.get(null),{imported:1,heldGame:702,completed:x.s.completed,total:x.s.total});
  }else if(phase==='quota'){
    const legacy=await load('legacy','nnue');
    check(legacy.api.activeEngineName().includes('fallback'),'incorrect scoring label');
    legacy.close();
    const bad=await load('protected',null);
    bad.close();
    const x=await load('reference','sf19lite');
    check(select(x,'#libraryImport').dataset.state!=='running','unexpected import auto-resume');
    await imports(x,ids,2);
    const result=await waitDone(x);
    check(result.message==='All done.'&&result.headline==='2 of 2 analyzed','restart import did not skip completed game');
    for(const id of ids)check(!!await saved(id)&&!!await library(id),'missing resumed game');
    const state=x.frame.contentWindow.storageFault;
    state.arm('set','analysis:quota','QUOTA_BYTES quota exceeded');
    await x.api.applyGame({pgn,meta:{gameId:'quota'},source:'pgn'});
    await until(()=>Array.from(x.api.pending.values()).some(v=>v.failed),'failed quota save');
    check(state.hits.length===1&&!await saved('quota')&&!await library('quota'),'failed write partially stored');
    check(!select(x,'.review-save-status').hidden,'missing save warning');
    await checkpoint(await store.get(null),{manualResume:result.headline,protected:true,unsavedWarning:true});
  }else if(phase==='tabs'){
    check(!initial['analysis:quota']&&!initial.library.some(r=>r.id==='quota'),'partial quota record');
    const x=await load('reference','sf19lite');
    check(!x.api.pending.size&&select(x,'.review-save-status').hidden,'pending queue recovered unexpectedly');
    x.close();
    const data=await twoTabs();
    if(prior)check(canonical(data['analysis:reference'])===canonical(initial['analysis:reference']),'stale analysis mismatch');
    await checkpoint(data,{unsavedQueueLost:true,distinctTabs:true,conflict:!prior,afterRetry:data['analysis:reference'].engineBuild});
  }else if(phase==='lock'){
    preferred='nnue';
    const x=await load('reference','nnue');
    await navigator.locks.request('chess-review-library',async()=>{
      x.s.settings.enginePath='sf19lite';
      void x.api.startAnalysis();
      await until(()=>!x.s.analyzing&&x.api.pending.size===1,'queued fresh scoring');
      check(x.s.activeEngineBuild==='sf19lite'&&(await saved('reference')).engineBuild==='nnue','queued write committed early');
      await checkpoint(await store.get(null),{waitingForLock:true,stored:'nnue',pendingBuild:'sf19lite'});
    });
  }else if(phase==='ack'){
    preferred='nnue';
    const x=await load('reference','nnue');
    const prior=await store.get(null);
    x.frame.contentWindow.storageFault.afterSave=async items=>{
      try{
        check(items['analysis:reference']?.engineBuild==='sf19lite','unexpected acknowledged write');
        // Compare with the exact write payload on restart. Do not read it back
        // before killing the browser or let the app process the successful save.
        await checkpoint({...prior,...items},{writeAcknowledged:true,readBackBeforeExit:false});
      }catch(error){await report({error:error.message,stage});}
    };
    x.s.settings.enginePath='sf19lite';
    await x.api.startAnalysis();
  }else{
    const x=await load('reference','sf19lite');
    check(!x.api.pending.size&&!x.trace.starts,'recovery triggered reanalysis');
    const storedBuild=x.s.activeEngineBuild,workerStarts=x.trace.starts;
    x.close();
    const discard=prior?null:await discardAndRestore();
    await checkpoint(await store.get(null),{verified:true,storedBuild,workerStarts,discard});
  }
}catch(error){
  await report({error:error.message,stage,stack:error.stack?.slice(0,320)});
}
