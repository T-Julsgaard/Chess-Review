import test from 'node:test';
import assert from 'node:assert/strict';
import {digest} from '../E282-rating-models/evidence.mjs';
import {unpack,pilot} from './deeper.mjs';
import {verdict,decide,group} from './stability.mjs';

const win={packed:['a1b1',null,2]},lose={packed:['a1c1',null,-2]};
const yes=verdict([win,lose]),no=verdict([win]);
test('becoming best always resets the loss',()=>{
  assert.equal(yes.loss,1);assert.equal(no.loss,0);
  assert(yes.severe&&yes.material&&!yes.top&&!yes.small);
  assert(no.top&&no.small&&!no.severe&&!no.material);
});
test('both builds must support the same decision',()=>{
  const joint=decide(yes,no);
  assert.equal(joint.severe,false);assert(joint.top&&joint.small&&joint.sf19Only);
  assert(decide(no,yes).sf18Only);assert(decide(yes,yes).severe);
});
test('cached query binds revision, history, build, budget, scores and restricted move',()=>{
  const record={key:'key',packed:win.packed,pv:'a'.repeat(64),nodes:42,depth:4,recovered:false};
  const saved={record,digest:digest(['tag',record])};
  assert.deepEqual(unpack(saved,'key','a1b1','tag'),record);
  assert.throws(()=>unpack(saved,'wrong',null,'tag'));
  assert.throws(()=>unpack(saved,'key',null,'wrong'));
  assert.throws(()=>unpack(saved,'key','a1b2','tag'));
  record.depth++;assert.throws(()=>unpack(saved,'key',null,'tag'));
});
test('pilot covers each distinct selection slot at most once',()=>{
  for(const n of [32,33,1318]){
    const x=pilot(n);
    assert.equal(x.size,32);assert([...x].every(i=>i>=0&&i<n));
    assert(Math.max(...x)>=n*.96);
  }
  assert.throws(()=>pilot(31));
});
test('counts retain joint failures, and bootstrap clusters repeated games',()=>{
  const a=Array.from({length:100},(_,i)=>{
    const sf19=i%2?yes:no,sf18=yes;
    return {id:i>>1,sf19,sf18,...decide(sf19,sf18)};
  });
  const result=group(a,449);
  assert.equal(result.n,100);assert.equal(result.players,50);assert.equal(result.rate,.5);
  assert.equal(result.sf18Only,50);assert.equal(result.ci,null);
  assert.equal(group([],449).rate,null);
  const x=a.map((r,i)=>({...r,id:i}));
  assert(group(x,449).ci[0]<.5);assert.deepEqual(group(x,449),group(x,449));
});
