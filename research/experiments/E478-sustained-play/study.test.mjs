import test from 'node:test';
import assert from 'node:assert/strict';
import {split,ranks,select,controls,funnel} from './halves.mjs';

const half=(n=10,q=90,b=.5)=>Array.from({length:n},()=>[b,q]);
const g=(type='split',p=.95)=>({type,half:split(half(20)),flags:{moves:{},peers:{}},
  ranks:{moves:{whole:p,first:.99,second:.89,minimum:.9},peers:null},
  signal:{moves:{p:.92},peers:{p:.80}}});
test('odd decision goes to the second half, with scores from all qualifying decisions',()=>{
  const h=split([...half(10,94),...half(11,63)]);
  assert.equal(h.stage,3);
  assert.equal(h.scores.first,94);assert.equal(h.scores.second,63);
  assert.equal(h.scores.minimum,63);assert.equal(h.scores.whole,h.full.rms);
  assert(h.scores.whole>63&&h.scores.whole<94);
});
test('length, five contested decisions per half and boundary conditions are separate',()=>{
  assert.equal(split(half(19)).stage,0);
  assert.equal(split([...half(6,100,.95),...half(14)]).stage,1);
  assert.equal(split([...half(14),...half(6,94,.05)]).stage,2);
  assert.equal(split([...half(5,90,.10),...half(5,80,0),...half()]).stage,3);
});
test('uniform context agrees with Moves only on ties, preserving chronological order',()=>{
  const a=split(half(20)),b=split(half(20,80));
  const refs=Array.from({length:40},(_,i)=>({rating:950,scores:i%2?a.scores:b.scores}));
  const query={half:a,y:950};
  assert.equal(ranks(refs,[query]).parity,4);
  for(const k of Object.keys(a.scores)){
    assert.equal(query.ranks.moves[k],30.5/41);
    assert(Math.abs(query.ranks.peers[k]-query.ranks.moves[k])<1e-12);
  }
  assert.equal(ranks(refs.map((v,i)=>({...v,rating:i?4000:950})),[query]).supported,0);
  assert.equal(query.ranks.peers,null);
});
test('old lows, lost mates, unsupported games and joint errors never become additions',()=>{
  for(const type of ['low','high','mate','unsupported','single','repeat']){
    const x=select(g(type),'moves','combined');
    assert(Object.values(x).every(v=>v===0));
  }
  const f=g('free');
  assert.equal(select(f,'moves','combined').minimum,1);
  assert.equal(select(f,'moves','combined').strict,0);
  assert.equal(select(f,'moves','extra').minimum,0);
  assert.equal(select(f,'peers','combined').minimum,0);
});
test('equal volume splits ties and excludes games lacking common support',()=>{
  const a=g(),b=g(),c=g('split',.81),d=g('free',1);
  b.ranks.moves.minimum=c.ranks.moves.minimum=.7;
  d.ranks=null;d.half=split(half(16));
  const list=[a,b,c,d];
  controls(list,'moves','combined');
  assert.deepEqual(list.map(t=>t.flags.moves.combined.minimumControl),[.5,.5,0,0]);
  assert.deepEqual(list.map(t=>t.flags.moves.combined.strictControl),[0,0,0,0]);
  assert.deepEqual(funnel(list,'moves','combined').baseline,{n:4,long:3,first:3,second:3,ranked:3});
});
test('strict signal needs both halves at the threshold and does not infer a vote from the minimum',()=>{
  const x=g();
  x.ranks.moves={first:.9,second:.9,whole:.88,minimum:.88};
  const v=select(x,'moves','extra');
  assert.equal(v.strict,1);assert.equal(v.minimum,0);assert.equal(v.whole,0);
});
