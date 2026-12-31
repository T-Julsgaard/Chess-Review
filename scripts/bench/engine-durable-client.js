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

const hash=async analysis=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
  new TextEncoder().encode(canonical(analysis)))),v=>v.toString(16).padStart(2,'0')).join('');
const journal=(x,kind)=>x.api.journal().then(rows=>rows.filter(r=>r.kind===kind));
const timings=x=>x.api.checkpointTimings;
async function recoveryButton(x){
  const button=await until(()=>select(x,'#reviewRecovery button'),'explicit recovery available');
  check(!x.trace.starts&&!select(x,'#reviewRecovery').hidden,'implicit recovery');
  return button;
}
async function recover(x,success){
  const button=await recoveryButton(x);
  button.click();
  await until(()=>success?select(x,'#reviewRecovery').hidden:
    textOf(x,'#reviewRecovery').includes('Recovery paused'),'recovery outcome');
}

try{
  const {phase,token}=await (await fetch(endpoint,{cache:'no-store'})).json();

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
    const rows=await journal(x,'import');
    check(rows.length===1&&rows[0].payload.queue.length===3,'missing durable queue');
    await checkpoint(await store.get(null),{imported:1,heldGame:702,completed:x.s.completed,total:x.s.total,timings:timings(x)});
  }else if(phase==='quota'){
    const legacy=await load('legacy','nnue');
    legacy.close();
    const bad=await load('protected',null);
    bad.close();
    const x=await load('reference','sf19lite');
    let archiveCalls=0;
    x.api.libraryImportHooks.archive=()=>{archiveCalls++;throw Error('Recovery requested network');};
    check(select(x,'#libraryImport').dataset.state!=='running','unexpected import auto-resume');
    await recover(x,true);
    const result=await waitDone(x);
    check(!archiveCalls&&result.message==='All done.'&&result.headline==='2 of 2 analyzed','resume did not use remaining games');
    for(const id of ids)check(!!await saved(id)&&!!await library(id),'missing resumed game');
    check(!(await x.api.journal()).length,'completed queue retained');
    const state=x.frame.contentWindow.storageFault;
    state.arm('set','analysis:quota','QUOTA_BYTES quota exceeded');
    await x.api.applyGame({pgn,meta:{gameId:'quota'},source:'pgn'});
    await until(()=>Array.from(x.api.pending.values()).some(v=>v.failed),'failed quota save');
    check(state.hits.length===1&&!await saved('quota')&&!await library('quota'),'failed write partially stored');
    const rows=await journal(x,'save');
    check(rows.length===1&&rows[0].payload.id==='quota','missing quota checkpoint');
    await checkpoint(await store.get(null),{expectedQuota:await hash(rows[0].payload.analysis),resumed:result.headline,
      archiveCalls,timings:timings(x)});
  }else if(phase==='retry'){
    const x=await load('reference','sf19lite');
    const state=x.frame.contentWindow.storageFault;
    state.arm('set','analysis:quota','QUOTA_BYTES quota exceeded');
    await recover(x,false);
    check(state.hits.length===1&&!await saved('quota')&&!await library('quota')&&!x.trace.starts,'repeated quota error');
    const rows=await journal(x,'save');
    check(rows.length===1,'retry removed unsaved checkpoint');
    await checkpoint(await store.get(null),{savedQuota:await hash(rows[0].payload.analysis),retained:true});
  }else if(phase==='lock'){
    const x=await load('reference','sf19lite');
    const y=await load('legacy','nnue');
    const buttons=await Promise.all([recoveryButton(x),recoveryButton(y)]);
    for(const button of buttons)button.click();
    await until(async()=>!!await saved('quota')&&!(await x.api.journal()).length,'simultaneous recovery');
    const writes=[x,y].flatMap(w=>w.frame.contentWindow.storageFault.writes).filter(k=>k==='analysis:quota').length;
    check(writes===1&&!x.trace.starts&&!y.trace.starts,'duplicate or rescored recovery');
    const savedQuota=await hash(await saved('quota'));
    y.close();
    await navigator.locks.request('chess-review-library',async()=>{
      x.s.settings.enginePath='nnue';
      void x.api.startAnalysis();
      const row=await until(async()=>!x.s.analyzing&&x.api.pending.size===1&&(await journal(x,'save'))[0],
        'queued checkpoint before library lock');
      check(x.s.activeEngineBuild==='nnue'&&(await saved('reference')).engineBuild==='sf19lite','premature save');
      await checkpoint(await store.get(null),{savedQuota,writes,waitingForLock:true,
        expectedLock:await hash(row.payload.analysis),timings:timings(x)});
    });
  }else if(phase==='ack'){
    const x=await load('reference','sf19lite');
    x.s.settings.enginePath='nnue';
    await recover(x,true);
    check(!x.trace.starts&&(await saved('reference')).engineBuild==='nnue','locked review recovery failed');
    await report({recoveredLock:true,disk:snapshot(await store.get(null)),savedLock:await hash(await saved('reference'))});
    x.close();
    preferred='nnue';
    sessionStorage.removeItem('job:reference');
    const y=await load('reference','nnue');
    const priorData=await store.get(null);
    y.frame.contentWindow.storageFault.afterSave=async items=>{
      try{
        check(items['analysis:reference']?.engineBuild==='sf19lite','unexpected acknowledged write');
        await checkpoint({...priorData,...items},{writeAcknowledged:true,timings:timings(y)});
      }catch(error){await report({error:error.message,stage});}
    };
    y.s.settings.enginePath='sf19lite';
    await y.api.startAnalysis();
  }else if(phase==='tabs'){
    const x=await load('reference','sf19lite');
    check((await journal(x,'save')).length===1,'missing unretired checkpoint');
    await recover(x,true);
    check(!x.trace.starts&&!x.frame.contentWindow.storageFault.writes.length&&!(await x.api.journal()).length,
      'duplicate save after acknowledgement');
    x.close();
    const data=await twoTabs();
    await checkpoint(data,{noDuplicate:true,conflict:true});
  }else if(phase==='stale'){
    const x=await load('legacy','nnue');
    await recover(x,false);
    check(!x.trace.starts&&(await saved('reference')).engineBuild==='nnue'&&(await journal(x,'save')).length===1,
      'conflict replaced newer evidence');
    const state=x.frame.contentWindow.storageFault;
    x.frame.contentWindow.failJournal=true;
    state.arm('set','analysis:both','QUOTA_BYTES quota exceeded');
    await x.api.applyGame({pgn,meta:{gameId:'both'},source:'pgn'});
    await until(()=>textOf(x,'.review-save-status').includes('No restart backup'),'no-backup warning');
    check(!await saved('both')&&state.hits.length===1&&(await journal(x,'save')).length===1,'dual failure leaked record');
    await checkpoint(await store.get(null),{protected:true,noBackupWarning:true});
  }else{
    const x=await load('legacy','nnue');
    await report({probe:await x.api.probe()});
    check(!await saved('both')&&!await library('both')&&(await journal(x,'save')).length===1,'dual failure persisted');
    x.frame.contentWindow.failJournal=true;
    const before=x.trace.starts;
    await imports(x,['801','802'],2);
    const status=await waitDone(x);
    check(status.message.includes('Recovery storage unavailable')&&x.trace.starts===before&&!await saved('801'),
      'import started despite failed checkpoint');
    await checkpoint(await store.get(null),{blockedImport:true,dualFailureLost:true,verified:true});
  }
}catch(error){
  const diagnostics=Array.from(document.querySelectorAll('iframe'),f=>{
    const w=f.contentWindow;
    return {id:w.recovery?.S?.meta?.gameId,trace:w.recoveryTrace,
      warning:f.contentDocument.querySelector('#reviewRecovery')?.textContent,
      status:f.contentDocument.querySelector('.li-game')?.textContent};
  });
  await report({error:error.message,stage,diagnostics,stack:error.stack?.slice(0,320)});
}
