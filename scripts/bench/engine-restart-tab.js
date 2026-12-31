// Test-only command listener in two real extension tabs. No frame references or
// shared application state. Bind only to a ticket created by our test page.
{
  const args=new URLSearchParams(location.search);
  const role=args.get('testRole'),ticket=args.get('ticket');
  if(ticket&&['older','newer','suspend'].includes(role)){
    const bus=new BroadcastChannel(ticket);
    const send=(event,fields={})=>bus.postMessage({role,event,...fields});
    const waitFor=async(fn,label)=>{
      const start=Date.now();
      while(Date.now()-start<18000){
        if(await fn())return;
        await new Promise(resolve=>setTimeout(resolve,60));
      }
      throw Error('Timed out waiting for '+label);
    };
    (async()=>{
      await waitFor(()=>S.restoredAnalysis,'tab restore');
      if(S.meta.gameId!=='reference'||S.activeEngineBuild!=='sf19lite')throw Error('Incorrect tab reference');
      const tab=await browserAPI.tabs.getCurrent();
      bus.onmessage=async({data})=>{
        if(data.to!==role)return;
        try{
          if(data.command==='startHeld'){
            void startAnalysis();
            await waitFor(()=>window.recoveryTrace.fired&&S.analyzing,'held search');
            if(!S.completed||S.completed===S.total)throw Error('Missing partial review');
            send('held',{completed:S.completed,total:S.total});
          }else if(data.command==='queue'){
            window.storageFault.arm('set','analysis:reference','QUOTA_BYTES quota exceeded');
            const saved=await saveToLibrary();
            if(saved||_pendingReviewSaves.size!==1)throw Error('Failed save not queued');
            send('queued');
          }else if(data.command==='replace'){
            S.settings.enginePath='nnue';
            await startAnalysis();
            await waitFor(async()=>!_pendingReviewSaves.size&&
              (await browserAPI.storage.local.get('analysis:reference'))['analysis:reference']?.engineBuild==='nnue',
              'new scoring build');
            send('committed');
          }else if(data.command==='retry'){
            await retryReviewSaves();
            const conflict=Array.from(_pendingReviewSaves.values()).some(record=>record.conflict);
            send('retried',{conflict});
          }else throw Error('Invalid test command');
        }catch(error){send('error',{message:error.message});}
      };
      send('ready',{id:tab.id,starts:window.recoveryTrace.starts});
    })().catch(error=>send('error',{message:error.message}));
  }
}
