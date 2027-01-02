import test from 'node:test';
import assert from 'node:assert/strict';
import {score,apply,displays,compare,trace,report} from './ratings.mjs';

const reference=n=>({bandwidth:200,peers:Array.from({length:n},(_,i)=>({weight:1,rating:900,quality:i%2?70:90}))});
function g(x,y,extra={}){
  return {moves:score(x),direct:score(y),wdl:70,squares:85,n:15,y:950,start:900,...extra};
}
test('midpoint ties and different anchors share public math',()=>{
  const games=[g(900,900),g(850,850,{wdl:90})];
  assert.equal(apply(games,reference(40),'peers'),2);
  assert.equal(apply(games,reference(40),'rms'),2);
  assert(games[0].peers.percentile<.5);
  assert(games[1].peers.percentile>.5);
  assert.equal(games[0].rms.shown,950);
  assert.equal(games[0].rmsFixed.shown,900);
  assert.equal(trace([games],'peers').quality.loss,1);
});
test('thin support falls back only in current method',()=>{
  const games=[g(911,900),g(850,850)];
  for(const key of ['peers','rms'])apply(games,reference(10),key);
  assert.equal(games[0].peers.raw,911);
  assert.equal(games[1].rmsFixed,null);
  assert.equal(displays(games).peers.fallback,2);
  assert.equal(compare([games],'peers','rms',1).newMissing,1);
});
test('do not conflate hidden wins, losses and true ties',()=>{
  const a=trace([[g(912,1),g(910,1)],[g(910,1),g(913,1)],[g(910,1),g(910,1)]],'moves');
  assert.equal(a.raw.tie,1);assert.equal(a.shown.tie,3);
  assert.equal(a.lost,1);assert.equal(a.hidden,1);
});
test('repairs, losses to ties and reversals remain separate',()=>{
  const pairs=[[g(950,850),g(900,850)],[g(950,850),g(900,950)],[g(850,950),g(900,850)]];
  const r=compare(pairs,'moves','direct',2);
  assert.equal(r.gain,1);assert.equal(r.loss,2);assert.equal(r.toTie,1);assert.equal(r.toLoss,1);
  assert.equal(r.delta,-.5/3);assert.equal(r.ci,null);
});
test('player bootstrap repeats and suppresses degenerate limits',()=>{
  const pairs=Array.from({length:50},()=>[g(850,950),g(900,850)]);
  assert.equal(compare(pairs,'moves','direct',2).ci,null);
  for(let i=0;i<20;i++)pairs[i].reverse();
  const a=compare(pairs,'moves','direct',2);
  assert(a.ci[0]<a.ci[1]);
  assert.deepEqual(a,compare(pairs,'moves','direct',2));
});
test('account equality uses displayed buckets, distance uses exact rating',()=>{
  const r=displays([g(951,950,{y:945}),g(1250,625),g(650,1250)]);
  assert.equal(r.moves.high,1);assert.equal(r.moves.low,1);
  assert.equal(r.moves.same,1);assert.equal(r.moves.mae,605/3);
});
test('incomplete games stay paired even without an early warning',()=>{
  const games=[g(900,800),g(900,950,{unsupported:true}),g(900,910)];
  for(const key of ['peers','rms'])apply(games,reference(40),key);
  const a=report([{games,sample:'cal',band:'lower',pair:games.slice(0,2)}]).samples.cal.lower;
  assert.equal(a.all.n,1);assert.equal(a.neither.n,1);assert.equal(a.flat.moves,1);
  assert.equal(a.incomplete.n,1);assert.equal(a.supported.n,0);
  games[1].note={confirmed:true};
  const b=report([{games,sample:'cal',band:'lower',pair:games.slice(0,2)}]).samples.cal.lower;
  assert.equal(b.worse.n,1);assert.equal(b.worseConfirmed.n,1);assert.equal(b.clean.n,0);
});
