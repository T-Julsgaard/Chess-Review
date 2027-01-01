const storage=chrome.storage.local;
let fault=null,blocked=false,action=null,mounted=null,readOnly=false,lastWrite;
const failures=[];
const browserAPI={storage:{local:{
  get:keys=>storage.get(keys),
  remove:keys=>storage.remove(keys),
  async set(rows) {
    if(fault==='before') {
      blocked=true;
      return new Promise(()=>{}); // The controller destroys this document.
    }
    if(fault==='reject') {
      fault=null;
      throw Error('E375 injected write rejection');
    }
    await storage.set(rows);
  }
}}};
const practiceSpots=()=>[];
function renderLibrary() {}
const rawSave=saveToLibrary;
saveToLibrary=function() {
  if(readOnly) throw Error('E375 read-only review');
  lastWrite=rawSave();
  return lastWrite;
};
function prepare(id,build) {
  initialise({primary:build});
  Object.assign(S,{meta:{gameId:id},library:[],analyzing:false,analyzedMultipv:1,reviewDepth:null});
}
function pair(i,negative=false) {
  const file='acfh'[i/2];
  const lines=[5,2].map((rank,j)=>({multipv:j+1,depth:16,bound:'exact',pv:file+'1'+file+rank,
    score:{cp:j===0?650:negative?550:0}}));
  const build=S.activeEngineBuild;
  return {bestmove:lines[0].pv,pv:lines[0].pv,score:lines[0].score,lines,
    verificationBuild:{build,name:build==='nnue'?'Stockfish 18 synthetic':'Stockfish 19 synthetic'}};
}
function accepted(i,extra) {
  return !!S.bests[i] && i<S.total && reusable(extra,panelContextKey(i),
    S.bests[i].calibration?.build,S.positions[i].fen,reviewDepth());
}

// Called by the proposal only and inside the existing Web Lock.
async function annotatedChange(snapshot,library,prev,id) {
  if (!prev || prev.pgn!==snapshot.rec.pgn || S.pgn!==prev.pgn || currentGameId()!==id)
    throw Error('E375 changed record');
  const key='analysis:'+id;
  const current=(await browserAPI.storage.local.get(key))[key];
  const analysis=merged(current,snapshot.analysis,snapshot.delta,accepted);
  const local=S.bests;
  let rec;
  try {
    // Rebuild BOTH index projections from the union without replacing the
    // local tab's working state. No async operations while the view differs.
    S.bests=analysis.bests;
    computeDerived();
    const brilliants=brilliantMoves(S.positions,S.classif);
    rec={...prev,brilliants,buttonSummary:reviewButtonSummary(S),
      verification:catalog(brilliants.map(m=>m.ply-1),S.brilliantChecks)};
  } finally { S.bests=local; computeDerived(); }
  return {library:library.map(r=>r.id===id?rec:r),analysisWrites:{[key]:analysis}};
}

async function initial(id,build,score=650,known=[]) {
  prepare(id,build);
  S.bests[0].score.cp=score;
  S.bests[0].playedScore.cp=score;
  S.evals[0].cp=score;
  for(const i of known) S.bests[i].annotationSearch={key:panelContextKey(i),count:2,result:pair(i)};
  computeDerived();
  return saveToLibrary();
}
async function load(id,preferred,disable18=false) {
  const key='analysis:'+id;
  const saved=(await storage.get(key))[key];
  if(disable18) delete ENGINE_BUILDS.nnue;
  prepare(id,preferred);
  S.bests=[];S.evals=[];S.activeEngineBuild=null;S.engineFallbackBuild=null;
  const payload={pgn:S.pgn};
  /* archive handling */
  /* restore excerpt */
  if(!restored) return {state:'declined'};
  mounted=primary(saved);
  computeDerived();
  return {state:readOnly?'read-only':'ready',build:S.activeEngineBuild,
    available:Object.hasOwn(ENGINE_BUILDS,S.activeEngineBuild),
    pending:[...S.brilliantChecks],awards:brilliantMoves(S.positions,S.classif).map(m=>m.ply-1)};
}
async function annotate(index,inject=null,negative=false) {
  if(readOnly) return 'unavailable';
  if(!mounted || !S.brilliantChecks.includes(index)) throw Error('unexpected annotation');
  fault=inject;
  action={index,base:mounted};
  lastWrite=null;
  try {
    if(!rememberAnnotationSearch(index,panelContextKey(index),2,pair(index,negative)))
      throw Error('synthetic annotation was rejected');
    // The scheduler also saves dirty jobs whose final category did not change.
    if(!lastWrite) saveToLibrary();
    if(!lastWrite) throw Error('missing snapshot');
  } finally { action=null; }
  return lastWrite;
}
async function observe(id) {
  const key='analysis:'+id;
  const store=await storage.get(['library',key]);
  const analysis=store[key],rec=store.library.filter(row=>row.id===id);
  if(rec.length!==1 || rec[0].pgn!==analysis.pgn) throw Error('inconsistent library');
  return {
    primary:await digest(primary(analysis)), raw:await digest(canonical(analysis)),
    build:analysis.engineBuild,score:analysis.bests[0].score.cp,
    stored:analysis.bests.flatMap((r,i)=>r.annotationSearch?[i]:[]),
    awards:rec[0].brilliants.map(m=>m.ply-1),fav:rec[0].fav,
    status:rec[0].verification||null
  };
}
async function digest(text) {
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
  return [...new Uint8Array(bytes)].map(n=>n.toString(16).padStart(2,'0')).join('');
}
globalThis.audit={
  initial,load,annotate,observe,
  favorite:id=>updateLibrary(library=>library.map(r=>r.id===id?{...r,fav:true}:r)),
  retry:()=>retryReviewSaves(),
  blocked:()=>blocked,
  pending:()=>_pendingReviewSaves.size,
  failures:()=>[...failures]
};
