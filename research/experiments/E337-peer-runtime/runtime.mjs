// An isolated display projection. No engine, save, profile or review mutation.
import {Chess} from '../../../lib/chess.js';
import {variantByName} from '../../../lib/variant.js';
import {scoringEvidenceComplete} from '../../../lib/calibrated-review.js';
import {contextPeers, publicMoveQuality, engineExpectedPoints, MIN_RATING_DECISIONS} from '../../../lib/public-scoring.js';
import {readReference} from './reference.mjs';

export const VIEW = 'peer-rms';
const START = new Chess().fen();
const move = /^[a-h][1-8][a-h][1-8][qrbn]?$/;
const valid = n=>Number.isFinite(n) && n>=0 && n<=100;
function account(value) {
  if (typeof value==='string' && /^\d+$/.test(value.trim())) value=Number(value);
  return Number.isInteger(value) && value>=1 && value<=5000 ? value : null;
}

// Same operation order as E330, except unused metrics are not accumulated.
export function rmsQuality(decisions) {
  let total=0,squares=0;
  for (const {eligible,quality,bestExpected} of decisions) {
    if (!eligible || !valid(quality) || !Number.isFinite(bestExpected) || bestExpected<0 || bestExpected>1)
      throw Error('Invalid decision');
    const x=Math.min(bestExpected/.05,1), weight=x*x*(3-2*x), deficit=100-quality;
    total+=weight;
    squares+=weight*(deficit*deficit);
  }
  return total ? Math.max(0,100-Math.sqrt(squares/total)) : null;
}

function sameScore(a,b) {
  if (!a || !b || a.cp!==b.cp || a.mate!==b.mate) return false;
  if (a.mate!=null) {
    if (!Number.isInteger(a.mate) || a.mate===0 || a.cp!=null) return false;
    if (a.wdl==null && b.wdl==null) return true;
  } else if (!Number.isInteger(a.cp)) return false;
  return Array.isArray(a.wdl) && Array.isArray(b.wdl) && a.wdl.length===3 && b.wdl.length===3 &&
    a.wdl.every((n,i)=>n===b.wdl[i] && Number.isInteger(n) && n>=0) &&
    a.wdl.reduce((s,n)=>s+n,0)===1000;
}

// The input contract is a completed application review. The board and legal
// counts were validated upstream. Cross-check both score streams by ply,
// including forced turns, before constructing the nonforced decisions.
function checked(state,calibration) {
  const {positions,bests,calibrated,total,headers,meta} = state;
  if (state.blank || state.analyzing || state.analysisError || !calibrated ||
      positions?.[0]?.fen!==START || total!==positions.length-1 || total<1 ||
      bests?.length!==positions.length || !bests[total] ||
      (state.activeEngineBuild && state.activeEngineBuild!=='sf19lite') ||
      headers?.FEN || String(headers?.SetUp)==='1' ||
      [headers?.Variant,meta?.rules].some(label=>label && variantByName(label).key!=='standard') ||
      !calibration?.context?.sf19?.candidateVersion || !calibration?.movesOnly?.sf19?.candidateVersion ||
      !scoringEvidenceComplete(bests,total,calibration)) return null;
  const counts={w:0,b:0}, eligible={w:[],b:[]};
  for (let ply=1; ply<=total; ply++) {
    const position=positions[ply], root=bests[ply-1], tag=root.calibration, evidence=root.ratingEvidence;
    const color=ply%2?'w':'b', side=calibrated[color], j=counts[color]++;
    const q=side?.moves?.[j], r=side?.ratingMoves?.[j];
    const played=position.from+position.to+(position.promotion||'');
    const top=played===root.bestmove, forced=r?.legalChoices===1;
    if (position.color!==color || !move.test(played) || !move.test(root.bestmove) ||
        tag.build!=='sf19lite' || tag.contextVersion!==calibration.context.sf19.candidateVersion ||
        evidence?.candidateVersion!==calibration.movesOnly.sf19.candidateVersion ||
        evidence.bestmove!==root.bestmove || !sameScore(root.score,evidence.best) ||
        !sameScore(root.playedScore,evidence.played) || (top && !sameScore(root.score,root.playedScore)) ||
        q?.ply!==ply || r?.ply!==ply || q.engine!=='sf19lite' || r.engine!=='sf19' ||
        !Number.isInteger(r.legalChoices) || r.legalChoices<1 || (forced&&!top) ||
        q.eligible!==!forced || r.eligible!==!forced || r.top!==top) return null;
    const bestExpected=engineExpectedPoints(evidence.best), actual=engineExpectedPoints(evidence.played);
    const quality=publicMoveQuality(root.score,root.playedScore,calibration.quality,{top,forced}).quality;
    if (q.quality!==quality || r.bestExpected!==bestExpected ||
        r.loss!==(top || forced ? 0 : Math.max(0,bestExpected-actual))) return null;
    if (!forced) eligible[color].push({eligible:true,quality,bestExpected});
  }
  const inputs={w:null,b:null};
  for (const color of ['w','b']) {
    const side=calibrated[color], rows=eligible[color];
    if (!side?.complete || side.moves.length!==counts[color] || side.ratingMoves.length!==counts[color] ||
        side.decisions!==rows.length) return null;
    const rating=account(state.players?.[color]?.rating);
    if (!rating || rows.length<MIN_RATING_DECISIONS) continue;
    const quality=rmsQuality(rows);
    if (quality===null || !contextPeers(rating,calibration.context.sf19.model)?.supported) continue;
    inputs[color]={rating,quality};
  }
  return inputs.w || inputs.b ? inputs : null;
}

export function prepareReview(state,calibration) {
  try { return checked(state,calibration); }
  catch { return null; }
}

// The loader is injected by the lab. Only an explicit developer view can
// request bytes. A late response never captures a game, result or DOM node.
export function createPeerLab({load,sha256,refresh=()=>{}}) {
  let status='idle', reference, pending, active;
  const previous={w:null,b:null};
  function begin() {
    status='loading';
    const request=active=new AbortController();
    const {signal}=request;
    function finish(value) {
      if (active!==request) return;
      active=pending=null;
      reference=value;
      status=value?'ready':'error';
      refresh();
    }
    pending=Promise.resolve().then(()=>load({signal})).then(response=>readReference(response,sha256,signal))
      .then(finish,()=>finish(null));
  }
  function cancel() {
    if (!active) return;
    const request=active;
    active=pending=null;
    status='error';
    request.abort();
    refresh();
  }
  function project(color,input) {
    if (!input) return null;
    const last=previous[color];
    if (last && last.rating===input.rating && last.quality===input.quality) return last.result;
    const result=reference.rank(input.rating,input.quality);
    previous[color]={...input,result};
    return result;
  }
  function view(state,calibration) {
    if (state?.settings?.devRatingView!==VIEW) return {status:'inactive'};
    const inputs=prepareReview(state,calibration);
    if (!inputs) return {status:'unavailable'};
    if (status==='idle') begin();
    if (status!=='ready') return {status,retry:status==='error'};
    const w=project('w',inputs.w), b=project('b',inputs.b);
    return w || b ? {status:'ready',w,b} : {status:'unavailable'};
  }
  function retry(state,calibration) {
    if (status==='error') status='idle';
    return view(state,calibration);
  }
  return {view,retry,cancel,settled:()=>pending??Promise.resolve()};
}
