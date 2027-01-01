import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {scale,taus,columns,fit,pinball} from '../E380-tail-information/quantile.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';

export function projection(B,[a,b]){
  assert([B,a,b].every(Number.isFinite));
  const p=display(B);
  let cost=Infinity,width=Infinity,left,right;
  for(let l=Math.max(0,p-800);l<=p;l+=50){
    for(let u=p;u<=Math.min(5000,l+800);u+=50){
      const d=(l-a)**2+(u-b)**2;
      if(d<cost||(d===cost&&u-l<width)){
        cost=d;width=u-l;left=l;right=u;
      }
    }
  }
  assert(left<=p&&p<=right&&right-left<=800);
  return [left,right];
}

export function loss(y,[l,u]){
  const lower=pinball(y-l,.05),upper=pinball(y-u,.95);
  return {lower,upper,combined:lower+upper};
}

export function measure({B,y},pred){
  const [a,b]=pred,[l,u]=projection(B,pred);
  const low=Number(y<l),high=Number(y>u);
  const score=u-l+20*Math.max(0,l-y,y-u);
  assert(Math.abs(20*loss(y,[l,u]).combined-score)<1e-8);
  return {...loss(y,pred),cross:Number(a>b),wide:Number(b-a>800),outside:Number(a>B||b<B),
    projectedLow:Math.abs(l-a),projectedHigh:Math.abs(u-b),width:u-l,low,high,cover:1-low-high,
    score,possible:Number(l<1000),entire:Number(u<1000)};
}

export function prepare(people,cache){
  const records=new Map(cache);
  assert(records.size===cache.length&&records.size===people.length);
  const invalid={};
  const rows=people.map(({i,y,B,H,x,fold,cell})=>{
    const pace=records.get(i),core=[...columns({B,H},false),x[7],x[8]];
    assert(core.length===13&&core.every(Number.isFinite));
    assert.deepEqual(cell,[display(B),display(H),x[7]+'+'+x[8]].join(':'));
    if(typeof pace==='string'){
      assert(/^[a-zA-Z]+$/.test(pace));
      invalid[pace]=(invalid[pace]??0)+1;
      return {i,y,B,fold,cell,core,extra:null};
    }
    assert(Array.isArray(pace)&&pace.length===12&&pace.every(Number.isFinite));
    return {i,y,B,fold,cell,core,extra:core.concat(pace)};
  });
  assert.equal(new Set(rows.map(r=>r.i)).size,rows.length);
  return {rows,invalid};
}

function train(rows,key){
  const n=rows.length;
  assert(n>0&&rows.every(r=>r.extra));
  const values=rows.map(r=>r[key]);
  const means=values[0].map((_,j)=>values.reduce((s,v)=>s+v[j],0)/n);
  const sd=means.map((m,j)=>Math.max(.05,Math.sqrt(values.reduce((s,v)=>s+(v[j]-m)**2,0)/n)));
  const design=v=>[1,...v.map((a,j)=>(a-means[j])/sd[j])];
  const X=values.map(design),z=rows.map(r=>(r.y-r.B)/scale);
  const models=taus.map(t=>fit(X,z,t));
  return {proof:{hash:digest({means,sd,models}),iterations:models.map(m=>m.iterations)},
    predict(r){
      const x=design(r[key]);
      return models.map(m=>r.B+scale*m.coefficients.reduce((s,b,j)=>s+x[j]*b,0));
    }};
}

export function foldFit(rows,k){
  const trainRows=rows.filter(r=>r.fold!==k&&r.extra),test=rows.filter(r=>r.fold===k);
  const cells=new Set(trainRows.map(r=>r.cell));
  assert(test.length&&test.every(r=>!cells.has(r.cell)));
  const ref=train(trainRows,'core'),pace=train(trainRows,'extra');
  const held=test.map(r=>{
    const {i,B,y}=r;
    const control=ref.predict(r),candidate=r.extra?pace.predict(r):control;
    return {i,B,y,supported:!!r.extra,control,candidate};
  });
  return {held,proof:{k,n:trainRows.length,test:held.length,control:ref.proof,candidate:pace.proof,
    forecasts:digest(held.map(r=>[r.i,r.control,r.candidate]))}};
}
