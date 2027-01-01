const pgn='[SetUp "1"]\n[FEN "3k4/8/1p1pp1p1/8/8/8/8/R1R1KR1R w - - 0 1"]\n\n1. Ra5 bxa5 2. Rc5 dxc5 3. Rf5 exf5 4. Rh5 gxh5 *';
const CALIB={version:'synthetic',quality:{outcome:SF19_OUTCOME,choice:{temperature:3},candidateVersion:'toy'},
  movesOnly:{sf19:{candidateVersion:'toy',model:{}}}};
const S={},UI={},profileWorkspace=null,learningWorkspace=null,DEFAULT_SETTINGS={enginePath:'sf19lite'};
const bookLookup=()=>undefined;
function renderEngine() {}
function paintBoard() {}
function renderBestArrow() {}
function renderReview() {}
function renderStats() {}
function renderGraph() {}
function renderMoves() {}

function initialise({primary='sf19lite',preferred=primary,invalidRoot}) {
  const positions=buildPositions(pgn);
  const bests=positions.slice(1).map((move,i)=>{
    const bestmove=move.from+move.to,score={cp:i%2?40:650,wdl:[800,180,20]};
    const build=i===5 && invalidRoot ? invalidRoot : primary;
    const root={bestmove,score,playedScore:{...score},
      lines:[{depth:16,multipv:1,bound:'exact',pv:bestmove,score}],
      calibration:{version:'synthetic',build,nodes:build==='sf19lite'?20000:null,
        contextVersion:null,qualityVersion:null}};
    if(build==='sf19lite') root.ratingEvidence={candidateVersion:'toy',bestmove,best:score,played:score};
    return root;
  });
  const pv=new Chess(positions.at(-1).fen).moves({verbose:true})[0].lan,score={cp:-50};
  bests.push({score,bestmove:pv,pv,lines:[{score,pv,multipv:1,bound:'exact',depth:16}]});
  Object.assign(S,{pgn,positions,bests,idx:0,total:8,settings:{classifyLines:1,engineLines:1,
    engineDepth:16,engineHash:32,engineSkill:20,enginePath:preferred,ratingMode:'moves',
    clsClearAdv:2,clsMistakeLoss:1.2,clsMissTol:0.5},
    activeEngineBuild:primary,engineFallbackBuild:primary===preferred?null:primary,batchGen:1,
    players:{w:{},b:{}},meSide:'w',headers:{},clocks:[],_sacCache:[],_offers:[],_forcedCache:[],
    acc:{},accElo:{},counts:{},searchPreviews:[],evals:bests.map((b,i)=>whiteRel(b.score,positions[i].fen))});
  computeDerived();
}

const builds=()=>[S.activeEngineBuild,S.engineFallbackBuild];
const core=()=>JSON.stringify({bests:S.bests.map(({annotationSearch,...rest})=>rest),evals:S.evals,
  acc:S.acc,calibrated:S.calibrated,verdict:S.verdict});
let original;
function snapshot() {
  return {builds:builds(),generation:S.batchGen,unchanged:core()===original,pending:[...S.brilliantChecks],
    brilliant:S.classif.flatMap((c,i)=>c==='brilliant'?[i-1]:[]),
    stored:S.bests.flatMap((r,i)=>r.annotationSearch?[i]:[]),
    usable:S.bests.flatMap((r,i)=>annotationRoot(i,S,true)!==r?[i]:[])};
}

function saveToLibrary() { record.saves.push(snapshot()); }
const accept=rememberAnnotationSearch;
rememberAnnotationSearch=function(i,key,count,result) {
  const accepted=accept(i,key,count,result);
  const worker=record.workers.at(-1);
  if(accepted) record.accepted.push({i,keyBuild:JSON.parse(key)[3],search:record.searches.length-1,
    pathBuild:worker.build,names:[...worker.names],
    proof:S.bests[i].annotationSearch.result.verificationBuild??null,
    primary:S.bests[i].calibration.build,...snapshot()});
  return accepted;
};

initialise(scenario);
record.complete=completeAnalysis(S,S.total+1) && scoringEvidenceComplete(S.bests,S.total,CALIB)
  && ratingEvidenceComplete(S.positions,S.bests,S.players,S.settings.ratingMode,CALIB);
original=core();
record.initial=snapshot();
({
  begin:()=>requestPanelLines(),
  navigate:()=>{S.idx=2;renderEngineCurrent();},
  inspect:()=>({owner:panelWarmJob,state:snapshot()}),
  advance:()=>{S.batchGen++;},
  stop:()=>stopPanelPrecalculation(),
  root:()=>panelWarmJob?.idx,
  args:()=>({fen:S.positions[panelWarmJob.idx].fen,history:searchHistory(S.positions,panelWarmJob.idx)})
});
