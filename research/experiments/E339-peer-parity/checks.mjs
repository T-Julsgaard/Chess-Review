// Pure checks on admitted in-memory inputs. No files or clocks here.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {contextPeers,contextualRating} from '../../../lib/public-scoring.js';
import {calibratedReview} from '../../../lib/calibrated-review.js';
import {qualities,score} from '../E330-peer-quality/quality.mjs';
import {soften} from '../E313-narrow-peers/model.mjs';
import {display} from '../E285-engine-performance/performance.mjs';
import {review} from '../E337-peer-runtime/synthetic.mjs';
import {rmsQuality,createPeerLab} from '../E337-peer-runtime/runtime.mjs';
import {BYTES,COUNT} from '../E337-peer-runtime/reference.mjs';

export const allRatings=Array.from({length:5000},(_,i)=>i+1);
const boundary=[1,200,400,599,799,800,999,1000,1225,1700,1999,2000,2199,2200,2499,2500,3200,5000];

export function verifyColumns(payload,reference) {
  assert.equal(reference.length,COUNT);
  assert.equal(payload.length,BYTES);
  const compiled=new DataView(payload.buffer,payload.byteOffset,payload.byteLength);
  const exact=new DataView(new ArrayBuffer(8));
  for (const [i,row] of reference.entries()) {
    assert.equal(compiled.getUint16(24+2*i,true),row.rating);
    exact.setFloat64(0,row.rms,true);
    assert.equal(compiled.getBigUint64(24+2*COUNT+8*i,true),exact.getBigUint64(0,true));
  }
}
function neighbors(value) {
  const view=new DataView(new ArrayBuffer(8));
  view.setFloat64(0,value);
  const bits=view.getBigUint64(0);
  return [-1n,0n,1n].map(n=>{
    view.setBigUint64(0,bits+n);
    return view.getFloat64(0);
  }).filter(x=>Number.isFinite(x) && x>=0 && x<=100);
}
const decision=(quality,bestExpected,loss)=>({quality,bestExpected,played:bestExpected-loss,loss,eligible:true});
const mixed=Array.from({length:32},(_,i)=>{
  const opportunity=[1,.98,.51,.025,0,.05,.22,.0005][i%8];
  return decision(100-((i*73)%250)/4,opportunity,Math.min(opportunity,(i%7)/40));
});
const junePool=reference=>({bandwidth:200,peers:reference.map(p=>({rating:p.rating,quality:p.rms,weight:1}))});
function checkRaw(projected,rating,quality,expected) {
  const softened=soften(rating,expected.rating);
  assert.deepEqual(projected,{rating,quality,raw:expected.rating,effectiveSides:expected.effectiveSides,
    percentile:expected.percentile,softened,estimate:display(softened)});
}

export function compareFits({models,reference,calibration},model,{ratings=allRatings,step=()=>{}}={}) {
  const june=junePool(reference);
  const counts={supportBits:0,ratings:0,available:0,unsupported:0,ties:0,edges:0,edgeSupported:0,
    fullParity:0,controls:0,abstentions:0};
  const proof=createHash('sha256');
  const record=fields=>proof.update(JSON.stringify(fields)+'\n');
  function rank(rating,quality,earlier) {
    const expected=contextualRating(rating,quality,10,june);
    const projected=model.rank(rating,quality);
    assert.equal(!!projected,earlier && expected.adjusted);
    if(projected) checkRaw(projected,rating,quality,expected);
    record([rating,quality,projected]);
    return projected;
  }
  function check(moves,rating,parity) {
    const original=score(moves,rating,models,calibration,reference,parity);
    const quality=rmsQuality(moves);
    assert.equal(quality,qualities(moves)?.rms??null);
    const supported=contextPeers(rating,calibration.context.sf19.model).supported;
    const earlier=contextPeers(rating,models.five).supported;
    assert.equal(model.prior(rating),earlier);
    const projected=moves.length>=10 && quality!==null ? rank(rating,quality,earlier) : null;
    assert.equal(!!original,supported && !!projected);
    if (original) assert.equal(original.rms,projected.estimate);
    if (parity && quality!==null && moves.length>=10) counts.fullParity++;
    record([rating,earlier,supported,original?.rms??null]);
    return !!original;
  }
  for(const [i,rating] of ratings.entries()) {
    const accepted=check(mixed,rating,rating===1 || rating%250===0);
    counts.supportBits++;
    counts.ratings++;
    if (accepted) counts.available++;
    else counts.unsupported++;
    step(i+1);
  }
  assert.ok(counts.available>0);
  const fixed=[Array(10).fill(decision(100,.5,0)),Array(10).fill(decision(0,.99,.99)),
    Array(10).fill(decision(100,0,0)),mixed.slice(0,9)];
  for(const rating of boundary) {
    const earlier=contextPeers(rating,models.five).supported;
    const current=contextPeers(rating,calibration.context.sf19.model).supported;
    const ties=[0,Math.floor(COUNT/2),COUNT-1].map(i=>reference[i].rms);
    for(const quality of [0,50,100,...ties.flatMap(neighbors)]) {
      const result=rank(rating,quality,earlier);
      counts.edges++;
      if (current && result) {
        counts.edgeSupported++;
        if(ties.includes(quality)) counts.ties++;
      }
    }
    for (const moves of fixed) {
      if(!check(moves,rating,true)) counts.abstentions++;
      counts.controls++;
    }
  }
  assert.ok(counts.ties && counts.abstentions>=2*boundary.length);
  return {counts,sha256:proof.digest('hex')};
}

// Reuse the authored E337 line and fabricated scores. Only calibration and the
// peer references change. No game input, PGN parsing or Stockfish is needed.
export function completed(calibration) {
  return [[1200,1500],[1350,1600]].map(([white,black],i)=>{
    const f=review({white,black,style:i?'tail':'mixed',shipped:calibration.context.sf19.model});
    f.calibration.quality=calibration.quality;
    const {state}=f;
    for(const root of state.bests.slice(0,-1)) {
      root.calibration.version=calibration.version;
      root.calibration.contextVersion=calibration.context.sf19.candidateVersion;
      root.ratingEvidence.candidateVersion=calibration.movesOnly.sf19.candidateVersion;
    }
    state.calibrated=calibratedReview(state.positions,state.bests,calibration,state.players,'context');
    return f;
  });
}
export async function verifyViews(fits,payload,sha256,fixtures) {
  const {models,reference,calibration}=fits;
  const june=junePool(reference);
  const lab=createPeerLab({load:()=>new Response(payload),sha256});
  const proof=[];
  for(const {state,oracle} of fixtures) {
    lab.view(state,calibration);
    await lab.settled();
    const result=lab.view(state,calibration);
    assert.equal(result.status,'ready');
    for(const color of ['w','b']) {
      const moves=oracle(color),rating=state.players[color].rating,quality=qualities(moves).rms;
      const expected=score(moves,rating,models,calibration,reference,true);
      assert.ok(expected && result[color]);
      checkRaw(result[color],rating,quality,contextualRating(rating,quality,moves.length,june));
      assert.equal(result[color].estimate,expected.rms);
      proof.push(result[color]);
    }
  }
  return {sides:proof.length,sha256:createHash('sha256').update(JSON.stringify(proof)).digest('hex')};
}
