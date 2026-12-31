import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {unsafe} from '../E325-population-histories/guard.mjs';

export const primary='P_mixed_1';
const keys=['R','P'];
const cells=Array.from({length:8},(_,i)=>i);
const cut=(b,p)=>Number(p<b)*4+Number(p>=1100)+Number(p>=1400)+Number(p>=1700);
const each=(list,fn)=>Object.fromEntries(list.map(k=>[k,fn(k)]));
const band=y=>Number(y>=800)+Number(y>=1000)+Number(y>=1400)+Number(y>=1800)+Number(y>=2000);
const sum=list=>list.reduce((s,v)=>s+v,0);
export const fold=i=>createHash('sha256').update('E344:'+i).digest().readUInt32BE(0)%5;

export function median(points){
  assert(points.length&&points.every(({t,m})=>Number.isFinite(t)&&Number.isFinite(m)&&m>0));
  const half=sum(points.map(p=>p.m))/2;
  let acc=0;
  for(const p of points.slice().sort((a,b)=>a.t-b.t)){
    acc+=p.m;
    if(acc>=half)return Math.min(1,Math.max(0,p.t));
  }
  throw Error('Invalid median');
}

export function lossWeights(rows,mixed){
  assert(rows.length&&rows.every(r=>r.role==='cal'&&Number.isFinite(r.weight)&&r.weight>=1&&r.y>0&&r.y<2500));
  const mass=sum(rows.map(r=>r.weight));
  const strata=[0,1,2,3,4].map(k=>sum(rows.filter(r=>band(r.y)===k).map(r=>r.weight)));
  assert(strata.every(n=>n>0));
  const w=rows.map(({y,weight})=>weight*(mixed ? .5/mass+(y<2000 ? .1/strata[band(y)] : 0) : 1/mass));
  assert(Math.abs(sum(w)-1)<1e-8);
  return {w,prior:1000/mass};
}
const adjust=(b,p,a)=>a===0?b:a===1?p:b+a*(p-b);
function fit(rows,source,mixed,penalty){
  const {w,prior}=lossWeights(rows,mixed);
  const items=cells.map(()=>[{t:0,m:prior}]);
  for(const [i,r] of rows.entries()){
    const b=r.B,p=r[source],d=p-b;
    assert([b,p].every(Number.isFinite));
    if(!d)continue;
    const pool=items[cut(b,p)],m=w[i]*Math.abs(d);
    pool.push({t:(r.y-b)/d,m});
    if(d<0&&b<=r.y&&penalty)pool.push({t:0,m:m*penalty});
  }
  return items.map(median);
}
function veto(rows,source,alpha){
  const safe=alpha.slice();
  for(const r of rows){
    const b=r.B,p=r[source],k=cut(b,p);
    if(unsafe(b,adjust(b,p,alpha[k]),r.y))safe[k]=0;
  }
  return safe;
}
export function calibrate(rows){
  const rules={};
  for(const source of keys){
    for(const mixed of [false,true])for(const penalty of [0,1,4]){
      const alpha=fit(rows,source,mixed,penalty);
      const name=[source,mixed?'mixed':'natural',penalty].join('_');
      rules[name]={source,alpha};
      if(mixed&&penalty===1)rules[source+'_veto']={source,alpha:veto(rows,source,alpha)};
    }
  }
  assert.equal(Object.keys(rules).length,14);
  return rules;
}

export function project({B,H,R,T,P,shipped},rules){
  assert([B,H,R,T,P,shipped].every(Number.isFinite));
  const scores={B,H,R,T,P,shipped};
  assert(rules[primary]&&Object.keys(rules).length===14);
  return {...scores,...each(Object.keys(rules),k=>{
    const {source,alpha}=rules[k],p=scores[source];
    assert(keys.includes(source)&&alpha.length===8&&alpha.every(x=>Number.isFinite(x)&&x>=0&&x<=1));
    return adjust(B,p,alpha[cut(B,p)]);
  })};
}

export function crossfit(rows){
  const groups=rows.map((_,i)=>fold(i)),parts=[];
  for(let i=0;i<5;i++){
    const training=rows.filter((_,j)=>groups[j]!==i);
    assert(training.length<rows.length);
    parts.push({n:rows.length-training.length,rules:calibrate(training)});
  }
  return {parts,values:rows.map((r,j)=>project(r,parts[groups[j]].rules))};
}
