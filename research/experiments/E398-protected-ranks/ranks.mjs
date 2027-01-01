import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {prepare,sample} from '../E396-history-cap/cap.mjs';

const methods=['history','direct','maximum'];
const keys=(list,f)=>Object.fromEntries(list.map(k=>[k,f(k)]));
const scales=['raw','grid'],beginners=['below','lower'];
const bands=[...beginners,'midLow','midHigh','upper','high'];
const band=y=>bands[[800,1000,1400,1800,2000].filter(c=>y>=c).length];
const count=(rows,p)=>rows.reduce((n,r)=>n+Number(p(r)),0);
const ratio=(a,b)=>b?a/b:null;
export function proposal(S,B,H){
  assert(Number.isFinite(S));
  if(!Number.isFinite(H)||!Array.isArray(B)||B.length!==3||![0,1,2].every(i=>Number.isFinite(B[i])))return null;
  const high=Math.max(...B),cap=Math.min(S,high);
  return display(cap)<display(S)?{cap,history:S-H,direct:S-B[2],maximum:S-high}:null;
}
export function entry(r){
  const info=prepare(r),p=proposal(r.S,r.B,r.H);
  return {...info,band:band(r.y),p,protected:!!p&&display(r.S)<=display(r.y)};
}
export function guard(rows,method){
  assert(methods.includes(method)&&new Set(rows).size===rows.length);
  const unsafe=rows.filter(r=>r.protected);
  const order=unsafe.sort((a,b)=>b.p[method]-a.p[method]);
  const respond=r=>{
    const ref=order[r===order[0]?1:0];
    const act=!!(r.p&&ref&&r.p[method]>ref.p[method]);
    return {...r,act,cap:act?r.p.cap:r.S};
  };
  return respond;
}
function outcomes(rows){
  const eligible=rows.filter(r=>r.p),n=count(eligible,r=>r.protected);
  const active=rows.filter(r=>r.act);
  const bad=active.filter(r=>r.protected);
  const harm=r=>Math.abs(display(r.cap)-r.y)>Math.abs(display(r.S)-r.y);
  const both=count(bad,harm),worse=count(active,harm);
  assert(active.every(r=>r.p&&display(r.cap)<display(r.S)));
  return {eligible:eligible.length,protected:n,cuts:active.length,protectedCuts:bad.length,
    rateAmongProtected:ratio(bad.length,n),protectedShareOfCuts:ratio(bad.length,active.length),
    harmedShareOfCuts:ratio(worse,active.length),
    cutTypes:{both,protectedOnly:bad.length-both,harmOnly:worse-both,
      neither:active.length-bad.length-worse+both},...sample(rows)};
}
const meets=(value,goal)=>value>0&&value>=goal;
export function frontier(rows,method,prior){
  const visible=rows.filter(r=>r.p).sort((a,b)=>b.p[method]-a.p[method]);
  const protectedN=count(visible,r=>r.protected),remaining=visible.length-protectedN;
  const series=keys(beginners,k=>keys(scales,s=>({
    required:prior[k][s].required,gain:0,safeBest:0
  })));
  let pairs2=0,unsafe=0,minimum=null;
  for(let i=0,j;i<visible.length;i=j){
    j=i+1;
    while(j<visible.length&&visible[j].p[method]===visible[i].p[method])j++;
    let tied=0;
    for(let n=i;n<j;n++){
      const r=visible[n];
      if(r.protected)tied++;
      if(!beginners.includes(r.band))continue;
      for(const s of scales){
        const project=s==='raw'?x=>x:display;
        series[r.band][s].gain+=Math.abs(project(r.S)-r.y)-Math.abs(project(r.cap)-r.y);
      }
    }
    pairs2+=(j-i-tied)*(2*(protectedN-unsafe-tied)+tied);
    unsafe+=tied;
    let ok=true;
    for(const k of beginners)for(const s of scales){
      const x=series[k][s],gain=x.gain/prior[k].n;
      if(!unsafe)x.safeBest=Math.max(x.safeBest,gain);
      if(!meets(gain,x.required))ok=false;
    }
    if(ok&&minimum===null)minimum=unsafe;
  }
  for(const k of beginners)for(const s of scales)delete series[k][s].gain;
  assert.equal(unsafe,protectedN);
  assert(pairs2>=0&&pairs2<=2*remaining*protectedN);
  return {concordance:ratio(pairs2,2*remaining*protectedN),minimum,series};
}
export function report(plain,supplement,prior){
  const rows=plain.map(entry),extra=supplement.map(entry);
  return keys(methods,m=>{
    const respond=guard(rows,m),general=rows.map(respond);
    const groups={all:outcomes(general),under2000:outcomes(general.filter(r=>r.y<2000)),
      ...keys(bands,k=>outcomes(general.filter(r=>r.band===k)))};
    const targeted=keys(beginners,k=>outcomes(extra.filter(r=>band(r.start)===k).map(respond)));
    assert(groups.all.protectedCuts<=1);
    for(const [k,g] of Object.entries(groups)){
      assert.equal(g.n,prior[k].n);
      for(const s of scales)for(const l of ['S','direct'])assert.deepEqual(g[s][l],prior[k][s][l]);
    }
    const checks=keys(scales,s=>({
      retained:beginners.every(k=>meets(groups[k][s].cap.gain,groups[k][s].required)),
      losses:['midLow','midHigh','upper','under2000','all'].filter(k=>groups[k][s].cap.gain<0)
    }));
    const sparse=bands.slice(0,5).filter(k=>groups[k].n<75);
    const unsafe=[groups.all,...Object.values(targeted)].some(g=>g.protectedCuts>0);
    const failed=unsafe||scales.some(s=>!checks[s].retained||checks[s].losses.length);
    return {groups,targeted,frontier:frontier(rows,m,prior),checks,unsafe,sparse,
      decision:failed?'reject':sparse.length?'unresolved':'development pass'};
  });
}
