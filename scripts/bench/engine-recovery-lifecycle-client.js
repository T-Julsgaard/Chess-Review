// The controller supplies the pinned single-worker helpers, game and importer.
const preferred='sf19lite';
const select=(x,css)=>x.frame.contentDocument.querySelector(css);
const textOf=(x,css)=>select(x,css)?.textContent;
const panel=x=>select(x,'#reviewRecovery');
const journal=x=>x.api.journal();
const ids=['701','702','703'];
async function restored(id='reference'){
  sessionStorage.removeItem('job:'+id);
  const x=await open(id,'clean');
  await until(()=>x.s.restoredAnalysis,'restore '+id);
  check(!x.trace.starts&&x.s.activeEngineBuild==='sf19lite','invalid reference');
  return x;
}
async function disk(keys){
  const result={};
  for(const id of keys){
    const game=await library(id),analysis=await saved(id);
    check(game&&analysis&&game.pgn===analysis.pgn,'missing game '+id);
    result[id]=canonical([analysis,game]);
  }
  return result;
}
const expected=()=>prior?['701','702','703','cancel','reference']:['702','703','reference'];
async function fixture(x){
  const reference=await library('reference'),old=await library('701');
  const filler=id=>({...reference,id,meta:{gameId:id,libraryId:id}});
  // Filler rows model the index only. The target games have full engine records.
  const entries=[reference,filler('aba'),...Array.from({length:497},(_,i)=>filler('f'+i)),old];
  check(entries.length===500,'fixture count');
  await store.set({library:entries,'analysis:aba':await saved('reference')});
  check(await x.api.update(rows=>[filler('newest'),...rows]),'trim commit');
  check(!await saved('701')&&!await library('701'),'expected real eviction');
}
async function exerciseHistory(y){
  if(prior)return;
  const ledger=(await store.get('reviewRecoveryLifecycle')).reviewRecoveryLifecycle;
  check(ledger.head>=1&&ledger.removed.every(h=>/^[a-f0-9]{64}$/.test(h)),'missing removal history');
  const fresh={origin:ledger.origin,head:ledger.head};
  check(!await y.api.probe(ledger,fresh,'701'),'new intentional review blocked');
  const initial={...fresh,head:0};
  check(await y.api.probe(ledger,initial,'701')&&!await y.api.probe(ledger,initial,'702'),'incorrect history match');
  const stale={...ledger,head:513,removed:Array(512).fill(ledger.removed[0])};
  for(const base of [undefined,initial,{...fresh,origin:'reset'},{...fresh,head:514}]){
    let rejected=false;
    try{await y.api.probe(stale,base,'701');}catch{rejected=true;}
    check(rejected,'unsafe history accepted');
  }
}
async function click(x,label){
  await x.api.show();
  const button=Array.from(panel(x).querySelectorAll('button')).find(b=>b.textContent===label);
  check(button&&!button.disabled,'missing '+label);
  await button.onclick();
  await until(()=>!panel(x).dataset.busy,'recovery pending');
}
try{
  const {phase,token}=await (await fetch(endpoint,{cache:'no-store'})).json();
  await until(async()=>(await store.get('settingsResetFor040')).settingsResetFor040,'install reset');
  const initial=await store.get('lifecycleSentinel');
  await report({extension:browserAPI.runtime.id,ua:navigator.userAgent,prior});
  if(phase==='interrupt'){
    check(!initial.lifecycleSentinel&&!await library('reference'),'fresh profile');
    await store.set({lifecycleSentinel:token});
    const x=await open('reference','clean');
    check((await x.ready()).engineBuild==='sf19lite','missing 19 reference');
    await until(()=>x.api.pending.size===0,'reference save');
    x.frame.contentWindow.holdGame='702';
    await imports(x,ids,3);
    await until(()=>x.trace.held,'held second game');
    check(x.s.meta.gameId==='702'&&x.s.completed>0&&x.s.completed<x.s.total,'incorrect interruption');
    check(!await saved('702')&&!await saved('703'),'partial save');
    const entries=await journal(x);
    check(entries.length===1&&entries[0].kind==='import'&&entries[0].payload.queue.length===3,'missing queue');
    await report({checkpoint:phase,disk:await disk(['701','reference']),held:x.s.meta.gameId,
      completed:x.s.completed,total:x.s.total,queueBytes:new TextEncoder().encode(JSON.stringify(entries[0])).length});
  }else if(phase==='evict'){
    check(initial.lifecycleSentinel===token,'wrong profile');
    const x=await restored(),y=await restored();
    await fixture(y);
    await exerciseHistory(y);
    const joined=[];
    const hooks=x.api.libraryImportHooks;
    const openGame=hooks.openGame;
    hooks.openGame=payload=>{joined.push(payload.meta.gameId);return openGame(payload);};
    hooks.archive=()=>{throw Error('archive requested');};
    hooks.gap=0;
    await click(x,'Recover reviews');
    const status=await waitDone(x);
    const reimported=!!await saved('701');
    check(reimported===prior&&!!await library('701')===prior,'incorrect eviction recovery');
    check(canonical(joined)===canonical(prior?ids:ids.slice(1))&&status.message==='All done.','unexpected queue '+joined);
    check(!(await journal(x)).length,'completed queue retained');
    // Simulate an explicit removal through the library writer. The extension
    // currently has no manual delete action. Reinsert the exact original bytes.
    const z=await restored('aba'),old=await saved('aba'),record=await library('aba');
    check(await y.api.update(rows=>rows.filter(r=>r.id!=='aba')),'manual removal');
    const cleanup=!(await saved('aba'));
    check(cleanup===!prior,'unexpected manual cleanup');
    check(await y.api.update(rows=>[record,...rows],{'analysis:aba':old}),'manual re-add');
    check(canonical(old)===canonical(await saved('aba')),'content changed');
    const stale=!!await z.api.saveToLibrary();
    check(stale===prior,'stale tab crossed remove and re-add');
    check(prior||canonical(record)===canonical(await library('aba')),'stale metadata changed');
    check(!(await journal(x)).length,'retired tab left another backup');
    z.close();
    await report({stage:'discard',joined,stale,cleanup});
    const fault=x.frame.contentWindow.storageFault;
    fault.arm('set','analysis:cancel','QUOTA_BYTES quota exceeded');
    const short=pgn.slice(0,pgn.indexOf('1. e4'))+'1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 *';
    await x.api.applyGame({pgn:short,meta:{gameId:'cancel'},source:'pgn'});
    await until(()=>Array.from(x.api.pending.values()).some(record=>record.failed),'save failure');
    check(fault.hits.length===1&&!await saved('cancel'),'quota not injected');
    const waiting=await journal(x);
    check(waiting.length===1&&waiting[0].payload.id==='cancel','no cancel backup');
    y.frame.contentWindow.confirm=()=>true;
    await click(y,'Discard backup');
    check(!(await journal(x)).length,'discard failure');
    await x.api.retryReviewSaves();
    const retry=!!await saved('cancel');
    const auto=!!await x.api.saveToLibrary();
    check(retry===prior&&auto===prior&&!!await library('cancel')===prior,'discarded work returned');
    check(prior||Array.from(x.api.pending.values()).some(r=>r.retired),'missing stale warning');
    check(!(await journal(y)).length,'discarded work reappeared');
    const rowCount=(await store.get('library')).library.length;
    const ledger=(await store.get('reviewRecoveryLifecycle')).reviewRecoveryLifecycle;
    await report({checkpoint:phase,disk:await disk(expected()),rowCount,reimported,joined,retry,auto,stale,cleanup,
      history:ledger?.head,historyBytes:ledger&&new TextEncoder().encode(JSON.stringify(ledger)).length});
  }else{
    check(initial.lifecycleSentinel===token,'wrong profile');
    const x=await restored();
    check(!(await journal(x)).length&&!x.trace.starts,'recovery resurrected backup or engine');
    for(const id of ['701','cancel'])check(!!await saved(id)===prior&&!!await library(id)===prior,'lost deletion after restart');
    await report({checkpoint:phase,disk:await disk(expected()),persisted:true});
  }
}catch(error){
  const notices=Array.from(document.querySelectorAll('iframe'),f=>f.contentDocument.querySelector('#reviewRecovery')?.textContent?.slice(0,200));
  const states=Array.from(document.querySelectorAll('iframe'),f=>{
    const s=f.contentWindow.recovery?.S;
    return {id:s?.meta?.gameId,completed:s?.completed,total:s?.total,error:s?.analysisError,
      hits:f.contentWindow.storageFault?.hits?.length,trace:f.contentWindow.recoveryTrace};
  });
  await report({error:error.message,stage,notices,states,stack:error.stack?.slice(0,350)});
}
