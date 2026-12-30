import assert from 'node:assert/strict';

export const predictKeys=['shipped','plain','strength'];
export const engines=['sf19','sf18'];
const bucket=v=>v<1200?0:v<1600?1:v<2000?2:3;
const avg=a=>a.length?a.reduce((t,v)=>t+v,0)/a.length:null;
const group=(keys,f)=>Object.fromEntries(keys.map(k=>[k,f(k)]));

export function radius(a){
  assert(a.length>=100&&a.every(x=>Number.isFinite(x)&&x>=0));
  const k=Math.ceil(9*(a.length+1)/10);
  return a.slice().sort((x,y)=>x-y)[k-1];
}
export function fit(rows){
  return group(engines,e=>group(predictKeys,k=>{
    const distance=x=>Math.abs(x[e][k]-x.rating);
    const global=radius(rows.map(distance));
    const bands=Array.from({length:4},(_,i)=>{
      const a=rows.filter(x=>bucket(x[e][k])===i);
      const n=a.length;
      return {n,value:n<100?global:radius(a.map(distance)),fallback:n<100};
    });
    return {n:rows.length,global,bands};
  }));
}

export function check(rows,model){
  return group(engines,e=>group(predictKeys,k=>{
    const f=model[e][k];
    const d=rows.map(x=>x[e][k]-x.rating);
    const base=rows.map(x=>x[e].shipped-x.rating);
    const low=base.filter(v=>v<=0).length;
    const worseLow=d.filter((v,i)=>base[i]<=0&&v<base[i]).length;
    const crosses=d.filter((v,i)=>base[i]>0&&v<0).length;
    const errors=d.map(Math.abs);
    const above=d.filter(v=>v>=300).length,below=d.filter(v=>v<=-300).length;
    const summary={n:d.length,mae:avg(errors),bias:avg(d),above,below,low,worseLow,crosses,
      harm:d.filter((v,i)=>Math.abs(v)>Math.abs(base[i])).length};
    for(const key of ['global','local']){
      const radii=rows.map(x=>key==='global'?f.global:f.bands[bucket(x[e][k])].value);
      const tooLow=d.filter((v,i)=>v < -radii[i]).length;
      const tooHigh=d.filter((v,i)=>v > radii[i]).length;
      const covered=d.length-tooLow-tooHigh;
      summary[key]={covered,tooLow,tooHigh,coverage:d.length?covered/d.length:null,
        width:avg(radii.map(x=>2*x))};
    }
    return summary;
  }));
}
export function gate(groups){
  const required=['general','below','lower','midLow','midHigh'];
  return group(engines,e=>group(predictKeys,k=>{
    const decisions=group(['global','local'],name=>{
      const sparse=[],miss=[],wide=[];
      for(const [band,g] of Object.entries(groups)){
        const v=g.strength[e][k];
        if(v.n<100&&required.includes(band))sparse.push(band);
        if(v.n>=100&&required.includes(band)&&v[name].coverage<.85)miss.push(band);
        if(v.n>0&&v[name].width>800)wide.push(band);
      }
      return {sparse,miss,wide,status:miss.length||wide.length?'fail':sparse.length?'unresolved':'pass'};
    });
    return {...decisions,alreadyLow:groups.all.strength[e][k].worseLow};
  }));
}

export function warning(group,n){
  const r=group.evidence.sf19.warn.long;
  const total=r.comparable;
  if(!total)return {status:'unresolved',total};
  const p=r.up100/total,z=1.959963984540054;
  const divisor=1+z*z/total,center=(p+z*z/(2*total))/divisor;
  const half=z*Math.sqrt((p*(1-p)+z*z/(4*total))/total)/divisor;
  return {total,p,lower:Math.max(0,center-half),upper:Math.min(1,center+half),
    median:r.median,cross:r.crossed/total,
    status:total<n?'unresolved':p>=.90&&r.median>=150&&r.crossed/total>=.2?'pass':'fail'};
}
