import test from 'node:test';
import assert from 'node:assert/strict';
import {digest} from '../E282-rating-models/evidence.mjs';
import {route,arms} from '../E343-deeper-awards/selection.mjs';
import {queryKey,checkProof,inherited,preliminary,completed} from './metrics.mjs';

const history=['e2e4','e7e5'], key=queryKey(history,null,200000);
const proof={key,packed:['g1f3',0,null,400,200,400],pv:'a'.repeat(64),depth:12,nodes:200001,recovered:false};

test('Only exact budget, history and restriction reuse a deeper proof',()=>{
  const modern=new Map([[key,proof]]);
  const old=digest([history,null]);
  const legacy=new Map([[200000,new Map([[old,{...proof,key:old}]])]]);
  const lookup=(h=history,r=null,n=200000)=>inherited(modern,legacy,h,r,n);
  assert.deepEqual(lookup(),proof);
  assert.equal(lookup([],null),null);
  assert.equal(lookup(history,'g1f3'),null);
  assert.equal(lookup(history,null,1000000),null);
  assert.throws(()=>lookup(history,null,20000));
  modern.set(key,{...proof,depth:13});
  assert.throws(()=>lookup());
  modern.clear();
  assert.deepEqual(lookup(),proof);
  const forced=queryKey(history,'g1f3',200000);
  modern.set(forced,{...proof,key:forced,recovered:true});
  assert.throws(()=>lookup(history,'g1f3'));
  modern.set(forced,{...proof,key:forced});
  assert.equal(lookup(history,'g1f3').key,forced);
});

test('Proof keys, WDL, PV, depths and nodes are checked',()=>{
  for(const delta of [{key:'x'},{pv:'x'},{depth:1.2},{nodes:0},{recovered:1},
    {packed:['g1f3',0,null,400,0,400]},{packed:['g1f3',0,null,1100,-100,0]}]){
    assert.throws(()=>checkProof({...proof,...delta},key));
  }
  assert.equal(checkProof({...proof,packed:['g1f3',null,2]},key).depth,12);
});

function row(index,ply,from='near',middle='ordinary',final='ordinary'){
  const r={index,ply,under:true,general:true,band:'midLow',top:true,voluntary:true,
    from,middle,final,proof:[proof]};
  r.routes=arms.map(k=>route(r[k],{cp:700}));
  r.status=new Set(r.routes).size===1?null:Object.fromEntries(arms.map(k=>[k,{
    award:r[k]==='ordinary',requested:false,verification:null}]));
  return r;
}

test('Sparse first games preserve players and charge occurrences including cache hits',()=>{
  const rows=[row(0,2),row(0,4),row(297,3),row(297,5),row(297,7)];
  const pre=preliminary(rows,100,1000);
  assert.equal(pre.primary.all.n,2);
  assert.equal(pre.primary.all.total,5);
  assert(pre.primary.pass);
  const cost=pre.cost.wide;
  assert.equal(cost.affected,2);
  assert.equal(cost.gameCount,100);
  assert.equal(cost.targets.p99,2);
  assert.equal(cost.targets.max,3);
  assert.equal(cost.share,.05);
  assert.equal(cost.queries,5);
  assert(completed(rows,pre).pass);
  rows[0].proof=[{...proof,recovered:true},{...proof,key:'forced'}];
  const higher=preliminary(rows,100,1000);
  assert.equal(higher.cost.wide.recoveries,1);
  assert.equal(higher.cost.wide.requested,1400000);
  assert.equal(higher.primary.pass,false);
  rows.push(row(0,6));
  const tail=preliminary(rows,100,10000);
  assert.equal(tail.cost.wide.targets.p99,3);
  assert(!tail.checks.wide.gates.tail&&!tail.primary.pass);
  for(const index of [1,-3,300,1.3]) assert.throws(()=>preliminary([row(index,3),...rows],100,1000));
});

test('Equal routes cancel, final adjudication can remove gains, supplements stay distinct',()=>{
  const rows=[row(0,2),row(3,3),row(6,5,'near','outside','outside'),
    row(9,4,'ordinary','near','ordinary')];
  Object.assign(rows[0],{general:false,band:'below'});
  rows[1].status.middle.award=false;
  rows[1].status.final.award=false;
  const pre=preliminary(rows,10,2000);
  const {final,pass}=completed(rows,pre);
  assert.equal(final.groups.all.guaranteedEqual,1);
  assert.equal(final.groups.all.preliminary.net,1);
  assert.equal(final.groups.all.actual.net,0);
  assert.equal(final.groups.general.actual.net,-1);
  assert.equal(final.groups.supplement.actual.fixed,1);
  assert.equal(final.transition.fixed.agreement,1);
  assert(!pass);
  assert.throws(()=>completed([...rows,rows[0]],pre));
  rows[2].routes[1]='direct';
  assert.throws(()=>completed(rows,pre));
});
