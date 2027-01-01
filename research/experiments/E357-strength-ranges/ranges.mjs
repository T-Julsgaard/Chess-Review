import assert from 'node:assert/strict';
import {fold} from '../E344-persistent-errors/cells.mjs';

export const methods=['control','candidate'];
const sum=(a,f)=>a.reduce((s,v)=>s+f(v),0);

export function signals({B,H,P,direct}){
  assert(direct.length===3&&direct.every(Number.isFinite));
  assert.equal(sum(direct,v=>v)/3,B);
  const spread=Math.sqrt(sum(direct,v=>(v-B)**2)/3);
  assert([B,H,P,spread].every(Number.isFinite));
  return {B,H,P,spread};
}

// The returned value is the first reaching the target mass. Calibration
// reserves one more maximum-weight unit before applying the nominal rank.
export function quantile(points,p,calibration=false){
  assert(points.length&&p>0&&p<=1);
  assert(points.every(({value,w})=>Number.isFinite(value)&&Number.isFinite(w)&&w>0));
  const ordered=points.slice().sort((a,b)=>a.value-b.value);
  const mass=sum(ordered,t=>t.w);
  const target=p*(mass+(calibration?Math.max(...ordered.map(t=>t.w)):0));
  assert(Number.isFinite(target)&&target<=mass);
  let total=0;
  for(const t of ordered){
    total+=t.w;
    if(total>=target)return t.value;
  }
  throw Error('Unsupported mass');
}

export function project(B,lo,hi,offset=0){
  assert([B,lo,hi,offset].every(Number.isFinite)&&lo<=hi);
  lo=Math.min(B,lo-offset);
  hi=Math.max(B,hi+offset);
  const lower=50*Math.floor(lo/50),upper=50*Math.ceil(hi/50);
  assert(lower<=lo&&lo<=B&&B<=hi&&hi<=upper);
  return {B,lo,hi,lower,upper,shown:upper-lower<=800};
}

function shape(pool,query,method){
  assert(methods.includes(method)&&pool.length>=200);
  const distance=point=>{
    const location=((point.B-query.B)/300)**2;
    if(method==='control')return location;
    return location+(((point.H-point.B)-(query.H-query.B))/150)**2+
      (((point.P-point.B)-(query.P-query.B))/150)**2+((point.spread-query.spread)/150)**2;
  };
  const nearest=pool.map((point,index)=>({distance:distance(point),index,point}))
    .sort((a,b)=>a.distance-b.distance||a.index-b.index).slice(0,200);
  const errors=nearest.map(({point})=>({value:point.y-point.B,w:point.weight}));
  const b=query.B;
  return {lo:b+Math.min(0,quantile(errors,.05)),hi:b+Math.max(0,quantile(errors,.95))};
}

// Deliberately pass only the four permitted signals into the evaluation
// query. Label, weight and group are inaccessible to shape and projection.
function query({B,H,P,spread}){
  assert([B,H,P,spread].every(Number.isFinite)&&spread>=0);
  return {B,H,P,spread};
}
export function rotation(rows,f){
  assert(Number.isInteger(f)&&f>=0&&f<5);
  const pool=[],cal=[],test=[];
  for(const [i,row] of rows.entries()){
    const k=fold(i),value=query(row);
    if(k===f)test.push({i,value});
    else{
      assert(Number.isFinite(row.weight)&&row.weight>=1&&row.y>0&&row.y<2500);
      (k===(f+1)%5?cal:pool).push({...value,weight:row.weight,y:row.y});
    }
  }
  assert(pool.length>=200&&cal.length&&test.length);
  const offsets={};
  for(const method of methods){
    const points=cal.map(r=>{
      const {lo,hi}=shape(pool,r,method);
      return {value:Math.max(lo-r.y,r.y-hi),w:r.weight};
    });
    const offset=offsets[method]=quantile(points,.9,true);
    for(const t of test){
      const {lo,hi}=shape(pool,t.value,method);
      t[method]=project(t.value.B,lo,hi,offset);
    }
  }
  return {part:{evaluation:f,calibration:(f+1)%5,fit:pool.length,cal:cal.length,n:test.length,offsets},
    values:test.map(({i,control,candidate})=>({i,control,candidate}))};
}

export function ranges(rows){
  const values=Array(rows.length),parts=[];
  for(let f=0;f<5;f++){
    const block=rotation(rows,f);
    parts.push(block.part);
    for(const {i,control,candidate} of block.values){
      assert(!values[i]&&control.B===rows[i].B&&candidate.B===rows[i].B);
      values[i]={control,candidate};
    }
  }
  assert(!values.includes(undefined));
  return {values,parts};
}
