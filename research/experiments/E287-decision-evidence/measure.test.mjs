import test from 'node:test';
import assert from 'node:assert/strict';
import {classify,measure,compare,paired,evaluate} from './measure.mjs';
const m=(bestmove,cp,wdl=[200,600,200])=>({bestmove,score:{cp,wdl}});
const a=m('a2a3',0),top=[a],tie=[a,m('h2h3',0)],near=[a,m('h2h3',-1,[180,600,220])];
const larger=[a,m('h2h3',-1,[179,600,221])],outcome={slopePerPawn:.2};
const group=pair=>classify(pair,outcome).group;
function decisions(pairs){
  return measure(pairs.map((p,i)=>({ply:i+1,eligible:true,legalChoices:20,top:p.length===1,
    loss:classify(p,outcome).wdl})),pairs,outcome);
}
test('first, tied, small, changed mate and saturated CP are disjoint',()=>{
  assert.equal(group(top),'first');assert.equal(group(tie),'tie');assert.equal(group(near),'small');
  assert.equal(group(larger),'other');
  const mate=n=>({bestmove:String(n),score:{mate:n}});
  assert.equal(group([mate(1),mate(2)]),'uncertain');
  assert.equal(group([mate(1),m('h2h3',600)]),'uncertain');
  assert.equal(group([m('a2a3',1500),m('h2h3',1399)]),'uncertain');
  assert.equal(group([m('a2a3',1500),m('h2h3',1400)]),'small');
  assert.equal(group([m('a2a3',0),m('h2h3',-50)]),'other');
  assert.throws(()=>group([m('a2a3',0,[1,2,3])]));
});
test('worst positive disagreement keeps earliest tie and excludes forced decisions',()=>{
  assert.equal(decisions([top,tie]).worst,null);
  assert.equal(decisions([top,larger,larger]).worst.ply,2);
  assert.throws(()=>measure([{ply:1,eligible:true,legalChoices:1}], [top],outcome));
  assert.throws(()=>compare(decisions([top]),decisions([top,tie])));
});
test('different moves can disagree even if shares match',()=>{
  const x=compare(decisions([tie,top,larger,top]),decisions([top,tie,top,larger]));
  assert.equal(x.first.mismatch,100);assert.equal(x.included.mismatch,50);
  assert.equal(x.first.gap,0);assert.equal(x.included.gap,0);
  assert.equal(x.improvement,50);
});
test('paired intervals keep opposite colors together and reject missing sides',()=>{
  assert.deepEqual(paired([1,-1,2,-2].map((improvement,i)=>({id:i>>1,improvement}))),
    {gain:0,lower:0,upper:0});
  assert.throws(()=>paired([{id:1,improvement:0}]));
});
test('universal inclusion cannot win the stability test',()=>{
  const make=pair=>({...decisions(Array(10).fill(pair)),shipped:1000,e284:1000,masked:1000});
  const sf19=make(top),sf18=make(tie);
  const x=evaluate(Array.from({length:320},(_,i)=>({id:i>>1,stratum:'ordinary',rating:1000,n:10,
    sf19,sf18,...compare(sf19,sf18)})));
  assert(x.failures.includes('indiscriminate'));
  assert(x.unresolved.includes('elite'));
});
