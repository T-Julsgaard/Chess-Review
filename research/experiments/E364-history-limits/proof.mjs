import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {hash} from '../E281-paired-accuracy/panel.mjs';
import {digest} from '../E282-rating-models/evidence.mjs';

// Predictions carry no legal-move counts. Bind the independent E361
// observation header separately from the outcomes rebuilt from predictions.
export function coverageHeader(first,last){
  assert.equal(first.done,6645);
  assert.equal(last.done,first.done);
  assert.equal(first.plies,426536); // includes forced moves
  assert.equal(last.plies,211776);  // focal nonforced only
  const checked=Array.from({length:first.done},(_,i)=>i).filter(i=>i<12||i%200===0).length;
  return {first:{games:first.done,decisions:422086,checked},
    last:{games:last.done,decisions:last.plies,checked:0}};
}

const cap=16*1024*1024;
const sha=x=>assert.match(x,/^[a-f0-9]{64}$/);

export function decodeScores(cache,compressed,decoded){
  assert(Buffer.isBuffer(cache)&&cache.length<=cap&&cache.length>18);
  assert.equal(cache.readUInt32BE(0),0x1f8b0800);
  assert.equal(hash(cache),compressed);
  const bytes=gunzipSync(cache,{maxOutputLength:cap});
  assert.equal(hash(bytes),decoded);
  const scores=JSON.parse(bytes);
  assert(Array.isArray(scores));
  assert.equal(digest(scores),decoded);
  return scores;
}

export function pairedRuns(a,b,receipt){
  for(const [stage,r] of [['main',a],['replay',b]]){
    assert.equal(r.stage,stage);
    assert.equal(r.workers,1);assert.equal(r.seed,297);assert.equal(r.bootstrap,20000);
    assert.equal(r.task,'train');
    assert.equal(r.role,'exposed D017 development, original five folds');
    assert.equal(r.receipt,receipt);
    assert.match(r.revision,/^[0-9a-f]{40}$/);
    assert.equal(r.command,'node --max-old-space-size=6144 research/experiments/E361-six-games/study.mjs '+stage+' '+r.revision);
    for(const k of ['scoreCache','result','direct','dataset','membership','firstMembership','lastMembership',
      'firstCollection','lastCollection'])sha(r[k]);
    sha(r.proof.scores);sha(r.proof.features);
    for(const k of ['node','platform','arch','cpu'])assert.equal(typeof r[k],'string');
  }
  assert.deepEqual({...a,stage:b.stage,command:b.command},b);
}

export function validate(rows,run){
  assert.equal(rows.length,2215);
  for(const r of rows){
    assert.deepEqual(Object.keys(r).sort(),['base','direct','fold','general','ratings','shipped']);
    assert(Number.isInteger(r.fold)&&r.fold>=0&&r.fold<5);
    assert.equal(typeof r.general,'boolean');
    assert(r.ratings.every(y=>Number.isInteger(y)&&y>0&&y<2500));
    for(const k of ['ratings','direct','base','shipped']){
      assert.equal(r[k].length,6);
      assert(r[k].every(Number.isFinite));
    }
  }
  assert.deepEqual(run.proof.folds.map(f=>f.fold),[4,0,1,2,3]);
  for(const f of run.proof.folds){
    const held=rows.filter(r=>r.fold===f.fold);
    assert.equal(held.length,443);assert.equal(f.held,443);assert.equal(f.train,10632);
    assert.equal(held.filter(r=>r.general).length,300);assert.equal(f.general,300);
    sha(f.training);sha(f.model);
    assert.equal(digest(held),f.predictions);
    if(f.fold===4)assert.equal(f.model,run.direct);
  }
  assert.equal(digest(rows),run.proof.scores);
}
