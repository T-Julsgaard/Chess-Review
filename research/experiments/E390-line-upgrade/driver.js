// Executed inside the synthetic analysis excerpt. No user review, network,
// browser, UCI transport or rendering calls. Exercise the background queue.
const probe={results:[],activeWrites:0,changed:false,mounts:0};
const id='line-upgrade',storageKey='analysis:'+id;
const practiceSpots=()=>[];
let statsRefs=null;
function hideQTip(){}
function renderEngineCurrent(){}
function renderLibrary(){}
function resetLiveEngine(){stopPanelPrecalculation();}
function resetHelperEngine(){}
function invalidateVariationEvals(){}
function scheduleReanalyze(){throw Error('Unexpected primary request');}

const observed=[];
const realSave=saveToLibrary;
saveToLibrary=function(...args){
  const pending=realSave(...args);
  observed.push(pending);
  return pending;
};
createEngine=async()=>({
  async analyse(fen,depth,count,history){
    const i=panelWarmJob.idx;
    return respond({i,fen,depth,count,history,build:S.activeEngineBuild,preferred:S.bests[i].bestmove,
      expected:{fen:S.positions[i].fen,history:searchHistory(S.positions,i)}});
  },
  terminate(){closed();}
});
async function open(){
  initialise({primary:'sf19lite'});
  Object.assign(S,{meta:{gameId:id},library:[],analyzing:false,reviewDepth:null,
    analyzedMultipv:1,threatCache:new Map(),panelToken:0});
  const data=await browserAPI.storage.local.get(['library',storageKey,'settings']);
  Object.assign(S.settings,data.settings);
  S.library=data.library||[];
  const saved=data[storageKey],payload={pgn:S.pgn};
  /* restore */
  computeDerived();
  if(!saved){
    if(!await saveToLibrary('primary'))throw Error('Could not seed primary');
  }else if(!restored)throw Error('Restore refused');
  return !!restored;
}
async function settle(){
  const job=panelWarmJob;
  if(job)await job.promise;
  await Promise.all(observed);
  if(probe.activeWrites)throw Error('Writes still active');
  return {
    actions:probe.results.splice(0).map(e=>[e.kind,e.result]),
    changed:probe.changed,pending:_pendingReviewSaves.size,warning:_reviewSaveWarning,
    local:S.bests.map(b=>b.annotationSearch?.count??0),
    awards:brilliantMoves(S.positions,S.classif).map(m=>m.ply-1),
    mode:S.settings.ratingMode,lines:S.settings.classifyLines
  };
}
({open,settle,lines:n=>setEngineSetting('classifyLines',n),mode:()=>setEngineSetting('ratingMode','context'),
  warm:schedulePanelPrecalculation,retry:retryReviewSaves})
