import assert from 'node:assert/strict';
import test from 'node:test';
import {direction,input,rank,predict,sameVolume,summarize,change} from './history.mjs';

const game=(adverse,n)=>({n,adverse,rate:adverse/n});
test('pool decisions and distinguish consistent movement from one large change',()=>{
  assert.deepEqual(direction([game(2,20),game(1,10),game(1,20)]),{primary:1,strong:1,tie:false});
  assert.deepEqual(direction([game(0,10),game(4,30),game(1,20)]),{primary:1,strong:0,tie:false});
  assert.deepEqual(direction([game(0,20),game(1,40),game(3,40)]),{primary:-1,strong:-1,tie:false});
  assert.deepEqual(direction([game(1,10),game(1,10),game(2,20)]),{primary:0,strong:0,tie:true});
});
const target=input(1300,1100,20,80);
const refs=Array.from({length:41},(_,i)=>({...target,rms:i===0?100:i%2===0?60:80,fold:i===0?0:1}));
test('exclude the entire held fold and use half credit on ties',()=>{
  const q=rank(target,refs,0);
  assert.deepEqual(q.joint,{n:40,p:30.5/41});
  assert.deepEqual(q.global,q.length);
  assert.deepEqual(q.prior,q.joint);
  assert.deepEqual(rank(target,[...refs,...refs.filter(r=>!r.fold)],0),q);
  assert.equal(rank(target,refs,1).joint.p,null);
  assert.equal(rank(input(1200,1200,20,90),refs,0).joint.p,40.5/41);
});
test('uninformative context and no common length leave abstentions visible',()=>{
  const q=rank(target,refs.map((r,i)=>i<8?r:{...r,prior:5000}),0);
  assert(q.global.p!==null);assert.equal(q.joint.p,null);assert.equal(q.prior.p,null);
  assert.equal(rank(target,[],0).joint.p,null);
  assert.throws(()=>input(900,800,7,90));
});
test('candidate has no access to the third direct estimate, user rating or audit',()=>{
  const p={pool:0,games:[{direct:{raw:1000}},{direct:{raw:1400}},{n:20,squares:80}]};
  const baseline=predict(p,refs);
  for(const g of p.games){g.y=2200;g.tactics=game(10,20);}
  p.games[2].direct={raw:100};
  assert.deepEqual(predict(p,refs),baseline);
});
test('equal volume preserves cutoff ties, excludes abstentions and uses no labels',()=>{
  const rows=[.1,.2,.3,.3].map((global,i)=>({global,joint:[.01,.5,.5,.99][i]}));
  assert.deepEqual(sameVolume([...rows,{global:.4,joint:null}]).map(r=>r.matched),[-1,0,0,0]);
  assert.deepEqual(sameVolume(rows.slice(0,3)).map(r=>r.matched),[-1,0,0]);
});
test('pair gains and losses and reject an apparently helpful coverage cut',()=>{
  const rows=Array.from({length:50},(_,i)=>({global:.99,joint:i<25?null:.99,
    length:.5,prior:.5,account:.81,effective:30,primary:i<25?-1:1,strong:0}));
  const stats=summarize(rows,()=>471);
  assert.equal(stats.pass,false);assert.equal(stats.coverage,false);
  assert.equal(stats.main.joint.unsupported,25);
  assert.equal(stats.diffs.wrong.total,-25);assert.equal(stats.diffs.right.total,0);
  assert.deepEqual(stats.diffs.wrong,change(rows,'wrong',471));
  assert.equal(stats.strict.joint.high.inconclusive,25);
});
