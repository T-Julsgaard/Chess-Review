import test from 'node:test';
import assert from 'node:assert/strict';
import {solve,exact,game,matrix,certificate} from './bound.mjs';
import {learn} from '../E376-grid-coverage/grid.mjs';

const near=(x,y)=>assert(Math.abs(x-y)<1e-5);

test('interior mixture recovers a known strictly positive middle cost floor',()=>{
  const problem={columns:[[[0,8],[6,0]]],denominators:[2,4]};
  const r=solve(problem);
  assert(r.bounds.ruledOut&&!r.bounds.mixtureFeasible&&!r.deterministic);
  near(r.bounds.lower.value,1.2);near(r.bounds.upper.value,1.2);
  near(r.bounds.middleFloor.value,1.2);
  near(game([[0,2],[3,0]]).p[0],.4);
});

test('coverage and middle cost have different units, recover a conditional lower bound',()=>{
  const problem={columns:[[[0,0,100],[20,20,-100]]],denominators:[1,1,1]};
  const r=solve(problem);
  assert(r.bounds.ruledOut);
  near(r.bounds.middleFloor.value,10);
  near(r.bounds.lower.value,100/11);
  near(r.bounds.upper.value,100/11);
});

test('a randomized witness need not supply a deterministic one',()=>{
  const r=solve({columns:[[[10,-12],[-12,10]]],denominators:[1,1]});
  assert(r.bounds.mixtureFeasible&&!r.bounds.ruledOut);
  assert.equal(r.deterministic,null);
  near(r.bounds.upper.value,-1);
});

test('exact ties and rounded weights cannot misstate feasibility',()=>{
  const problem={columns:[[[1,-1],[-1,1]]],denominators:[3,3]};
  const even=[{policy:[0],count:1},{policy:[1],count:1}];
  const a=exact(problem,[1,1],even);
  assert(a.mixtureFeasible&&!a.ruledOut);
  assert.equal(a.lower.numerator,'0');
  const b=exact(problem,[50000001,49999999],[...even,{policy:[1],count:1}]);
  assert(!b.mixtureFeasible&&!b.ruledOut);
  assert.throws(()=>exact(problem,[-1,1],even));
  assert.throws(()=>exact(problem,[1,1],[{count:1,policy:[2]}]));
});

test('multi-cell solution is bounded by full enumeration and exact witness uses one action per cell',()=>{
  const cells=[[[1,4],[3,-5],[-5,3]],[[3,-1],[-3,5],[-4,-3]]];
  const best=Math.min(...cells[0].flatMap(a=>cells[1].map(b=>Math.max(a[0]+b[0],a[1]+b[1]))));
  const r=solve({columns:cells,denominators:[1,1]});
  assert(r.bounds.lower.value<=best);
  assert(r.deterministic&&r.deterministic.differences.every(v=>v<=0));
});

test('matrix keeps supplements in coverage only and matches each scoring reference',()=>{
  const ordinary=Array.from({length:600},(_,i)=>({B:900+i,H:900+i+(i%5)*7,
    y:[600,810,1250,1599,1900,2030][i%6],sample:'general'}));
  const training=[...ordinary,{...ordinary[0],sample:'below'}];
  const {model}=learn(training),a=matrix(ordinary,model),b=matrix(training,model);
  assert.deepEqual(b.natural,a.natural);
  assert.equal(b.counts[0],101);
  assert.equal(b.columns.length,50);
  for(const [j,c] of b.columns.entries()){
    assert.equal(c.length,136);
    for(const [i,t] of c.entries()){
      for(const k of [0,1,8,9])assert.equal(t[k],a.columns[j][i][k]);
    }
    assert(c[b.control[j]].slice(0,2).every(t=>t===0));
    assert(c[b.candidate[j]].slice(8).every(t=>t===0));
  }
  const r=solve(b,[b.control,b.candidate]);
  assert(r.bounds.lower.value<=r.bounds.upper.value+1e-9);
});

test('both questions replay the original costs on a fully synthetic training frame',()=>{
  let seed=10445;
  const unit=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const rows=Array.from({length:10445},(_,i)=>{
    const y=i<10000?500+Math.floor(1900*unit()):i<10076?690:910;
    return {y,sample:i<10000?'general':i<10076?'below':'lower',
      B:700+y/2+650*(unit()-.5),H:y+1100*(unit()-.5)};
  });
  const result=certificate(rows,learn(rows).model);
  for(const key of ['primary','retention']){
    const r=result[key];
    assert(r.bounds.lower.value<=r.bounds.upper.value+1e-8);
    assert(r.weights.length===(key==='primary'?8:10));
    assert.deepEqual(JSON.parse(JSON.stringify(r)),r);
  }
});
