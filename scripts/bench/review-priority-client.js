// Injected only into a disposable extension copy, before main() starts.
const bench = window.parent.__case;
const started = performance.now(), clock = () => performance.now() - started;
const pause = ms => new Promise(resolve => setTimeout(resolve,ms));
const paint = () => new Promise(resolve => requestAnimationFrame(()=>requestAnimationFrame(resolve)));
const searches = [], nav = [], seen = new Set();
const probe = {nav, searches, startVisible:!document.hidden};
window.__priority = probe;

const originalSearch = Engine.prototype.analyse;
Engine.prototype.analyse = async function(...args) {
  const t = clock(), busy=S.analyzing;
  const r = await originalSearch.apply(this,args);
  const raw = clock()-t;
  // CDP throttling of the renderer is not a reliable WASM speed limit.
  // Explicitly pace completed requests without changing any Stockfish inputs.
  if (bench.pace>1) await pause((bench.pace-1)*raw);
  searches.push({i:args[3]?.moves.length,lines:args[2],busy,raw,ms:clock()-t});
  return r;
};
const originalOnly = onlyGoodReply;
onlyGoodReply = (i,s) => {
  if (s===S) seen.add(i-1);
  return originalOnly(i,s);
};
const originalComplete = completeReviewLines, originalMissing = missingReviewLines;
completeReviewLines = async (engines, gen, build) => {
  if (gen!==S.batchGen) return;
  probe.primary=clock();
  probe.pool=engines.length;
  if (bench.mode==='deferred') return;
  if (bench.mode==='full') return originalComplete(engines,gen,build);
  seen.clear();
  classifyLine(S);
  probe.gates=[...seen];
  const required=new Set([...seen,...S.offerChecks,...S.brilliantChecks,S.idx]);
  probe.required=[...required];
  missingReviewLines = count => originalMissing(count).filter(i=>required.has(i));
  try {
    await originalComplete(engines,gen,build);
    // Navigation may have moved during a search. Keep the final view ready too.
    if (!required.has(S.idx) && gen===S.batchGen) {
      required.add(S.idx);
      await originalComplete(engines,gen,build);
    }
  } finally { missingReviewLines=originalMissing; }
};
function initialState() {
  const pick = label => S.classif.flatMap((c,i)=>c===label?[i]:[]);
  return {great:pick('great'),classes:S.classif.slice(1),grades:S.moveGrades.slice(1),
    acc:{...S.acc},scores:S.bests.map(b=>[b.bestmove,b.score,b.playedScore]),
    critical:['w','b'].map(c=>S.gameStats?.[c]?.critical??null),
    cached:S.bests.filter(b=>b.annotationSearch).length,idx:S.idx,
    lines:cachedPanelLines()?.lines?.length||0,offers:S.offerChecks.slice(),engine:S.activeEngineBuild};
}
const originalSave=saveToLibrary;
saveToLibrary = (...args) => {
  if (!S.analyzing && !S.analysisError && S.total && !probe.first) {
    probe.ready=clock();
    probe.first=initialState();
    probe.visible=!document.hidden;
  }
  return originalSave(...args);
};
probe.status=()=>({ready:probe.ready,error:S.analysisError,progress:S.completed});
probe.visit=async i=>{
  const t=clock();
  go(i,{animate:false});
  const sync=clock()-t;
  const cached=!!cachedPanelLines();
  const drawn=paint().then(()=>clock()-t);
  const expire=t+90000;
  while (!cachedPanelLines() && clock()<expire) await pause(12);
  const entry=cachedPanelLines();
  if (!entry || S.idx!==i) throw Error('Panel did not follow navigation');
  const panel=clock()-t;
  nav.push({i,cached,sync,drawn:await drawn,panel,lines:entry.lines});
};
probe.finish=()=>({
  ...probe, elapsed:clock(), later:initialState(), jobDone:panelWarmJob?.finished,
  starts:S.positions.length
});
