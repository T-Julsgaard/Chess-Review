// Appended only to the isolated full analysis.js. Inspect the real state and
// activate controls via DOM events. No direct save, analysis or retry calls.
import {pgn as trialGame,gameId as trialId,digest as trialHash} from './fixture.js';
import {condition as trialCondition,queueMonitor as trialQueueMonitor} from './idle.js';
{
  const bus=new BroadcastChannel(probe.ticket);
  const local=chrome.storage.local;
  const job='job:'+location.hash.slice(1);
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  const require=(ok,label)=>{if(!ok)throw Error(label);};
  const query=selector=>document.querySelector(selector);
  const byName=(selector,text)=>[...document.querySelectorAll(selector)].find(b=>b.textContent.trim()===text);
  const click=(button,label)=>{
    require(button?.isConnected && !button.disabled && !button.closest('[inert]'),'Missing or inactive '+label);
    button.click();
  };
  const failed=e=>bus.postMessage({type:'error',error:String(e?.stack||e),results:probe.results});
  async function until(fn,label) {
    const end=performance.now()+45000;
    while(performance.now()<end) {
      if(probe.errors.length) throw Error(probe.errors.join(','));
      if(S.analysisError)throw Error(S.analysisError);
      const error=query('#error');
      if(error&&!error.hidden&&error.textContent)throw Error(error.textContent);
      if(await trialCondition(fn))return;
      await wait(35);
    }
    throw Error('Timed out '+label+' '+JSON.stringify([S.total,S.completed,S.analysisError,probe.results]));
  }
  const idle=trialQueueMonitor();
  const ready=()=>idle({owner:panelWarmJob,foreground:S._panelRequest,analyzing:S.analyzing,
    retrying:_reviewSaveRetry,activeWrites:probe.activeWrites,pending:_pendingReviewSaves,saving:_savingReviewSnapshots});
  async function settle(){
    await wait(60);
    await until(async()=>{
      if(!ready())return false;
      await wait(40);
      return ready();
    },'settling panel and saves');
    require(!probe.external && !probe.errors.length,'Unexpected request or error: '+JSON.stringify(probe.errors));
  }
  function status(){
    const box=UI.saveStatus,btn=box?.querySelector('button');
    if(!box||box.hidden)return null;
    require(box.getClientRects().length,'Save notice has no layout');
    if(btn)require(btn.getClientRects().length&&btn.getAttribute('aria-disabled')!=='true','Button unavailable');
    return {text:box.firstChild.textContent,button:btn?.textContent??null};
  }
  async function snapshot(){
    const session=JSON.parse(sessionStorage.getItem(job));
    require(session?.pgn===trialGame&&session.meta?.gameId===currentGameId(),'Wrong session');
    require(!(await local.get(job))[job],'Unconsumed job');
    require(S.pgn===trialGame&&S.total===20&&completeAnalysis(S,21),'Incomplete review');
    return {id:currentGameId(),restored:S.restoredAnalysis,build:S.activeEngineBuild,label:activeEngineName(),
      evidence:await trialHash(scores({engineBuild:S.activeEngineBuild,pgn:S.pgn,bests:S.bests,evals:S.evals})),
      mode:S.settings.ratingMode,lines:S.settings.classifyLines,engine:S.settings.enginePath,
      pending:_pendingReviewSaves.size,notice:status(),mounts:probe.mounts,primary:probe.primary,
      results:[...probe.results],attempts:probe.attempts,failed:probe.failed,reads:probe.reads,
      workers:probe.workers,go:probe.go,archive:probe.archive,registered:Object.hasOwn(ENGINE_BUILDS,'nnue'),
      external:probe.external,errors:[...probe.errors]};
  }
  async function settings(){
    if(UI.settings.hidden)click(query('[aria-label="Settings"]'),'settings');
    await until(()=>!UI.settings.hidden&&!!query('.set-category .lib-dd-btn'),'settings category');
    if(!query('[data-setting="classifyLines"]')) {
      click(query('.set-category .lib-dd-btn'),'category dropdown');
      click(byName('.set-category .lib-dd-opt .set-category-name','Engine'),'engine settings');
    }
    await until(()=>!!query('[data-setting="classifyLines"]'),'analysis controls');
  }
  function closeSettings(){
    if(!UI.settings.hidden)click(query('[aria-label="Settings"]'),'close settings');
  }
  function library(){
    closeSettings();
    if(!S.libraryOpen)click(query('.lib-tab'),'library');
  }
  // An offline archive provider feeds only the mounted test extension. Other
  // production import logic, including duplicate detection, stays in place.
  libraryImportHooks.archive=()=>async(month,signal,publish)=>{
    if(!signal.aborted&&month.getUTCMonth()===new Date().getUTCMonth())
      publish([{white:'River',black:'Guest',date:Math.floor(Date.now()/1000),pgn:trialGame,
        result:'w',speed:'blitz',meta:{gameId:trialId('import'),timeClass:'blitz'}}]);
  };
  async function dispatch({command,fail}) {
    await until(()=>!document.hidden,'tab activation');
    const before=probe.results.length;
    if(command==='reload') {location.reload();return;}
    if(command==='refresh') {
      click(byName('.review-save-status button','Load saved review'),'refresh');
      return;
    }
    if(command==='row') {
      library();
      click(query('.lib-card.active .lc-open'),'current row');
      await wait(120);
      if(S.libraryOpen)click(query('.lib-tab'),'close library');
    } else if(command==='import') {
      library();
      click(query('.lib-import-btn'),'import');
      await until(()=>query('#libraryImport')?.dataset.state==='form','import form');
      const input=query('.li-input');
      input.value='River';
      input.dispatchEvent(new Event('input'));
      await until(()=>!!query('.li-go')?.textContent.trim().startsWith('Import 1 '),'offline preview');
      query('.li-form').requestSubmit();
      await until(()=>query('#libraryImport')?.dataset.state==='done','import complete');
      await until(()=>probe.results.length>before,'import save');
    } else if(command==='retry') {
      click(byName('.review-save-status button','Retry saving'),'retry');
      await until(()=>probe.results.length>before,'retry');
    } else {
      await settings();
      probe.reject=!!fail;
      if(command==='replace') {
        click(byName('.set-seg button','Stockfish 19 Lite'),'build');
        await until(()=>!!query('.calibration-warning-actions'),'build warning');
        click(byName('.calibration-warning-actions button','Continue'),'confirmation');
      } else if(command==='mode'){
        const section=[...document.querySelectorAll('.set-section')].find(el=>el.textContent.includes('Estimated rating'));
        click(section?.querySelector('.lib-dd-btn'),'rating dropdown');
        click([...section.querySelectorAll('.lib-dd-opt')].find(b=>b.textContent.trim()==='Use recorded rating'),'rating mode');
      } else {
        require(command==='lines'||command==='single','Invalid command');
        click(query('[data-setting="classifyLines"][data-value="'+(command==='lines'?2:1)+'"]'),'lines');
      }
      await until(()=>probe.results.length>before,'write '+command);
      closeSettings();
    }
    await settle();
    bus.postMessage({type:'response',command,value:await snapshot()});
  }
  (async()=>{
    await until(async()=>S.total===20&&!S.analyzing&&!document.body.hasAttribute('data-starting')&&
      !!sessionStorage.getItem(job)&&!(await local.get(job))[job],'initial page');
    await settle();
    const tab=await chrome.tabs.getCurrent();
    bus.onmessage=({data})=>dispatch(data).catch(failed);
    bus.postMessage({type:'ready',id:tab.id,value:await snapshot()});
  })().catch(failed);
}
