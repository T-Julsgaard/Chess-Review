import test from 'node:test';
import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {each,bands} from '../E386-order-scale/order.mjs';
import {envelope,ceiling,scan,support,ordered} from './limits.mjs';

const base=each([...bands,'general','under2000'],k=>({n:1,start:0,required:k==='lower'?70:0}));
const rows=[
  {R:1200,H:1000,s:3,y:1300,b:'midLow'},
  {R:1100,H:900,s:3,y:900,b:'lower'},
  {R:1500,H:1300,s:2,y:1550,b:'midHigh'},
  {R:1000,H:600,s:1,y:700,b:'below'},
  {R:1100,H:900,s:0,y:1080,b:'midLow'}
];
const data={...base,midLow:{...base.midLow,n:2}};
test('ties enter together and zero stays outside the original cutoff',()=>{
  const v=scan(rows,{raw:data,grid:data});
  assert.equal(v.total,5);
  assert.equal(v.first.n,4);
  assert.equal(v.first.grid.further,2);
  assert.equal(v.original.n,4);
  assert.equal(v.best.n,0);
  assert.equal(v.preserve,0);
});
test('ties at the threshold constrain both raw and visible predictions',()=>{
  const r=envelope(rows,'raw'),g=envelope(rows,'grid');
  assert.equal(r.n,2);
  assert.deepEqual(ceiling(r.items,'raw',0,data),{below:0,lower:0});
  assert.equal(display(1200-200/8),1200);
  assert.equal(display(1200-200/8-0.01),1150);
  assert.equal(ceiling(g.items,'grid',0,data).below,50);
  assert.equal(ceiling(g.items,'grid',1,data).lower,200);
});
test('a higher-scoring beginner can move freely',()=>{
  const m=rows.map(r=>r.b==='lower'?{...r,s:4}:r);
  assert.equal(ceiling(envelope(m,'raw').items,'raw',0,data).lower,200);
});
test('all small monotone fractional rules respect both bound families',()=>{
  const val=[0,.125,.25,.5,.75,1];
  const raw=support(rows,'lower',data,64);
  assert(raw.excluded);
  for(const s of ['raw','grid']){
    const D=s==='grid'?display:x=>x;
    const {items}=envelope(rows,s);
    let trials=0;
    for(const a of val)for(const b of val)for(const c of val)for(const d of val){
      if(a<b||b<c||c<d)continue;
      const out=rows.map(({R,H,s})=>D(R-[d,c,b,a][s]*(R-H)));
      const k=rows.filter(({R,y,b},i)=>b.startsWith('mid')&&D(R)<=y&&out[i]<D(R)).length;
      const limit=ceiling(items,s,k,data);
      const g=rows.map(({R,y},i)=>Math.abs(D(R)-y)-Math.abs(out[i]-y));
      assert(g[1]<=limit.lower&&g[3]<=limit.below);
      if(s==='raw'&&g[0]+g[4]>=0&&g[2]>=0)assert(g[1]<=raw.bound+1e-8);
      trials++;
    }
    assert.equal(trials,126);
  }
});
test('mean bound allows an improving intermediate and a partial optimum',()=>{
  const example=[{...rows[0],y:1080},{...rows[1],y:950}];
  const v=support(example,'lower',data,512);
  assert(v.bound>=150&&v.bound<151);
  assert(!v.excluded);
});
test('do not admit an impossible opportunity or a missing score',()=>{
  const r={B:1200,H:1200,pace:1250,y:800,decision:{pace:{protected:1}}};
  assert.throws(()=>ordered([r],'pace','protected'));
  assert.throws(()=>ordered([{...r,H:900,decision:{pace:{protected:null}}}],'pace','protected'));
});
