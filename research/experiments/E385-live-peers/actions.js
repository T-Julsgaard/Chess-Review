// Appended to the disposable analysis module only. The existing E382
// helpers create the ticketed bus, wait for the real queue and operate UI.
import {game as trialGameData} from './games.mjs';
import {projection as trialProjection} from './gate.mjs';
import {canonical as trialCanonical} from './policy.js';
{
  /* E382 helpers */
  let hold=null,pending=null;
  const counts=()=>({go:probe.go,workers:probe.workers,terminated:probe.terminated,save:probe.attempts,results:probe.results.length,
    primary:probe.primary,mounts:probe.mounts,external:probe.external});
  const owner=()=>({id:currentGameId(),...counts(),restored:S.restoredAnalysis,mode:S.settings.ratingMode,
    ordinary:S.settings.devRatingView,build:S.activeEngineBuild,decisions:[S.calibrated.w.decisions,S.calibrated.b.decisions]});
  const gate=probe.peers=trialProjection({state:()=>S,id:currentGameId,calibration:()=>CALIB,
    open:()=>import('./peer-runtime.mjs'),sha256:'__SHA256__',
    load:async({signal})=>{
      const response=await fetch(chrome.runtime.getURL('synthetic.bin'),{signal});
      if(!hold || hold.used)return response;
      hold.used=true;
      require(response.ok,'Missing synthetic bytes');
      const bytes=await response.arrayBuffer();
      hold.started.resolve();
      // Even if cancellation arrives after I/O, deliver this stale response
      // last. The gate must refuse to publish the obsolete game.
      await hold.release.promise;
      return new Response(bytes);
    }});
  async function review(){
    const identity=owner();
    const expected=trialGameData(identity.id.slice(5));
    require(identity.id===expected.id&&S.pgn===expected.pgn&&S.total===expected.total&&
      identity.build===expected.build&&Number(S.players.w.rating)===expected.white&&Number(S.players.b.rating)===expected.black,
      'Incorrect game or account');
    require(identity.ordinary==='current'&&!S.analyzing&&!_pendingReviewSaves.size&&
      !_reviewSaveRetry&&completeAnalysis(S,S.total+1)&&!probe.external&&!probe.errors.length,'Review not ready');
    const data=await local.get(['analysis:'+identity.id,'library',job]);
    const saved=data['analysis:'+identity.id];
    const session=JSON.parse(sessionStorage.getItem(job));
    require(!data[job]&&session?.pgn===S.pgn&&data.library.some(r=>r.id===identity.id&&r.pgn===S.pgn)&&
      saved?.pgn===S.pgn&&saved.engineBuild===identity.build&&
      scores(saved)===scores({pgn:S.pgn,engineBuild:identity.build,bests:S.bests,evals:S.evals}),'Detached scoring roots');
    return {identity,expected,saved};
  }
  async function fingerprint(){
    const [state,storage,dom]=await Promise.all([
      trialHash(trialCanonical({pgn:S.pgn,players:S.players,headers:S.headers,mode:S.settings,meta:S.meta,
        calibrated:S.calibrated,bests:S.bests,evals:S.evals,positions:S.positions,acc:S.acc,idx:S.idx,
        classif:S.classif,gameStats:S.gameStats,owner:owner()})),
      local.get(null).then(data=>trialHash(trialCanonical(data))),
      trialHash(document.documentElement.outerHTML)
    ]);
    return {state,storage,dom,...counts()};
  }
  async function isolated(action){
    await settle();
    // Let the app's deferred layout save and coach typing finish first.
    let quiet=performance.now();
    const reset=()=>{quiet=performance.now();};
    const background=new MutationObserver(reset);
    background.observe(document.documentElement,{subtree:true,attributes:true,childList:true,characterData:true});
    chrome.storage.onChanged.addListener(reset);
    try {await until(()=>!_coachTalking&&performance.now()-quiet>300,'pre-view idle');}
    finally {background.disconnect();chrome.storage.onChanged.removeListener(reset);}
    const before=await fingerprint(),changes=[];
    const observe=events=>changes.push(...events.map(e=>e.type+' '+e.target.nodeName+' '+(e.attributeName||'')));
    const observer=new MutationObserver(observe);
    observer.observe(document.documentElement,{subtree:true,attributes:true,childList:true,characterData:true});
    const write=()=>changes.push('storage');
    chrome.storage.onChanged.addListener(write);
    try {
      const result=await action();
      await wait(35);
      const after=await fingerprint();
      observe(observer.takeRecords());
      require(!changes.length&&trialCanonical(before)===trialCanonical(after),
        'Projection effects '+JSON.stringify({changes:changes.slice(0,8),before,after}));
      return {result,before,after,mutations:changes.length,calls:gate.metrics()};
    } finally {observer.disconnect();chrome.storage.onChanged.removeListener(write);}
  }
  async function score(){
    const {identity,expected,saved}=await review();
    const test=await isolated(()=>gate.view('peer-rms'));
    const {calculate}=await import('./independent.mjs');
    return {identity,expected:calculate(expected,saved,CALIB),...test};
  }
  async function switchTo(name){
    const target=trialGameData(name),previous=probe.mounts,prior=counts(),metrics=gate.metrics();
    library();
    click(query('.lib-card[data-game-id="'+target.id+'"] .lc-open'),'switch to '+name);
    await until(()=>probe.mounts>previous&&currentGameId()===target.id&&S.pgn===target.pgn&&!S.analyzing,'stored game '+name);
    if(S.libraryOpen)click(query('.lib-tab'),'close library');
    await settle();
    require(S.restoredAnalysis&&probe.primary===prior.primary&&probe.go===prior.go&&
      probe.attempts===prior.save&&metrics.files===gate.metrics().files,'Game change started work');
    return gate.metrics();
  }
  async function race(){
    const original=await review();
    hold={used:false,started:Promise.withResolvers(),release:Promise.withResolvers()};
    const start=await isolated(async()=>{
      pending=gate.view('peer-rms');
      await Promise.race([hold.started.promise,pending.then(()=>{throw Error('Missing delayed load');})]);
      return original.identity;
    });
    const transition=await switchTo('second');
    const second=await score();
    const late=await isolated(async()=>{hold.release.resolve();return await pending;});
    const repeat=await score();
    const shortTransition=await switchTo('short');
    const short=await score();
    return {start,transition,second,late,repeat,shortTransition,short};
  }
  async function dispatch({command}){
    await until(()=>!document.hidden,'active page');
    if(command==='reload'){location.reload();return;}
    let value;
    if(command==='view')value=await score();
    else if(command==='race')value=await race();
    else if(command==='mode'){
      const prior=counts();
      await settings();
      const section=[...document.querySelectorAll('.set-section')].find(el=>el.textContent.includes('Estimated rating'));
      click(section?.querySelector('.lib-dd-btn'),'rating dropdown');
      click([...section.querySelectorAll('.lib-dd-opt')].find(b=>b.textContent.trim()==='Use recorded rating'),'rating mode');
      await until(()=>probe.results.length>prior.results,'mode save');
      closeSettings();
      await settle();
      require(S.settings.ratingMode==='context'&&probe.go===prior.go&&probe.primary===prior.primary&&
        probe.results.at(-1)?.kind==='mode'&&probe.results.at(-1)?.result==='saved','Unexpected mode work');
      value=await score();
    }else throw Error('Unexpected command');
    bus.postMessage({type:'response',command,value});
  }
  (async()=>{
    await until(async()=>S.total>0&&!S.analyzing&&!document.body.hasAttribute('data-starting')&&
      !!sessionStorage.getItem(job)&&!(await local.get(job))[job],'initial review');
    await settle();
    const {identity}=await review(),tab=await chrome.tabs.getCurrent();
    const ordinary=await isolated(()=>gate.view(S.settings.devRatingView));
    require(!performance.getEntriesByType('resource').some(e=>/\/(peer-runtime\.mjs|codec\.mjs|synthetic\.bin)$/.test(e.name)),
      'Ordinary page loaded developer data');
    bus.onmessage=({data})=>dispatch(data).catch(failed);
    bus.postMessage({type:'ready',id:tab.id,value:{...identity,ordinaryCheck:ordinary}});
  })().catch(failed);
}
