import assert from 'node:assert/strict';
export function mean(values){
  assert(values.length&&values.every(Number.isFinite));
  return values.reduce((a,b)=>a+b,0)/values.length;
}
export function ratingStats(rows,fn){
  const errors=rows.map(r=>fn(r)-r.rating),abs=errors.map(Math.abs).sort((a,b)=>a-b);
  return {sides:rows.length,mae:mean(abs),rmse:Math.sqrt(mean(errors.map(e=>e*e))),bias:mean(errors),
    within200:mean(abs.map(v=>Number(v<=200))),p90:abs[Math.ceil(.9*abs.length)-1]};
}
export function interval(rows,control){
  const grouped=new Map();
  for(const row of rows){
    if(!grouped.has(row.id))grouped.set(row.id,[]);
    grouped.get(row.id).push(row[control]-row.candidate);
  }
  const d=Array.from(grouped.values(),mean);
  let seed=282;
  const n=d.length,draws=new Float64Array(10000);
  for(let i=0;i<draws.length;i++){
    let sum=0;
    for(let k=0;k<n;k++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      sum+=d[Math.floor(n*seed/4294967296)];
    }
    draws[i]=sum/n;
  }
  draws.sort();
  return {games:n,gain:mean(d),lower:draws[24],upper:draws[9975]};
}
function tags(r){
  const band=r.rating<1000?'below1000':r.rating<1400?'1000-1399':r.rating<1800?'1400-1799':
    r.rating<2200?'1800-2199':r.rating<2500?'2200-2499':'2500+';
  return ['rating/'+band,'decisions/'+(r.n<15?'10-14':r.n<30?'15-29':'30+'),
    'color/'+r.color,'month/'+r.month,'increment/'+r.increment];
}
const limits=(target,metric)=>target==='moves'?25:target==='context'?.05*metric:.02;
export function compare(rows,target,controls,development){
  const metrics=['candidate',...controls];
  const summarize=sample=>Object.fromEntries(metrics.map(m=>[m,mean(sample.map(r=>r[m]))]));
  const summary=summarize(rows),groups={},blocked=[];
  const samples=new Map();
  for(const r of rows)for(const tag of tags(r)){
    if(!samples.has(tag))samples.set(tag,[]);
    samples.get(tag).push(r);
  }
  for(const [tag,sample] of samples){
    const games=new Set(sample.map(r=>r.id)).size,values=summarize(sample);
    const violations=games<50?[]:controls.filter(c=>values.candidate-values[c]>limits(target,values[c]));
    if(violations.length)blocked.push([tag,...violations]);
    groups[tag]={games,sides:sample.length,...values,unresolved:games<50,violations};
  }
  const result={summary,groups,blocked};
  if(development){
    result.tests={};
    for(const c of controls){
      const diff=interval(rows,c);
      const required=target==='moves'?Math.max(25,.05*summary[c]):target==='later'?.01:.05*summary[c];
      const positiveDevelopment=development.summary[c]>development.summary.candidate;
      result.tests[c]={...diff,required,positiveDevelopment,pass:positiveDevelopment&&diff.lower>0&&diff.gain>=required};
    }
    result.pass=Object.values(result.tests).every(t=>t.pass)&&!blocked.length&&!development.blocked.length;
  }
  return result;
}
