import test from 'node:test';
import assert from 'node:assert/strict';
import {nested,learn} from '../E418-switch-benefit/switch.mjs';
import {nestedSwitches,weights,fitSwitches} from './switches.mjs';
import {transitions} from './changes.mjs';

const levels=[600,915,1100,1450,1900,2100];
const base=Array.from({length:180},(_,i)=>({i,fold:i%5,cell:i%5,extra:false,
  x:[i%7,i%3,i%9],B:1050+i,y:levels[i%6]+i%10,plain:1120+i,pace:1120+i,
  start:levels[i%6],H:840,timing:i%11?Array(12).fill(i%13):null}));
const extra=base.filter(r=>r.start<1000).map(r=>({...r,i:r.i+180,extra:true,x:[r.i%19,3,7]}));
const all=base.concat(extra);

test('mass is matched inside the opportunity sample even with unequal losses',()=>{
  const data=all.map(r=>r.extra?{...r,H:540}:r);
  const {samples,support}=weights(data,'pace','protected');
  assert.deepEqual(fitSwitches(data).fits.original,learn(base).fits);
  for(const [b,z] of Object.entries(support)){
    const sum=k=>samples[k].filter(r=>r.b===b).reduce((s,r)=>s+r.weight,0);
    assert(Math.abs(sum('original')-sum('fixed'))<1e-6);
    assert(Math.abs(sum('expanded')-sum('reweighted'))<1e-6);
    if(b!=='other')assert(z.A>2*z.G);
    else assert.equal(z.G,z.A);
  }
  assert.throws(()=>weights(base,'plain','protected'));
});

test('general control exactly recovers nested E418 decisions and fallback',()=>{
  const {held}=nestedSwitches(all,3);
  assert.deepEqual(held.original,nested(base,null,3).compact);
  for(const rows of Object.values(held)){
    assert.equal(rows.length,base.length);
    for(const [j,r] of rows.entries())if(!base[j].timing)assert.deepEqual(r.decision.plain,r.decision.pace);
  }
});

test('outer labels and supplemental features cannot contaminate the held switch',()=>{
  const changed=all.map(r=>r.fold===2?{...r,y:899,start:655,x:r.extra?[5,1,1]:r.x}:r);
  const a=nestedSwitches(all,3),b=nestedSwitches(changed,3);
  assert.deepEqual(a.proof[2],b.proof[2]);
  assert.notDeepEqual(a.proof[0].checks.fixed.models,b.proof[0].checks.fixed.models);
});

test('reject split cells, duplicate identities and supplements outside their design',()=>{
  assert.throws(()=>nestedSwitches([...all,all[0]],3));
  assert.throws(()=>nestedSwitches([...base,{...extra[0],fold:1}],3));
  assert.throws(()=>nestedSwitches([...base,{...extra[0],start:1200}],3));
});

test('separate new and avoided further cuts at equal total volume',()=>{
  const demo=(arr)=>arr.map((v,i)=>({B:1450,H:900,plain:1150,y:[1150,1230,850,899][i],
    decision:{plain:{protected:v}}}));
  const v=transitions(demo([1,-1,1,-1]),demo([-1,1,1,-1]),'plain');
  assert.deepEqual(v.general,{n:4,was:2,now:2,added:1,withdrawn:1,newLow:1,savedLow:1});
});
