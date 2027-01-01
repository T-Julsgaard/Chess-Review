import assert from 'node:assert/strict';
import test from 'node:test';
import {fitOnly,checkPair} from './study.mjs';

test('admission drops calibration rows by role before unpacking and preserves fit order',()=>{
  const excluded=new Proxy({role:'cal'},{
    get(target,key){assert.equal(key,'role');return target[key];},
    ownKeys(){throw Error('must not enumerate held-out fields');}
  });
  const a={role:'fit',sample:'general'},b={role:'fit',sample:'below'};
  const rows=fitOnly([excluded,a,excluded,b,excluded]);
  assert.equal(rows.length,2);
  assert.equal(rows[0],a);assert.equal(rows[1],b);
  assert.throws(()=>fitOnly([a,{role:'test'}]),assert.AssertionError);
  assert.throws(()=>fitOnly([{}]),assert.AssertionError);
});

test('record comparison accepts timing changes only alongside command/stage',()=>{
  const a={stage:'main',command:'first',durationMs:1,task:'train',result:'h',receipt:'r',
    model:{sha256:'frozen'},membership:'m',code:{source:'hash'}};
  const b={...a,stage:'replay',command:'second',durationMs:2};
  checkPair(a,b,'r','train','h');
  for(const changed of [{code:{source:'new'}},{model:{sha256:'other'}},{membership:'x'},
    {extra:1},{stage:'main'},{task:'test'},{receipt:'x'},{result:'x'}]){
    assert.throws(()=>checkPair(a,{...b,...changed},'r','train','h'),assert.AssertionError);
  }
  assert.throws(()=>checkPair(a,b,'r','train','wrong'),assert.AssertionError);
  assert.throws(()=>checkPair(a,b,'wrong','train','h'),assert.AssertionError);
  assert.throws(()=>checkPair(a,b,'r','test','h'),assert.AssertionError);
});
