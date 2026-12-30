import test from 'node:test';
import assert from 'node:assert/strict';
import {correct,features,targets,settings,fit,screen} from './direction.mjs';
import {grid,balance,pool} from './balance.mjs';

test('training rejects evaluation roles, overhead is bounded and costs have the right sign',()=>{
  assert.throws(()=>fit([{role:'validation'}],'sf19','tree'));
  assert.deepEqual(targets(150),[100,150,-150]);
  assert.deepEqual(targets(-30),[-100,-150,-90]);
  assert.deepEqual(targets(0),[0,-150,-150]);
  assert.equal(settings().length,108);
  for(const setting of settings()){
    const scores=[20,120,-100];
    const a=correct({plain:525,base:425},scores,setting);
    const b=correct({plain:525,base:625},scores,setting);
    assert(a.value>=400&&b.hidden===a.hidden&&Math.abs(a.value-a.hidden)<=100);
    assert.deepEqual(correct({plain:1900,base:1850},scores,setting),{hidden:1900,value:1850});
    assert.equal(correct({plain:1100,base:1000},[-50,60,-10],setting).value,1000);
  }
});
test('move covariates exclude labels, clocks, opponent, roles and group data',()=>{
  const r={sf19:{plain:1200,prior:1300,stats:new Proxy({},{get:()=>.1})},board:900,
    style:{value:950},risk:.2,habits:{loss:.3}};
  const x=features(r,'sf19');
  assert.deepEqual(features({...r,y:500,game:23,gap:150,role:'validation',sf19:{...r.sf19,base:1300}},'sf19'),x);
  assert(!Object.keys(x).some(k=>/rating|opponent|role|gap|target|clock|game/i.test(k)));
});
test('pooling cannot hide a lower intermediate regression',()=>{
  const keys=['beginner','lower','midLow','midHigh','middle','ordinary','upper','typicalBelow','typicalLower'];
  const b=Object.fromEntries(keys.map(k=>[k,{mae:200,bias:100,hidden:210,low:.01}]));
  const good={...b,beginner:{mae:165,bias:60,hidden:180}};
  assert(screen(b,good).pass);
  assert(!screen(b,{...good,midLow:{mae:201},midHigh:{mae:180}}).pass);
});
test('reference fold exclusion, ties, proper mixture and identity above the transition',()=>{
  const row=(role,fold,y,gap,q)=>({role,fold,y,gap,sf19:{quality:q}});
  const a=Array.from({length:200},(_,i)=>row('train',i%5,930,0,-.8));
  a.push(...Array.from({length:200},(_,i)=>row('reference',i%5,930,90,-.2)));
  a.push(row('validation',2,950,0,-.5),row('reference',1,1050,0,-.5));
  const p=pool(a,'sf19',3);
  assert.equal(p.length,360);
  assert.equal(grid.length,16);
  const v=balance(p,930)(-.5);
  assert.equal(v.length,17);
  assert(v.every(x=>x.effective>=1&&x.crps>=0));
  assert(v.slice(1).every(x=>x.rank>v[0].rank));
  for(const x of balance(p,1000)(-.8))assert.equal(x.rank,.5);
});
