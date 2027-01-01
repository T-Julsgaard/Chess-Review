// Appended to each isolated module after the same application excerpts.
// No automatic startup, book, calibration asset, user state or data files.
const pgn = '[SetUp "1"]\n[FEN "4k3/8/2p2p2/8/8/8/8/1R2K1R1 w - - 0 1"]\n\n1. Rb5 cxb5 2. Rg5 fxg5 *';
const CALIB = {
  version:'synthetic', quality:{outcome:SF19_OUTCOME,choice:{temperature:3}},
  movesOnly:{sf19:{candidateVersion:'toy'}},
  context:{sf19:{candidateVersion:'toy',model:{bandwidth:200,peers:
    Array.from({length:24},(_,i)=>({rating:1200,quality:76+i,weight:1}))}}}
};
const S = {}, UI = {}, learningWorkspace = null, profileWorkspace = null;
const DEFAULT_SETTINGS = {enginePath:'sf19lite'};
const bookLookup = () => undefined;
let trace, saves, activeWorkers, attempt, faults;
function renderEngineCurrent() {}
function renderSettings() {}
function renderEngine() {}
function ensureLiveEngine() { throw Error('Live analysis is outside the queue fixture'); }
function paintBoard() {}
function renderBestArrow() {}
function renderReview() {}
function renderStats() {}
function renderGraph() {}
function renderMoves() {}
function saveToLibrary() { saves.push(snapshot()); }

function initialise() {
  const positions = buildPositions(pgn);
  const bests = positions.slice(1).map((move,i) => {
    const bestmove = i===1 ? 'e8d8' : move.from + move.to;
    check(new Chess(positions[i].fen).moves({verbose:true}).some(m=>m.lan===bestmove),'illegal synthetic line');
    const score = {cp:i%2 ? 40 : 650,wdl:[800,180,20]};
    const playedScore = i===1 ? {cp:0,wdl:[400,300,300]} : {...score};
    return {bestmove,score,playedScore,
      lines:[{depth:14,multipv:1,bound:'exact',pv:bestmove,score}],
      calibration:{version:'synthetic',build:'sf19lite',nodes:20000,contextVersion:'toy'},
      ratingEvidence:{candidateVersion:'toy',bestmove,best:score,played:playedScore}};
  });
  Object.assign(S,{
    pgn,positions,bests,idx:0,total:4,settings:{classifyLines:1,engineLines:1,
      engineDepth:16,engineHash:32,engineSkill:20,enginePath:'sf19lite',ratingMode:'context',
      clsClearAdv:2,clsMistakeLoss:1.2,clsMissTol:0.5},
    activeEngineBuild:'sf19lite',engineFallbackBuild:null,batchGen:(S.batchGen||0)+1,
    players:{w:{rating:1200},b:{rating:1200}},meSide:'w',headers:{},clocks:[],
    _sacCache:[],_offers:[],_forcedCache:[],acc:{},accElo:{},counts:{},searchPreviews:[],
    evals:bests.map((b,i)=>whiteRel(b.score,positions[i].fen))
  });
  computeDerived();
}

function primary() {
  const bests=S.bests.map(row=>{
    const base={...row};
    delete base.annotationSearch;
    return base;
  });
  return JSON.stringify({bests,evals:S.evals,
    acc:S.acc,accMove:S.accMove,calibrated:S.calibrated,verdict:S.verdict});
}
function snapshot() {
  return {
    grades:[...S.moveGrades],labels:[...S.classif],pending:[...S.brilliantChecks],
    annotations:S.bests.map(r=>r.annotationSearch ? structuredClone(r.annotationSearch) : null),
    unchanged:primary()===trace.primary
  };
}
function check(condition,label) { if (!condition) throw Error(label); }

// Browser Worker is genuine. Only the search responses come from the script.
// Real UCI worker errors must reject pending calls via Engine._onWorkerError.
const NativeWorker = globalThis.Worker;
class ScriptedWorker extends NativeWorker {
  constructor(url) {
    check(url.startsWith('engine/stockfish-19-lite-single.js#'),'unexpected build');
    super('worker.js');
    check(activeWorkers++===0,'overlapping worker ownership');
    this.entry = {commands:[],messages:[],errors:0,terminated:false};
    trace.workers.push(this.entry);
    this.addEventListener('error',event=>{
      check(event.message.includes('E366 scripted worker failure'),'unexpected worker fault');
      event.preventDefault();
      this.entry.errors++;
    });
    this.addEventListener('message',({data})=>{
      this.entry.messages.push(data);
      if (!data.includes('multipv 2')) return;
      const mode = this.mode;
      // The unmodified production onmessage must receive both lines first.
      if (mode==='crash') super.postMessage('audit:fail');
      if (mode==='cancel') setTimeout(()=>stopPanelPrecalculation(),0);
    });
  }
  postMessage(command) {
    this.entry.commands.push(command);
    if (command.startsWith('go ')) {
      const root = panelWarmJob.idx;
      check(root===0 || root===2,'unexpected root');
      const mode = faults[root]?.[attempt[root]++] ?? 'ok';
      this.mode = mode;
      trace.searches.push({root,mode,worker:trace.workers.length-1,prior:snapshot()});
      super.postMessage({mode,first:root?'g1g5':'b1b5',second:root?'g1g2':'b1b2'});
    }
    super.postMessage(command);
  }
  terminate() {
    if (!this.entry.terminated) {
      this.entry.terminated=true;
      activeWorkers--;
    }
    super.terminate();
  }
}

async function settle() {
  await requestPanelLines();
  const job = panelWarmJob;
  check(job,'missing owner');
  await new Promise(resolve=>setTimeout(resolve,0));
  check(job.promise,'missing deferred task');
  await job.promise;
  check(!job.engine && !job.pending && job.idx===null && !activeWorkers,'unreleased task');
  return job;
}

export async function exercise(scenario) {
  check(!document.hidden,'backgrounded audit page');
  check(!panelWarmJob,'leftover task');
  saves=[]; attempt={0:0,2:0}; activeWorkers=0; faults=scenario.faults;
  trace={name:scenario.name,workers:[],searches:[],saves};
  initialise();
  trace.primary=primary();
  trace.initial=snapshot();
  const output = document.querySelector('output');
  output.textContent=trace.primary;
  const previous=globalThis.Worker;
  globalThis.Worker=ScriptedWorker;
  try {
    const job=await settle();
    trace.once={state:snapshot(),calls:trace.searches.length,saves:saves.length,cancelled:job.cancelled};
    if (!job.cancelled) {
      // Navigation to another index with the same game and options.
      // The scripted worker is healthy now, so a retry could make progress.
      faults={}; S.idx=2;
      await requestPanelLines();
      trace.sameOwner=panelWarmJob===job;
      if (panelWarmJob && !trace.sameOwner) {
        await new Promise(resolve=>setTimeout(resolve,0));
        await panelWarmJob.promise;
      }
    }
    trace.nav={state:snapshot(),calls:trace.searches.length,saves:saves.length};
    stopPanelPrecalculation();
    if (S.brilliantChecks.length) {
      if (job.cancelled) S.batchGen++;
      faults={};
      await settle();
    }
    trace.final=snapshot();
    check(output.textContent===primary(),'changed primary review');
    check(!panelLineCache.size && !activeWorkers,'leaked panel evidence or worker');
    return trace;
  } finally {
    stopPanelPrecalculation();
    globalThis.Worker=previous;
  }
}
