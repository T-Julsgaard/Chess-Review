import assert from 'node:assert/strict';
import {quantile,methods} from './ranges.mjs';
import {grid} from '../E336-direction-risk/model.mjs';

const bands=['below','lower','midLow','midHigh','upper','high'];
const band=y=>bands[+(y>=800)+(y>=1000)+(y>=1400)+(y>=1800)+(y>=2000)];
const sum=(a,f)=>a.reduce((s,v)=>s+f(v),0);
const each=(list,f)=>Object.fromEntries(list.map(k=>[k,f(k)]));
const unit=()=>1,design=r=>r.weight;
const ratio=(a,b)=>b?a/b:null;
const inside=(y,l,u)=>y>=l&&y<=u;
export function score(y,l,u){
  assert([y,l,u].every(Number.isFinite)&&l<=u);
  return u-l+20*Math.max(0,l-y,y-u);
}

function wilson(n,hits){
  if(!n)return null;
  const z=1.96,p=hits/n,q=1+z*z/n,mid=p+z*z/(2*n);
  const half=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n));
  return {low:hits===0?0:Math.max(0,(mid-half)/q),high:hits===n?1:Math.min(1,(mid+half)/q)};
}

function summary(rows,key,raw,weight){
  const n=rows.length,mass=sum(rows,weight);
  const items=rows.map(r=>{
    const {lo,hi,lower,upper}=r[key],l=raw?lo:lower,u=raw?hi:upper;
    assert(l<=r.B&&r.B<=u&&r[key].B===r.B);
    return {value:u-l,w:weight(r),below:+(r.y<l),above:+(r.y>u),score:score(r.y,l,u)};
  });
  const total=f=>sum(items,p=>p.w*f(p));
  const below=total(p=>p.below),above=total(p=>p.above),hits=total(p=>1-p.below-p.above);
  return {n,mass,effective:ratio(mass**2,sum(items,p=>p.w**2)),hits,below,above,
    coverage:ratio(hits,mass),width:ratio(total(p=>p.value),mass),
    median:n?quantile(items,.5):null,p90:n?quantile(items,.9):null,
    score:ratio(total(p=>p.score),mass),...(weight===unit?{wilson:wilson(n,hits)}:{})};
}

export function evaluate(rows,key){
  const shown=rows.filter(r=>r[key].shown);
  function audit(weight){
    const raw=summary(rows,key,true,weight);
    const all=summary(rows,key,false,weight);
    const displayed=summary(shown,key,false,weight);
    const availability=ratio(displayed.mass,all.mass);
    const gates={raw:raw.n?raw.coverage>=.85:null,all:all.n?all.coverage>=.85:null,
      displayed:displayed.n?displayed.coverage>=.85:null,
      width:all.n?all.width<=800:null,availability:all.n?availability>=.5:null};
    return {raw,all,displayed,availability,gates};
  }
  const sampled=audit(unit),weighted=audit(design);
  const failures=[];
  for(const [name,v] of Object.entries({sampled,weighted})){
    for(const [k,ok] of Object.entries(v.gates))if(ok===false)failures.push(name+'.'+k);
  }
  const support=shown.length>=100;
  const status=!support?'unresolved':failures.length?'failed':'passed';
  return {sampled,weighted,support,status,failures};
}

// Same player in both terms. Resample inside each observed true band.
// Keep observed stratum sizes and reuse predictions, never refit here.
function difference(rows,reps){
  if(!rows.length)return null;
  const diffs=rows.map(r=>({band:band(r.y),w:r.weight,
    value:score(r.y,r.control.lo,r.control.hi)-score(r.y,r.candidate.lo,r.candidate.hi)}));
  const mass=sum(diffs,d=>d.w);
  const gain=sum(diffs,d=>d.w*d.value)/mass;
  const strata=bands.map(b=>diffs.filter(d=>d.band===b)).filter(a=>a.length);
  for(const s of strata)assert(s.every(v=>v.w===s[0].w));
  if(!reps||strata.some(s=>s.length<2))return {gain,low:null,high:null};
  let seed=322;
  const values=new Float64Array(reps);
  for(const s of strata){
    for(let i=0;i<reps;i++){
      let total=0;
      for(let j=0;j<s.length;j++){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const d=s[Math.floor(seed/4294967296*s.length)];
        total+=d.w*d.value;
      }
      values[i]+=total/mass;
    }
  }
  values.sort();
  const k=Math.floor(.025*reps);
  return {gain,low:values[k],high:values[reps-1-k]};
}

function compare(rows,reps){
  const metrics=each(methods,k=>evaluate(rows,k));
  const a=metrics.control.weighted,b=metrics.candidate.weighted;
  const common=rows.filter(v=>v.control.shown&&v.candidate.shown);
  const same=each(methods,k=>ratio(sum(common,v=>
    design(v)*inside(v.y,v[k].lower,v[k].upper)),sum(common,design)));
  const paired={rawScoreGain:difference(rows,reps),commonDisplayed:{n:common.length,coverage:same},
    changes:rows.length?{rawCoverage:b.raw.coverage-a.raw.coverage,
      roundedCoverage:b.all.coverage-a.all.coverage,width:b.all.width-a.all.width,
      availability:b.availability-a.availability}:null};
  return {players:rows.length,...metrics,paired};
}

export function report(rows,values,reps=5000){
  assert(rows.length===values.length&&Number.isInteger(reps)&&reps>=0);
  const pool=rows.map(({y,weight,B},i)=>({y,weight,B,...values[i]}));
  const groups={general:pool,...each(bands,b=>pool.filter(r=>band(r.y)===b)),
    upperAll:pool.filter(r=>r.y>=1800),under2000:pool.filter(r=>r.y<2000),
    hidden:pool.filter(r=>r.y<1000&&grid(r.B)>=1000)};
  const tables=each(Object.keys(groups),k=>compare(groups[k],reps));
  const gates=each(methods,key=>{
    const required=['general',...bands,'upperAll'];
    const unresolved=required.filter(k=>!tables[k][key].support);
    const failures=required.filter(k=>tables[k][key].failures.length);
    return {unresolved,failures,pass:!unresolved.length&&!failures.length};
  });
  const gain=k=>tables[k].paired.rawScoreGain?.gain;
  const utility=gain('under2000')>0&&gain('midLow')>=0&&gain('midHigh')>=0;
  return {gates,utility,tables};
}
