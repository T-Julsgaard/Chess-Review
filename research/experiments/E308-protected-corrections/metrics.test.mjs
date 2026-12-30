import test from 'node:test';
import assert from 'node:assert/strict';
import {signals,fit,cut,bounds,heldOut,summarize,failures} from './metrics.mjs';

const row=(q,g,target,fold=0)=>({s:q+g,q,g,target,fold});
test('forecast, buffer and 150-point boundary, including missing calibration',()=>{
  const x={shipped:1300,plain:1100,strength:1160};
  assert.equal(signals(x,false).g,200);
  assert.equal(signals(x,true).g,140);
  assert.equal(signals({...x,strength:1040},true).g,200);
  assert.equal(cut(fit([]),signals(x,false)),0);
  const a=fit([row(1150,150,1300)]);
  assert.equal(cut(a,signals(x,false)),0);
  assert.equal(cut(a,row(1099,200)),150);
  assert.equal(cut(a,row(1100,201)),150);
  assert.equal(cut(a,row(1099,149)),0);
  assert.equal(cut(a,row(1099,150)),150);
  assert.equal(fit([row(1000,240,1200)]).blocks.length,1);
  assert.equal(fit([row(1000,250,1090)]).blocks.length,0);
  assert.throws(()=>signals({...x,plain:NaN},false));
});
test('changing any label in the query fold cannot affect its own correction',()=>{
  const a=[row(1100,300,1200,0),row(1000,350,1200,0),row(1200,200,900,1)];
  assert.equal(heldOut(a)[0],150);
  a[1].target=1500;a[0].target=1500;
  assert.equal(heldOut(a)[0],150);
  a[1].fold=2;
  assert.equal(heldOut(a)[0],0);
});
test('enumerate every monotone protected action set on small panels',()=>{
  for(let pattern=0;pattern<32;pattern++){
    const a=[[850,200],[900,220],[850,240],[1000,180],[1050,250]].map(([q,g],i)=>
      row(q,g,q+g-((pattern>>i)&1?0:100+i*25)));
    const b=bounds(a);
    for(const k of ['both','gap']){
      const can=a.map(()=>false);
      for(let bits=0;bits<32;bits++){
        const acts=i=>(bits>>i)&1;
        if(a.some((x,i)=>acts(i)&&(x.s<=x.target||a.some((y,j)=>
          (k==='gap'||y.q<=x.q)&&y.g>=x.g&&!acts(j)))))continue;
        for(let i=0;i<a.length;i++)if(acts(i))can[i]=true;
      }
      assert.deepEqual(b.map(x=>x[k]>0),can);
    }
  }
});
test('visible harm, crossing and raw harm are counted separately',()=>{
  const a=[row(1000,200,1201),row(1000,200,1199),row(1000,200,930),row(1000,200,1100)];
  const b=bounds(a),v=summarize(a.map((x,i)=>({...x,upper:b[i],delta:150})));
  assert.equal(v.loweredLow,1);assert.equal(v.loweredVisibleLow,2);
  assert.equal(v.crossed,2);assert.equal(v.worse,2);
  assert.equal(v.helped,2);assert.equal(v.maxHarm,150);
  assert(failures({all:v,below:v,general:v},true).includes('protected'));
});
