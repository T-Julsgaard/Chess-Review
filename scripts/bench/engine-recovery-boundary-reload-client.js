// Native document reload inside an actual extension iframe. No new job is
// inserted when reloading. The launcher supplies the pinned single-worker helpers.
const preferred='sf19lite';
const short=pgn.slice(0,pgn.indexOf('1. e4'))+'1. d4 Nf6 2. c4 e6 3. Nc3 Bb4 *';
const idle=x=>!x.s.analyzing&&!x.api.pending.size;
const item=id=>JSON.parse(sessionStorage.getItem('job:'+id));
async function fresh(id){
  const x=await open(id,'clean');
  check((await x.ready()).engineBuild==='sf19lite','missing 19 reference');
  await until(async()=>idle(x)&&item(id)&&!(await store.get('job:'+id))['job:'+id],'one-shot retired');
  return x;
}
async function reload(x){
  const frame=x.frame;
  let loaded=false;
  frame.addEventListener('load',()=>{loaded=true;},{once:true});
  frame.contentWindow.location.reload();
  await until(()=>loaded&&frame.contentWindow?.recovery?.S&&
    !frame.contentDocument.body.hasAttribute('data-starting'),'native reload');
  const api=frame.contentWindow.recovery;
  const y={frame,api,s:api.S,trace:frame.contentWindow.recoveryTrace};
  await until(()=>idle(y)&&(y.s.blank||y.s.completed===y.s.total&&y.s.total>0),'after native reload');
  check(!y.s.analysisError,'reload failed');
  return y;
}
async function quota(x,id){
  const fault=x.frame.contentWindow.storageFault;
  fault.arm('set','analysis:'+id,'QUOTA_BYTES quota exceeded');
  await x.api.applyGame({pgn:short,meta:{gameId:id},source:'pgn'});
  await until(()=>{
    const button=x.frame.contentDocument.querySelector('.review-save-status button');
    return button?.textContent==='Retry saving'&&Array.from(x.api.pending.values()).some(p=>p.failed);
  },'failed save ready');
  const rows=await x.api.journal();
  check(fault.hits.length===1&&rows.length===1&&rows[0].payload.id===id&&!await saved(id),
    'failed save was lost or committed');
  return rows[0];
}
async function click(x,label){
  await x.api.show();
  const panel=x.frame.contentDocument.querySelector('#reviewRecovery');
  const button=Array.from(panel.querySelectorAll('button')).find(b=>b.textContent===label);
  check(button&&!button.disabled,'missing '+label);
  x.frame.contentWindow.confirm=()=>true;
  await button.onclick();
  await until(()=>!panel.dataset.busy,'action completion');
}
async function disk(x){
  const local=await store.get(null);
  const primary=Object.fromEntries(Object.entries(local).filter(([k])=>k==='library'||k.startsWith('analysis:')));
  check(Object.keys(primary).length===primary.library.length+1,'unpaired saved reviews');
  return {primary:canonical(primary),journal:canonical(await x.api.journal())};
}
try{
  const {phase,token}=await (await fetch(endpoint,{cache:'no-store'})).json();
  await until(async()=>(await store.get('settingsResetFor040')).settingsResetFor040,'install reset');
  const marker=(await store.get('boundarySentinel')).boundarySentinel;
  if(phase==='clear'){
    check(!marker,'fresh profile');
    await store.set({boundarySentinel:token});
  }else check(marker===token,'wrong profile');
  await report({extension:browserAPI.runtime.id,ua:navigator.userAgent,prior});
  const tabId='tab-'+phase;
  let x=await fresh(tabId),id=tabId,ordinaryReload=false,retryRestored=false,manual=false,queued;
  if(phase==='clear'){
    const original=canonical(await saved(id));
    x=await reload(x);
    ordinaryReload=x.s.restoredAnalysis&&!x.trace.starts&&canonical(await saved(id))===original;
    check(ordinaryReload,'ordinary reload broken');
    check(await x.api.clear({confirmed:true}),'clear failed');
  }else if(phase==='remove'){
    check(await x.api.update(rows=>rows.filter(r=>r.id!==id)),'library removal failed');
  }else{
    id='pending-'+phase;
    queued=await quota(x,id);
    if(phase==='discard'){
      await click(x,'Discard backup');
      check(!(await x.api.journal()).length,'discard failed');
    }else if(phase==='retry'){
      await x.api.retryReviewSaves();
      check(idle(x)&&await saved(id)&&!(await x.api.journal()).length,'retry failed');
    }
  }
  check(item(tabId)?.meta?.gameId===id,'unexpected session key');
  check(!(await store.get('job:'+tabId))['job:'+tabId],'unexpected second one-shot job');
  if(phase!=='retry')check(!await saved(id)&&!await library(id),'unclean before reload');
  x=await reload(x);
  const starts=x.trace.starts,blank=!!x.s.blank,autoSaved=!!await saved(id);
  const retained=!!item(tabId);
  if(phase==='retry'){
    retryRestored=x.s.restoredAnalysis&&!starts&&autoSaved&&
      canonical(await saved(id))===canonical(queued.payload.analysis);
    check(retryRestored,'retry did not restore');
  }else{
    check(autoSaved===prior&&!!await library(id)===prior&&blank===!prior&&!!starts===prior,'reload behavior');
    if(phase==='pending'){
      const rows=await x.api.journal();
      check(retained&&rows.length===1&&canonical(rows[0])===canonical(queued),'pending evidence lost');
      if(!prior){
        await click(x,'Recover reviews');
        manual=canonical(await saved(id))===canonical(queued.payload.analysis)&&
          !x.trace.starts&&!(await x.api.journal()).length;
        check(manual,'explicit recovery failed');
      }
    }else check(retained===prior,'retired tab payload still present');
  }
  await report({checkpoint:phase,disk:await disk(x),ordinaryReload,retryRestored,manual,starts,
    blank,autoSaved,retained,remaining:(await x.api.journal()).length});
}catch(error){
  const state=Array.from(document.querySelectorAll('iframe'),f=>{
    const w=f.contentWindow;
    return {trace:w.recoveryTrace,blank:w.recovery?.S?.blank,completed:w.recovery?.S?.completed,
      message:f.contentDocument.querySelector('#reviewRecovery')?.textContent?.slice(0,200)};
  });
  await report({error:error.message,stage,state,stack:error.stack?.slice(0,400)});
}
