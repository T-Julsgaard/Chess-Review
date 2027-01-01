import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';

const keyed=(keys,fn)=>Object.fromEntries(keys.map(k=>[k,fn(k)]));
const scales=['raw','grid'],bounds=['free','margins','withScore'];
const bands=['below','lower','midLow','midHigh','upper','high'];
const band=y=>bands[[800,1000,1400,1800,2000].filter(c=>y>=c).length];
const count=(rows,p)=>rows.reduce((n,r)=>n+Number(p(r)),0);
const avg=(rows,f)=>rows.reduce((n,r)=>n+f(r),0)/rows.length;
const clamp=(y,lo,hi)=>Math.max(lo,Math.min(hi,y));

export function estimates(S,values){
  assert(Number.isFinite(S));
  const ok=Array.isArray(values)&&values.length===3&&
    [0,1,2].every(i=>Number.isFinite(values[i]));
  if(!ok)return {S,cap:S};
  return {S,direct:values[2],single:Math.min(S,values[2]),
    cap:Math.min(S,Math.max(...values)),m:values.map(x=>S-x)};
}
export function prepare({S,B,y,start}){
  assert([start,y].every(v=>Number.isInteger(v)&&v>0&&v<2500));
  const scores=estimates(S,B);
  assert(scores.m&&scores.single<=scores.cap&&scores.cap<=S);
  return {...scores,y,start};
}
export function limit(rows){
  const unsafe=rows.filter(r=>r.S<=r.y&&r.S>r.cap);
  return rows.map(i=>{
    let margins=false,withScore=false;
    if(i.S>i.cap)for(const j of unsafe){
      if(j.m[0]>=i.m[0]&&j.m[1]>=i.m[1]&&j.m[2]>=i.m[2]){
        margins=true;
        if(j.S>=i.S){withScore=true;break;}
      }
    }
    return {...i,free:false,margins,withScore};
  });
}
function measure(rows,project,includeLimits){
  const grid=project===display;
  const old=r=>project(r.S),err=(r,k)=>Math.abs(project(r[k])-r.y);
  const delta=(r,k)=>err(r,k)-err(r,'S');
  const cut=(r,k)=>project(r[k])<old(r);
  const harm=(r,k)=>delta(r,k)>0;
  const results=keyed(['S','direct','single','cap'],k=>({
    mae:avg(rows,r=>err(r,k)),gain:avg(rows,r=>-delta(r,k)),
    cuts:count(rows,r=>cut(r,k)),changed:count(rows,r=>project(r[k])!==old(r)),
    further:count(rows,r=>cut(r,k)&&old(r)<=r.y),
    roundedTie: grid?count(rows,r=>cut(r,k)&&old(r)===display(r.y)):null,
    crossings:count(rows,r=>old(r)>r.y&&project(r[k])<r.y),
    over300:count(rows,r=>project(r[k])-r.y>=300),
    helped:count(rows,r=>delta(r,k)<0),harmed:count(rows,r=>harm(r,k)),
    harm100:count(rows,r=>delta(r,k)>=100)
  }));
  const required=Math.max(0,results.direct.gain/2);
  const output={...results,required,
    prevented:count(rows,r=>harm(r,'single')&&!harm(r,'cap')),
    introduced:count(rows,r=>!harm(r,'single')&&harm(r,'cap'))};
  if(includeLimits){
    output.ceilings=keyed(bounds,k=>{
      const gain=avg(rows,r=>r[k]?0:err(r,'S')-Math.abs(clamp(project(r.y),project(r.cap),old(r))-r.y));
      return {gain,blocked:count(rows,r=>r[k]&&cut(r,'cap')),possible:gain>0&&gain>=required};
    });
    const {free,margins,withScore}=output.ceilings;
    assert(free.gain>=withScore.gain&&withScore.gain>=margins.gain&&margins.gain>=0);
  }
  return output;
}
export function sample(rows,includeLimits=false){
  if(!rows.length)return {n:0};
  return {n:rows.length,raw:measure(rows,x=>x,includeLimits),grid:measure(rows,display,includeLimits)};
}
export function evaluate(rows,extras){
  const full=limit(rows.map(prepare));
  const general={all:sample(full,true),under2000:sample(full.filter(r=>r.y<2000),true),
    ...keyed(bands,k=>sample(full.filter(r=>band(r.y)===k),true))};
  const starting=keyed(bands,k=>sample(full.filter(r=>band(r.start)===k),true));
  const targeted=keyed(['below','lower'],k=>sample(extras.filter(r=>band(r.start)===k).map(prepare)));
  const checks=keyed(scales,s=>{
    const goal=k=>general[k].n>0&&general[k][s].cap.gain>0&&general[k][s].cap.gain>=general[k][s].required;
    return {retained:['below','lower'].every(goal),
      losses:['midLow','midHigh','upper','under2000','all'].filter(k=>!general[k].n||general[k][s].cap.gain<0),
      unsafe:[general.all,...Object.values(targeted)].some(g=>g.n&&(g[s].cap.further>0||g[s].cap.roundedTie>0)),
      ruledOut:bounds.filter(b=>['below','lower'].some(k=>general[k].n&&!general[k][s].ceilings[b].possible))};
  });
  const sparse=bands.slice(0,5).filter(k=>general[k].n<75);
  const failed=Object.values(checks).some(c=>!c.retained||c.losses.length||c.unsafe);
  return {general,starting,targeted,checks,sparse,decision:failed?'reject':sparse.length?'unresolved':'development pass'};
}
