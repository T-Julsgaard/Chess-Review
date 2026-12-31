import assert from 'node:assert/strict';
import {Chess} from '../../../lib/chess.js';
import {engineExpectedPoints,movesOnlyRating,contextualRating,ratingGameQuality} from '../../../lib/public-scoring.js';
import {decode} from '../E282-rating-models/compact.mjs';

const square=i=>'abcdefgh'[i%16]+(8-(i>>4));
const uci=m=>square(m.from)+square(m.to)+(m.promotion||'');
export const display=v=>v==null?null:50*Math.round(Math.max(0,Math.min(5000,v))/50);

// Only the two resulting boards determine whether expected points become .5.
// Keep the original root move, order, top flag, forced flag and legal counts.
export function step(board,played,pair,ply) {
  const legal=board._moves(),best=pair[0],actual=pair.at(-1),top=best.bestmove===played;
  const bm=legal.find(m=>uci(m)===best.bestmove),pm=top?bm:legal.find(m=>uci(m)===played);
  assert(bm && pm && pair.length===(top?1:2) && actual.bestmove===played,'Invalid legal alignment');
  const before=board.turn();
  const bestEP=engineExpectedPoints(best.score),playedEP=engineExpectedPoints(actual.score);
  board._makeMove(bm);
  const bestDraw=board.isInsufficientMaterial();
  if (!top) {
    board._undoMove();
    board._makeMove(pm);
  }
  const playedDraw=board.isInsufficientMaterial();
  if (bestDraw || playedDraw) {
    // Cross-check every affected root through public coordinate move replay.
    board._undoMove();
    const fen=board.fen();
    for (const [move,draw] of [[best.bestmove,bestDraw],[played,playedDraw]]) {
      const verifier=new Chess(fen);
      verifier.move(move);
      assert(verifier.isInsufficientMaterial()===draw);
    }
    board._makeMove(pm);
  }
  const eligible=legal.length>1;
  const decision=(b,p)=>({ply,top,eligible,legalChoices:legal.length,bestExpected:b,
    loss:!eligible || top?0:Math.max(0,b-p)});
  return {color:before,baseline:decision(bestEP,playedEP),
    candidate:decision(bestDraw ? .5 : bestEP,playedDraw ? .5 : playedEP),
    bestDraw,playedDraw,bestEP,playedEP};
}

function estimates(moves,recorded,calibration) {
  const direct=movesOnlyRating(moves,calibration.movesOnly.sf19.model);
  const quality=ratingGameQuality(moves);
  const c=contextualRating(recorded,quality,moves.length,calibration.context.sf19.model);
  const peers=c?.adjusted?c.rating:direct;
  for (const n of [direct,peers]) assert(n===null || Number.isFinite(n));
  return {direct,peers,supported:!!c?.adjusted};
}

