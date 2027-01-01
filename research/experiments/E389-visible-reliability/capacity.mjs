import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {audit} from '../E322-weighted-histories/audit.mjs';

export const each=(keys,f)=>Object.fromEntries(keys.map(k=>[k,f(k)]));
export const bands=['below','lower','midLow','midHigh','upper','high'];
export const band=y=>bands[[800,1000,1400,1800,2000].filter(c=>y>=c).length];
export const required=[...bands,'general','under2000'];
const rates=[20,25,50,75,100];
export const scales=['displayed','raw','roundedTarget'];
const partition={...each(bands,k=>[k]),general:bands,under2000:bands.slice(0,5),upperAll:bands.slice(4)};
export const groups=rows=>each(Object.keys(partition),k=>rows.filter(r=>partition[k].includes(band(r.y))));
export const minimum=(k,n)=>Math.max(30,Math.ceil(n*(bands.includes(k)?20:25)/100));

export function first(row){
  assert(row.role==='fit'&&row.weight===1);
  const x=row.x.single[0],B=row.direct[0],S=x.shipped,y=row.y;
  assert([B,S].every(Number.isFinite)&&Number.isInteger(y)&&y>0&&y<2500);
  assert(row.gameY[0]===y);
  assert(row.sample==='general'||['below','lower'].includes(row.sample)&&band(y)===row.sample);
  return {x,B,S,y,sample:row.sample};
}

export function oracle(n,h){
  assert(Number.isSafeInteger(h)&&Number.isSafeInteger(n)&&h>=0&&h<=n&&n>=0);
  const maximum=Math.min(n,Math.floor(10*h/7));
  const ceilings=each(rates,p=>{
    const k=Math.ceil(n*p/100),needed=Math.ceil(7*k/10);
    return {k,needed,short:Math.max(0,needed-h),best:k?Math.min(h,k)/k:null};
  });
  return {n,h,maximum,coverage:n?maximum/n:null,ceilings};
}

export function errors(score,y){
  assert(Number.isFinite(score)&&Number.isInteger(y));
  const grid=display(score);
  return {displayed:grid-y,raw:score-y,roundedTarget:grid-display(y)};
}
export const hit=e=>Math.abs(e)<=200;

// Keep the observed risks separate from the impossible-to-implement
// oracle ceiling. An empty set has no measured accuracy.
export function risk(e){
  const n=e.length;
  assert(e.every(Number.isFinite));
  const count=fn=>e.reduce((s,x)=>s+Number(fn(x)),0);
  const mean=fn=>n?e.reduce((s,x)=>s+fn(x),0)/n:null;
  const h=count(hit);
  return {n,h,rate:n?h/n:null,miss:n?(n-h)/n:null,mae:mean(Math.abs),bias:mean(x=>x),
    over:count(x=>x>200),under:count(x=>x< -200),
    over300:count(x=>x>=300),under300:count(x=>x<= -300)};
}

export function describe(rows,key){
  const delta=rows.map(r=>errors(r[key],r.y));
  const changed=(a,b)=>({
    gained:delta.filter(x=>!hit(x[a])&&hit(x[b])).length,
    lost:delta.filter(x=>hit(x[a])&&!hit(x[b])).length
  });
  return {scoreRounding:changed('raw','displayed'),targetRounding:changed('displayed','roundedTarget'),
    ...each(scales,k=>{
      const r=risk(delta.map(x=>x[k]));
      return {...r,...oracle(r.n,r.h)};
    })};
}

export function gate(tables){
  const unsupported=[],blocked=[];
  const checks=each(required,k=>{
    const {n,h,maximum}=tables[k].displayed,minimumShown=minimum(k,n);
    if(n<50)unsupported.push(k);
    const members=partition[k];
    const total=field=>members.reduce((s,b)=>s+tables[b].displayed[field],0);
    assert.equal(n,total('n'));assert.equal(h,total('h'));
    const jointlyPossible=total('maximum');
    assert(jointlyPossible<=maximum);
    if(jointlyPossible<minimumShown)blocked.push(k);
    return {n,h,minimumShown,minimumHits:Math.ceil(7*minimumShown/10),
      missingHits:Math.max(0,Math.ceil(7*minimumShown/10)-h),
      maximum,jointlyPossible,deficit:Math.max(0,minimumShown-jointlyPossible)};
  });
  return {checks,blocked,unsupported,beginnerSupport:checks.below.n>=75,
    open:!blocked.length&&!unsupported.length};
}

const comparison=(rows,reps)=>audit(rows.map(({B,S,y})=>({weight:1,y,base:B,next:S})),reps);
export function separate(rows){
  const general=rows.filter(r=>r.sample==='general');
  const extra=each(['below','lower'],k=>rows.filter(r=>r.sample===k));
  assert.equal(general.length+extra.below.length+extra.lower.length,rows.length);
  for(const key of ['below','lower'])assert(extra[key].every(r=>band(r.y)===key));
  return {general,extra};
}
export function parity({general,extra},old){
  const check=(rows,prior)=>assert.deepEqual(comparison(rows,5000),prior.original.shipped);
  check(general,old.one);
  for(const k of Object.keys(extra))check(extra[k],old.transfer[k]);
}

export function baseline({general,extra}){
  assert(general.every(r=>r.sample==='general'));
  const all=groups(general);
  const scores=each(['S','B'],method=>({
    main:each(Object.keys(all),k=>describe(all[k],method)),
    targeted:each(Object.keys(extra),k=>describe(extra[k],method))
  }));
  const switches=rows=>audit(rows.map(({S,B,y})=>({weight:1,y,base:S,next:B})));
  return {scores,stop:gate(scores.S.main),
    switchingToB:{main:switches(general),targeted:each(Object.keys(extra),k=>switches(extra[k]).general)}};
}

// The feasibility condition is checked synchronously before importing
// the optional policy fit. The control B never decides this gate.
export async function investigate(data,learner){
  const capacities=baseline(data);
  const feasible=capacities.stop.open;
  if(!feasible)return {results:{...capacities,policy:null},models:null};
  const {models,policy}=await learner(data);
  assert(models&&policy);
  return {results:{...capacities,policy},models};
}
