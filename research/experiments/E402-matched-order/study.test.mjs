import test from 'node:test';
import assert from 'node:assert/strict';
import {split,guard,fit,runFold,moments,collect,rules} from './fit.mjs';
import {matched,profile} from './compare.mjs';
import {display} from '../E285-engine-performance/performance.mjs';

const near=(x,y)=>assert(Math.abs(x-y)<1e-8);
const r=(B,H,y,fold=0)=>({B,H,y,fold,x:[B,H,B+H,display(B),0.1]});
const base=[r(1199,920,800),r(1210,950,980),r(1197,1010,1030),r(1200,1200,1100),
  r(999,980,720),r(993,1130,1150),r(850,790,860),r(999,780,1400)];
test('scatter and score equations match literal matched pairs',()=>{
  const delta=[];
  for(const a of base)for(const b of base){
    if(a.y>=1000||b.y<1000||b.y>=1400||display(a.B)!==display(b.B))continue;
    delta.push(b.x.map((v,i)=>v-a.x[i]));
  }
  const m=moments(base,5),model=fit(base,5);
  assert.equal(m.pairs,5);assert.equal(m.people,6);assert.equal(m.strata,2);
  assert.equal(model.metadata.used,3);
  const zero=[0,0,0,0,0],intercept=model.score(zero);
  for(let i=0;i<5;i++){
    const total=f=>delta.reduce((s,v)=>s+f(v),0);
    near(m.rhs[i],total(v=>v[i]));
    for(let j=0;j<=i;j++)near(m.scatter[i][j],total(v=>v[i]*v[j]));
    const one=zero.slice();one[i]=1;
    const coef=model.score(one)-intercept;
    near(total(v=>v[i]*(model.score(v)-intercept-1))/5+.25*m.scale[i]**2*coef,0);
  }
});
test('fold rotation separates all roles and held ratings never influence predictions',()=>{
  const rows=Array.from({length:5},(_,fold)=>base.map(p=>({...p,fold}))).flat();
  const {train,cal,held}=split(rows,4);
  assert(train.every(p=>[1,2,3].includes(p.fold)));
  assert(cal.every(p=>p.fold===0)&&held.every(p=>p.fold===4));
  const predictions=()=>runFold(rows,4).results.map(({actions,rich,both})=>({actions,rich,both}));
  const before=predictions();held.forEach(p=>p.y=1500);
  assert.deepEqual(predictions(),before);
});
test('calibration refuses missing support, equality, empty protection and noncuts',()=>{
  const cal=Array.from({length:19},()=>r(1100,900,800));
  const query=r(1100,850,1200),block=r(1100,920,1075);
  assert(!guard([...cal,r(1100,930,800)],'H')(query));
  assert(!guard([...cal.slice(1),block],'H')(query));
  const allow=guard([...cal,block],'H');
  assert(allow(query));assert(!allow(block));assert(!allow(r(1100,921,1000)));
  assert(!allow(r(1150,810,870)));assert(!allow(r(1100,1090,700)));
});
test('only identical displays in the same fold count, with half credit for ties',()=>{
  const rows=[];
  for(let f=0;f<5;f++)for(const p of [r(1210,990,820,f),r(1197,990,1300,f),r(1260,1200,1100,f)])
    rows.push({...p,both:1,rich:p.y});
  const g=matched(rows,'lower',50);
  assert.equal(g.n,5);assert.deepEqual(g.scores,{B:0,H:.5,both:.5,rich:1});
  assert.equal(g.change.H.low,.5);assert(g.positive);
});
test('raw and display risks and overshoots stay distinct',()=>{
  const rows=[r(1195,900,1198),r(1204,1150,1180),r(1100,700,1090)];
  for(const p of rows)p.actions=Object.fromEntries(rules.map(k=>[k,p.H]));
  const a=profile(rows,false),b=profile(rows,true);
  assert.equal(a.results.rich.further,1);assert.equal(b.results.rich.further,0);
  assert.equal(b.results.rich.tie,3);assert.equal(b.results.rich.worse,3);
});
test('incompatible feature rows, forbidden labels and unsupported training are rejected',()=>{
  const data=[{B:[1000,1010,1100],H:970,y:890}];
  const features=Object.fromEntries(Array.from({length:179},(_,i)=>['k'+i,i]));
  assert.equal(collect(data,[features]).rows[0].x.length,183);
  assert.throws(()=>collect(data,[]));
  delete features.k1;features.rating=3;
  assert.throws(()=>collect(data,[features]));
  assert.throws(()=>fit([r(1100,960,840)],2));
});
