// Pinned E321 helpers supply one synthetic 20-ply reference and one engine worker.
const preferred='sf19lite';
const life='reviewRecoveryLifecycle',intent='reviewRecoveryClearV1';
const panel=x=>x.frame.contentDocument.querySelector('#reviewRecovery');
const fault=x=>x.frame.contentWindow.storageFault;
const get=async key=>(await store.get(key))[key];
const size=value=>new TextEncoder().encode(JSON.stringify(value)).length;
const exact=(a,b)=>canonical(a)===canonical(b);
const shortBase=ledger=>({origin:ledger.origin,head:ledger.head});
const confirmClear={confirmed:true};

async function fresh(id){
  const x=await open(id,'clean');
  check((await x.ready()).engineBuild==='sf19lite','missing 19 reference');
  await until(()=>x.api.pending.size===0,'new review saved');
  return x;
}
async function restored(id){
  sessionStorage.removeItem('job:'+id);
  const x=await open(id,'clean');
  await until(()=>x.s.restoredAnalysis,'restore '+id);
  check(!x.trace.starts&&x.s.activeEngineBuild==='sf19lite','invalid reference');
  return x;
}
async function rawJournal(){
  return new Promise((resolve,reject)=>{
    const db=indexedDB.open('review-recovery-prototype',2);
    db.onupgradeneeded=()=>db.transaction.abort();
    db.onerror=()=>reject(db.error);
    db.onsuccess=()=>{
      const tx=db.result.transaction(['headers','work'],'readonly');
      const headers=tx.objectStore('headers').getAll(),work=tx.objectStore('work').getAll();
      tx.onabort=()=>reject(tx.error);
      tx.oncomplete=()=>{
        db.result.close();
        resolve({headers:headers.result,work:work.result});
      };
    };
  });
}
async function snapshot(){
  const local=await store.get(null);
  check(local.boundarySentinel&&local.unrelated?.proof==='retained','unrelated data lost');
  const primary=Object.fromEntries(Object.entries(local).filter(([key])=>
    [life,intent,'library','boundarySentinel','unrelated'].includes(key)||key.startsWith('analysis:')));
  const journal=await rawJournal();
  check(exact(journal.work.map(e=>e.id),journal.headers.map(e=>e.id)),'orphaned journal metadata');
  const analyses=Object.keys(primary).filter(k=>k.startsWith('analysis:')).sort();
  return {disk:{primary:canonical(primary),journal:canonical(journal)},analyses,
    indexed:local.library?.length||0,pending:journal.work.length,intent:!!local[intent]};
}
async function refused(fn,label){
  let rejected=false;
  try{await fn();}catch{rejected=true;}
  check(rejected,'expected refusal: '+label);
}
async function stageReview(x,sourceId,id,base){
  const rec=await library(sourceId),analysis=await saved(sourceId);
  const payload={id,checkpointId:id,pendingKey:'game:'+id,source:{id,base},analysis,
    rec:{...rec,id,meta:{gameId:id,libraryId:id}}};
  const item={id,created:Date.now(),schema:1,kind:'save',payload};
  await x.api.request('put',item);
  return item;
}
async function click(x,title){
  await x.api.show();
  const row=Array.from(panel(x).querySelectorAll('div > div')).find(
    n=>n.firstChild?.nodeType===3&&n.firstChild.textContent.startsWith(title+' · '));
  const button=Array.from(row?.querySelectorAll('button')||[]).find(b=>b.textContent==='Recover');
  check(button&&!button.disabled,'missing button '+title);
  await button.onclick();
  await until(()=>!panel(x).dataset.busy,'recovery pending');
}
async function removeRange(x,start,length){
  const rec=await library('reference');
  const ids=Array.from({length},(_,i)=>'old-'+(i+start));
  const fillers=ids.map(id=>({...rec,id,meta:{gameId:id,libraryId:id}}));
  const placeholders=Object.fromEntries(ids.map(id=>['analysis:'+id,{fixture:id}]));
  check(await x.api.update(rows=>[...rows,...fillers],placeholders),'seed real index range');
  check((await get('library')).filter(row=>ids.includes(row.id)).length===length,'missing filler index rows');
  check(await x.api.update(rows=>rows.filter(r=>!ids.includes(r.id))),'remove real index range');
  check(!Object.keys(await store.get(Object.keys(placeholders))).length,'removed analysis keys leaked');
  const ledger=await get(life);
  check(ledger.head===start+length&&ledger.removed.length===Math.min(512,start+length),'removal count');
  return ledger;
}
async function windowBoundary(phase){
  const x=await fresh('reference'),base=shortBase(await get(life));
  check(base.head===0,'dirty removal history');
  const ok=await stageReview(x,'reference','at-limit',base);
  const stale=await stageReview(x,'reference','old-backup',base);
  const queue={id:'queue',schema:1,kind:'import',created:Date.now(),payload:{
    checkpointId:'queue',site:'lichess',account:'fixture',depth:8,protocol:x.api.protocol(),base,
    queue:[{pgn,meta:{gameId:'old-0'},plies:20}]}};
  await x.api.request('put',queue);
  const starts=x.trace.starts;
  const start=performance.now();
  let at;
  for(let i=0;i<512;i+=128)at=await removeRange(x,i,128);
  const elapsedMs=Math.round(performance.now()-start);
  check(await x.api.probe(at,base,'old-0')&&await x.api.probe(at,base,'old-511'),'boundary membership');
  await click(x,'Review at-limit');
  const atLimit=exact(ok.payload.analysis,await saved('at-limit'));
  check(atLimit&&!await x.api.request('get','at-limit'),'valid at-limit backup blocked');
  const after=await removeRange(x,512,1);
  check(after.removed.length===512&&exact(at.removed.slice(1),after.removed.slice(0,-1)),
    'history failed to move by one');
  await refused(()=>x.api.probe(after,base,'old-0'),'expired history');
  const shifted={...base,head:1};
  check(await x.api.probe(after,shifted,'old-1')&&await x.api.probe(after,shifted,'old-512'),'shifted boundary');
  await click(x,'Review old-backup');
  await click(x,'Import of 1 games');
  const overLimit=!!await saved('old-backup');
  check(!overLimit&&!await saved('old-0')&&exact(stale,await x.api.request('get','old-backup'))&&
    exact(queue,await x.api.request('get','queue')),'expired history lost or restored work');
  const recent=await stageReview(x,'reference','current',shortBase(after));
  await click(x,'Review current');
  const latest=exact(recent.payload.analysis,await saved('current'));
  check(latest&&x.trace.starts===starts,'fresh backup blocked or rescored');
  const result=await snapshot();
  check(result.pending===2&&result.indexed===3&&result.analyses.length===3,'wrong rollover outcome');
  await report({checkpoint:phase,...result,atLimit,overLimit,latest,head:after.head,
    retained:after.removed.length,ledgerBytes:size(after),elapsedMs,searches:x.trace.starts-starts});
}
async function clearRace(phase){
  const x=await restored('reference'),y=await restored('current');
  const before=await snapshot();
  check(!await y.api.clear({})&&exact(before,await snapshot()),'clear without confirmation');
  if(!prior){
    fault(y).rejectMarker=true;
    await refused(()=>y.api.clear(confirmClear),'intent write failure');
    fault(y).rejectMarker=false;
    check(exact(before,await snapshot()),'failed intent deleted saved work');
    const original=await get(life);
    await store.set({[life]:{...original,clearId:crypto.randomUUID()},[intent]:{
      schema:1,id:crypto.randomUUID(),origin:original.origin,next:crypto.randomUUID()}});
    const malformed=await snapshot();
    await refused(()=>y.api.clear({}),'mismatched marker');
    check(exact(malformed,await snapshot()),'inconsistent markers deleted saved work');
    await store.set({[life]:original});
    await store.remove(intent);
    check(exact(before,await snapshot()),'invalid test setup restore');
  }
  let release,entered=false;
  const pause=new Promise(resolve=>{release=resolve;});
  fault(x).beforeSet=async items=>{
    if(items['analysis:reference']){entered=true;await pause;}
  };
  const writer=x.api.saveToLibrary();
  await until(()=>entered,'pause before storage write');
  check((await x.api.journal()).length===3,'missing in-flight backup');
  const clearing=y.api.clear(confirmClear);
  let serialized=false;
  if(prior)check(await clearing,'control clear rejected');
  else{
    await until(async()=>(await navigator.locks.query()).pending.some(l=>l.name==='chess-review-library'),
      'clear waiting for library commit');
    serialized=true;
  }
  release();
  check(await writer&&await clearing,'writer or clear failed');
  fault(x).beforeSet=null;
  const resurrected=!!await saved('reference');
  check(resurrected===prior,'unexpected post-clear write');
  check(!await x.api.saveToLibrary(),'stale new save accepted');
  await x.api.retryReviewSaves();
  const state=await snapshot(),orphan=state.pending>0;
  check(orphan===prior&&state.indexed===(prior?3:0)&&state.analyses.length===(prior?1:0),'old data returned');
  check(!state.intent,'dangling clear intent');
  await report({checkpoint:phase,...state,resurrected,orphan,serialized,markerTests:!prior});
}
async function interruptedClear(phase){
  const x=await fresh('before-crash');
  const base=shortBase(await get(life));
  await stageReview(x,'before-crash','interrupted-backup',base);
  fault(x).afterClearRemove=async()=>{
    const result=await snapshot();
    check(result.analyses.length===0&&result.indexed===0&&result.pending===(prior?2:1)&&
      result.intent===!prior,'wrong interruption state');
    await report({checkpoint:phase,...result});
  };
  await x.api.clear(confirmClear);
  throw Error('termination callback unexpectedly returned');
}
async function verify(phase){
  const before=await snapshot();
  check(before.intent===!prior&&before.pending===(prior?2:1),'wrong interrupted state after restart');
  const x=await fresh('new-review');
  if(prior){
    await click(x,'Review interrupted-backup');
    check(!await saved('interrupted-backup'),'stale recovery after uncoordinated clear');
  }
  check(!await x.api.clear({}),'completed clear repeated');
  const result=await snapshot();
  check(!result.intent&&result.pending===(prior?2:0)&&result.indexed===1&&
    exact(result.analyses,['analysis:new-review']),'startup cleanup damaged fresh work');
  check((await get(life)).head===0,'history not reset');
  await report({checkpoint:phase,...result,saved:result.analyses.length});
}
try{
  const {phase,token}=await (await fetch(endpoint,{cache:'no-store'})).json();
  await until(async()=>(await store.get('settingsResetFor040')).settingsResetFor040,'install reset');
  const info={extension:browserAPI.runtime.id,ua:navigator.userAgent,prior};
  if(phase==='window'){
    check(!await get('boundarySentinel')&&!await get('library'),'dirty profile');
    await store.set({boundarySentinel:token,unrelated:{proof:'retained'}});
    await report(info);
  }else{
    check(await get('boundarySentinel')===token,'wrong profile');
    await report({...info,restored:true,...await snapshot()});
  }
  await ({window:windowBoundary,race:clearRace,interrupt:interruptedClear,verify})[phase](phase);
}catch(error){
  const warnings=Array.from(document.querySelectorAll('iframe'),f=>
    f.contentDocument.querySelector('#reviewRecovery')?.textContent?.slice(0,200));
  await report({error:error.message,stage,warnings,stack:error.stack?.slice(0,450)});
}
