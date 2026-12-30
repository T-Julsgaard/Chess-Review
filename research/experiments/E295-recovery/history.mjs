import assert from 'node:assert/strict';
import {avg} from '../E293-strength-performance/strength.mjs';
import {estimate as hard} from '../E294-decisive-mistakes/history.mjs';
import {interval} from './paired.mjs';

export function estimate(games){
  const before=hard(games);
  const a=games.map(x=>Math.max(0,x.plain-x.extraPlain)).sort((a,b)=>a-b);
  const shrink=Math.min(1,a[1]/75)*Math.max(0,Math.min(1,(1600-before.plain)/400));
  const deduction=shrink*avg(a,x=>x);
  assert(deduction>=0&&deduction<=300+1e-8);
  return {...before,gradual:Math.max(400,before.control-deduction),
    noClocks:Math.max(400,before.plain-deduction)};
}

export function history(groups,e,bands){
  const rows=groups.map(g=>({...estimate(g.map(r=>r[e])),rating:g[0].rating,
    general:g[0].general,start:g[0].start}));
  function summarize(a){
    if(!a.length)return {players:0};
    const err=(x,k)=>Math.abs(x[k]-x.rating);
    const metrics=k=>({bias:avg(a,x=>x[k]-x.rating),mae:avg(a,x=>err(x,k)),
      over300:a.filter(x=>err(x,k)>300).length,low:a.filter(x=>x[k]<800).length});
    const reduced=a.filter(r=>r.gradual<r.control-1e-9);
    return {players:a.length,reduced:reduced.length,
      alreadyLow:reduced.filter(x=>x.control<x.rating).length,
      improved:reduced.filter(x=>err(x,'gradual')<err(x,'control')).length,
      control:metrics('control'),unrestricted:metrics('unrestricted'),
      history:metrics('history'),gradual:metrics('gradual'),
      noClockGain:avg(a,x=>err(x,'plain')-err(x,'noClocks')),
      ci:interval(a.map(x=>err(x,'control')-err(x,'gradual')))};
  }
  const byBand=Object.fromEntries(bands.map(k=>[k,summarize(rows.filter(r=>r.start===k))]));
  const general=summarize(rows.filter(r=>r.general));
  const failures=[],b=byBand.below;
  if(b.players>=50){
    if(b.ci.gain<30||b.ci.lower<=0)failures.push('gain');
    if(Math.abs(b.gradual.bias)>=Math.abs(b.control.bias))failures.push('bias');
    if(b.noClockGain<=0)failures.push('no clocks');
  }
  if(general.players&&general.ci.gain< -5)failures.push('general');
  const guards=['lower','midLow','midHigh'];
  for(const k of guards){
    const a=byBand[k];
    if(!a.players)continue;
    if(a.ci.gain< -10)failures.push(k+' error');
    if(k!=='lower'&&(a.gradual.low-a.control.low)/a.players>.03)failures.push(k+' below 800');
  }
  const thin=b.players<50||general.players<30||guards.some(k=>byBand[k].players<30);
  return {pooled:summarize(rows),general,byBand,failures,status:thin?'unresolved':failures.length?'fail':'promising'};
}
