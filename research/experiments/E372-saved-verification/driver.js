// The only persistence boundary is an in-memory capture of saveToLibrary.
// All primary data and both players are synthetic.
const _pendingReviewSaves=new Map();
const currentGameId=()=> 'synthetic', practiceSpots=()=>[], myResult=()=>'*', gameType=()=> 'test';
function renderReviewSaveStatus() {}
function persistReviewSnapshot(snapshot) {
  output.push({analysis:snapshot.analysis,rec:snapshot.rec,pending:[...S.brilliantChecks]});
  return Promise.resolve(true);
}
function configure(scenario) {
  initialise(scenario);
  Object.assign(S,{meta:{},analyzing:false,analyzedMultipv:1,reviewDepth:null});
}
function seed(scenario) {
  configure(scenario);
  for (const i of [0,2,4,6]) {
    if(i>=(scenario.cut??8)) continue;
    const file='acfh'[i/2];
    const moves=[file+'1'+file+'5',file+'1'+file+'2'];
    if(scenario.different && !i) moves.reverse();
    const lines=moves.map((pv,j)=>({multipv:j+1,depth:16,bound:'exact',pv,
      score:{cp:j===0?650:scenario.negative?550:0}}));
    const build=S.activeEngineBuild;
    const result={bestmove:moves[0],pv:moves[0],score:lines[0].score,lines,
      verificationBuild:{build,name:build==='nnue'?'Stockfish 18 synthetic':'Stockfish 19 synthetic'}};
    S.bests[i].annotationSearch={key:panelContextKey(i),count:2,result};
  }
  computeDerived();
  saveToLibrary();
  return output[0];
}
function inspect() {
  const awards=S.classif.flatMap((label,i)=>label==='brilliant'?[i-1]:[]);
  return {pending:[...S.brilliantChecks],awards,build:S.activeEngineBuild,primary:core()};
}
function load(saved,scenario) {
  configure(scenario);
  S.bests=[]; S.evals=[]; S.activeEngineBuild=null; S.engineFallbackBuild=null;
  const payload={pgn:S.pgn};
  /* saved restore excerpt */
  if(!restored) return false;
  computeDerived();
  return true;
}
async function backfill(saved,rec,scenario) {
  configure(scenario);
  S.settings.engineDepth=20;
  S.activeEngineBuild=S.activeEngineBuild==='nnue'?'sf19lite':'nnue';
  browserAPI.storage.local.get=async key=>({[key]:structuredClone(saved)});
  const moves=await savedBrilliants(rec);
  return moves===null?null:moves.map(m=>m.ply-1);
}
({
  seed,load,inspect,backfill,
  projection:()=>brilliantMoves(S.positions,S.classif),
  begin:()=>requestPanelLines(),
  owner:()=>panelWarmJob,
  stop:()=>stopPanelPrecalculation(),
  root:()=>panelWarmJob?.idx,
  args:()=>({fen:S.positions[panelWarmJob.idx].fen,history:searchHistory(S.positions,panelWarmJob.idx)}),
  valid:(i,extra)=>reusable(extra,panelContextKey(i),S.bests[i].calibration?.build,S.positions[i].fen,reviewDepth())
});
