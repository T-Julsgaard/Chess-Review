import assert from 'node:assert/strict';
import {avg} from '../E293-strength-performance/strength.mjs';

export function estimate(games){
  assert.equal(games.length,3);
  const mean=k=>avg(games,x=>x[k]);
  const plain=mean('plain'),control=mean('strength');
  const deductions=games.map(x=>x.plain-x.extraPlain).sort((a,b)=>a-b);
  // An estimate below 400 can rise at E289's floor. That never
  // counts as evidence in favor of a deduction.
  assert(deductions.every(d=>Number.isFinite(d)&&d<=300+1e-8));
  const triggered=plain<=1200&&deductions[1]>=50;
  const adjust=v=>triggered?Math.max(400,v-deductions[1]):v;
  return {control,plain,unrestricted:mean('extra'),triggered,
    history:adjust(control),hidden:adjust(plain)};
}
export function history(groups,e,bands,bootstrap){
  const rows=groups.map(g=>({...estimate(g.map(r=>r[e])),rating:g[0].rating,start:g[0].start}));
  const summarize=a=>{
    if(!a.length)return {players:0};
    const err=(x,k)=>Math.abs(x[k]-x.rating);
    const metrics=k=>({bias:avg(a,x=>x[k]-x.rating),mae:avg(a,x=>err(x,k)),
      over300:a.filter(x=>err(x,k)>300).length,low:a.filter(x=>x[k]<800).length});
    const gain=a.map(x=>err(x,'control')-err(x,'history'));
    return {players:a.length,triggered:a.filter(x=>x.triggered).length,
      control:metrics('control'),unrestricted:metrics('unrestricted'),history:metrics('history'),
      hiddenGain:avg(a,x=>err(x,'plain')-err(x,'hidden')),ci:bootstrap(gain)};
  };
  const byBand=Object.fromEntries(bands.map(k=>[k,summarize(rows.filter(r=>r.start===k))]));
  const failures=[],b=byBand.below;
  if(b.players>=50){
    if(b.ci.gain<30||b.ci.lower<=0)failures.push('gain');
    if(Math.abs(b.history.bias)>=Math.abs(b.control.bias))failures.push('bias');
    if(b.hiddenGain<=0)failures.push('no clocks');
  }
  for(const [k,a] of Object.entries(byBand)){
    if(k==='below'||!a.players)continue;
    if(a.ci.gain< -10)failures.push(k+' error');
    if(k!=='lower'&&(a.history.low-a.control.low)/a.players>.03)failures.push(k+' under 800');
  }
  const thin=b.players<50||bands.some(k=>byBand[k].players<30);
  return {byBand,failures,status:thin?'unresolved':failures.length?'fail':'promising'};
}