const method=()=>({available:0,unavailable:0,rawChanged:0,shownChanged:0,up:0,down:0,maxRaw:0,maxShown:0});
function panel() {
  return {sides:0,plies:0,nonforced:0,forcedDraw:0,bestOnly:0,playedOnly:0,bothTop:0,bothDistinct:0,
    eligibleTerminal:0,bothDistinctPenalties:0,evidenceChanges:0,lossChanges:0,lossRemoved:0,lossAdded:0,
    maxLossDelta:0,sidesWithTerminal:0,sidesWithLossChange:0,sidesWithEvidenceChange:0,
    peersFallback:0,baselineMatchesRecorded:0,candidateMatchesRecorded:0,direct:method(),peers:method()};
}
function changes(stats,a,b) {
  assert((a===null)===(b===null));
  if(a===null) { stats.unavailable++;return false; }
  stats.available++;
  stats.rawChanged+=Number(a!==b);
  stats.maxRaw=Math.max(stats.maxRaw,Math.abs(a-b));
  const delta=display(b)-display(a);
  stats.maxShown=Math.max(stats.maxShown,Math.abs(delta));
  stats.shownChanged+=Number(delta!==0);
  stats.up+=Number(delta>0);
  stats.down+=Number(delta<0);
  return !!delta;
}
function count(stats,items,recorded,base,adjusted) {
  const eligible=items.filter(x=>x.baseline.eligible);
  const affected=eligible.filter(x=>x.bestDraw || x.playedDraw);
  stats.sides++;
  stats.plies+=items.length;
  stats.nonforced+=eligible.length;
  stats.forcedDraw+=items.filter(x=>!x.baseline.eligible && (x.bestDraw || x.playedDraw)).length;
  stats.eligibleTerminal+=affected.length;
  stats.sidesWithTerminal+=Number(affected.length>0);
  let lossChanged=false,evidenceChanged=false;
  for(const x of affected) {
    const {bestDraw,playedDraw,baseline:a,candidate:b}=x;
    if (!bestDraw) stats.playedOnly++;
    else if (!playedDraw) stats.bestOnly++;
    else if (a.top) stats.bothTop++;
    else {
      stats.bothDistinct++;
      stats.bothDistinctPenalties+=Number(a.loss>0);
      assert(b.loss===0);
    }
    if (a.loss!==b.loss || a.bestExpected!==b.bestExpected) {
      evidenceChanged=true;
      stats.evidenceChanges++;
    }
    if (a.loss!==b.loss) {
      lossChanged=true;
      stats.lossChanges++;
      stats.maxLossDelta=Math.max(stats.maxLossDelta,Math.abs(b.loss-a.loss));
      stats.lossRemoved+=Number(b.loss===0);
      stats.lossAdded+=Number(a.loss===0);
    }
  }
  stats.sidesWithLossChange+=Number(lossChanged);
  stats.sidesWithEvidenceChange+=Number(evidenceChanged);
  stats.peersFallback+=Number(!base.supported);
  assert.equal(base.supported,adjusted.supported);
  stats.baselineMatchesRecorded+=Number(display(base.peers)===display(recorded));
  stats.candidateMatchesRecorded+=Number(display(adjusted.peers)===display(recorded));
  const a=changes(stats.direct,base.direct,adjusted.direct);
  const b=changes(stats.peers,base.peers,adjusted.peers);
  assert(!(a || b) || evidenceChanged);
  return {terminal:!!affected.length,loss:lossChanged,shown:a||b};
}

export function wilson(k,n) {
  assert(Number.isInteger(k) && k>=0 && k<=n && n>0);
  const z=1.959963984540054,p=k/n,d=1+z*z/n;
  const h=z*Math.sqrt((p*(1-p)+z*z/(4*n))/n);
  return {events:k,clusters:n,rate:p,lower:k?Math.max(0,(p+z*z/(2*n)-h)/d):0,
    upper:k===n?1:Math.min(1,(p+z*z/(2*n)+h)/d)};
}
export function summarize(games,entries,calibration) {
  const all=panel(),focal=panel();
  assert(games.length%3===0 && games.length===entries.length);
  const events={terminal:0,loss:0,shown:0,focalShown:0};
  for(let i=0;i<games.length;i+=3) {
    const cluster={terminal:false,loss:false,shown:false,focalShown:false};
    for(let j=i;j<i+3;j++) {
      const g=games[j],board=new Chess(),packed=entries[j][1];
      assert(g.focal===games[i].focal && packed.length===g.moves.length);
      const sides={w:[],b:[]};
      for(let k=0;k<packed.length;k++) {
        const x=step(board,g.moves[k],packed[k].map(decode),k+1);
        sides[x.color].push(x);
      }
      for(const player of g.players) {
        const xs=sides[player.color],choices=xs.filter(x=>x.baseline.eligible);
        assert(choices.length===g.decisionCounts[player.color]);
        const before=estimates(choices.map(x=>x.baseline),player.rating,calibration);
        const after=estimates(choices.map(x=>x.candidate),player.rating,calibration);
        const state=count(all,xs,player.rating,before,after);
        for(const k of ['terminal','loss','shown']) cluster[k] ||= state[k];
        if (player.id===g.focal) {
          count(focal,xs,player.rating,before,after);
          cluster.focalShown ||= state.shown;
        }
      }
    }
    for(const k of Object.keys(events)) events[k]+=Number(cluster[k]);
  }
  return {all,focal,triplets:Object.fromEntries(Object.entries(events).map(([k,n])=>[k,wilson(n,games.length/3)]))};
}
