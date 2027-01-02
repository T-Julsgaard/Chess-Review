import test from 'node:test';
import assert from 'node:assert/strict';
import {keep,substantial,match} from './panel.mjs';
import {assess,timeline,history} from './measure.mjs';
const a={best:.6,played:.5,curveBest:.8,curvePlayed:.7,prediction:{both:false}};
const b={...a,best:0,played:0,curveBest:0,curvePlayed:0,bestMate:-3,immediate:true};
const game=events=>({old:0,switches:{peers:{combined:{chrono:1}}},events});

test('both scales at the fixed threshold and no conditioning of unaffected games',()=>{
  assert(substantial(a));
  for(const field of ['played','curvePlayed'])assert(!substantial({...a,[field]:a[field]+.001}));
  assert.equal(keep(game([a]),'peers'),1);
  assert.equal(keep(game([a,b]),'peers'),0);
  assert.equal(keep(game([b,a]),'peers'),0);
  assert.equal(keep(game([b]),'peers'),1);
  assert.equal(keep(game([{...b,bestMate:null}]),'peers'),0);
  assert.equal(keep(game([{...b,prediction:{both:true}}]),'peers'),0);
});
test('controls cannot reuse players or match the wrong primary source',()=>{
  const entry=(id,player,n,other={})=>({gameId:id,player,n,eligible:true,source:'peers',
    methods:['peers'],band:'lower',sample:'general',...other});
  const pool=[entry(0,0,20,{affected:true}),entry(1,1,18,{affected:true}),entry(2,2,20,{target:true}),
    entry(3,3,18,{source:'old'}),entry(4,4,19),entry(5,4,18),entry(6,5,21,{sample:'cal'}),
    entry(7,6,20,{methods:['peers','moves']}),entry(8,7,23)];
  assert.deepEqual(match(pool).filter(t=>t.control).map(t=>t.gameId),[4,8]);
});
const win={packed:['a1b1',null,2]},lose={packed:['a1d1',null,-2]},mate={packed:['a1c1',null,-1]};
const forced={sf18:[lose,mate],sf19:[lose,mate]};
const loss={sf18:[win,lose],sf19:[win,lose]};
test('a material event and a deep drop need not coincide',()=>{
  const x=assess({adverse:false},a,loss);
  const y=assess({adverse:true},b,forced);
  assert(x.viable&&x.transition&&x.severe&&x.drop&&!x.material);
  assert(y.closed&&!y.transition&&y.low&&!y.drop);
  const t=timeline([x,y]);
  assert.equal(t.other,1);assert.equal(t.gap,2);assert(t.previous);
  assert.equal(timeline([y]).gap,null);
});
test('first offer excludes itself and subsequent moves from the prefix',()=>{
  const events=[a,b,a],queries=[1,2,3],results=[loss,forced,loss];
  const c={n:3,gameId:1,game:queries.map((_,q)=>({q,immediate:q===1})),
    affected:true,restored:['peers'],proposed:[]};
  const offers={cases:[{gameId:1,q:0}],queries:[2]};
  const run=()=>history(c,events,queries,results,offers,[forced],new Map([[0,{longest:3}]]));
  const s=run();
  assert.equal(s.before.n,1);assert.equal(s.before.deep,1);assert.equal(s.whole.deep,2);assert(s.proven);
  offers.queries[0]=1;assert.throws(run);
});
test('engine disagreement stays unresolved even on a large single-engine loss',()=>{
  const x=assess({adverse:true},a,{sf19:[win,lose],sf18:[win]});
  assert(x.split&&!x.drop&&!x.transition);
});
