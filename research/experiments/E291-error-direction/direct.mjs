import assert from 'node:assert/strict';
import {mean} from '../E282-rating-models/metrics.mjs';
import {folds} from './folds.mjs';
import {screen} from './direction.mjs';

const clip=(x,l=-1,h=1)=>Math.max(l,Math.min(h,x));
const band=y=>y<800?0:y<1000?1:y<1400?2:y<1800?3:4;
export function design({plain,prior,stats},board,style,risk,habits){
  const gate=clip((1900-plain)/350,0,1);
  const x=clip((plain-1300)/450),b=clip((board-plain)/400);
  const p=clip((prior-plain)/400),s=clip((style-plain)/400);
  const q=clip((risk-.1)*3),a=clip((board-1100)/350);
  return [1,x,x*x,b,p,s,q,a,q*a,b*x,p*x,s*x,q*x,q*q,
    clip((stats.cpMean-2)/2),clip((stats.top-.4)*3),clip((stats.length-3.5)*2),
    clip((habits.undefended-2)/2),clip((habits.development-.35)*4),
    clip(habits.later_exposed*10),clip(habits.miss*10)].map(v=>gate*v);
}
function input(r,e){
  return design(r[e],r.board,r.style.value,r.risk,r.habits);
}
const dot=(a,b)=>{let x=0;for(let i=0;i<a.length;i++)x+=a[i]*b[i];return x};
export function apply({plain,base},shift){
  const d=clip(shift,-200,200);
  return {value:Math.max(400,base+d),hidden:Math.max(400,plain+d)};
}
export function fit(rows,e,{weights,penalty,reg}){
  assert(rows.every(r=>['train','reference'].includes(r.role)));
  const groups=Array.from({length:5},()=>[]);
  for(const r of rows){
    const x=input(r,e),d=r[e].plain-r.y;
    assert(x.every(Number.isFinite));
    groups[band(r.y)].push({x,d,start:Math.sqrt(d*d+40**2)});
  }
  assert(groups.every(a=>a.length));
  const w=new Float64Array(groups[0][0].x.length);
  const gradient=new Float64Array(w.length),total=new Float64Array(w.length);
  for(let iter=0;iter<100;iter++){
    total.fill(0);
    for(const [j,g] of groups.entries()){
      gradient.fill(0);
      let excess=0;
      for(const {x,d,start} of g){
        const error=d+dot(w,x),norm=Math.sqrt(error*error+40**2),slope=error/norm;
        excess+=norm-start;
        for(let i=0;i<w.length;i++)gradient[i]+=slope*x[i];
      }
      const weight=weights?weights[j]:g.length/rows.length;
      const harm=(j===2||j===3)?penalty*clip(excess/g.length/10,0,1):0;
      for(let i=0;i<w.length;i++)total[i]+=(weight+harm)*gradient[i]/g.length;
    }
    const step=18/(1+iter/30);
    for(let i=0;i<w.length;i++)w[i]-=step*(total[i]+reg*w[i]);
  }
  assert(w.every(Number.isFinite));
  return [...w];
}
function compare(rows,e,shifts){
  const out={};
  for(const [k,f] of Object.entries({
    beginner:r=>r.y<800,lower:r=>band(r.y)===1,midLow:r=>r.role==='validation'&&band(r.y)===2,
    midHigh:r=>r.role==='validation'&&band(r.y)===3,upper:r=>r.role==='validation'&&band(r.y)===4,
    middle:r=>r.role==='validation'&&r.y>=1000&&r.y<1800,ordinary:r=>r.role==='validation',
    typicalBelow:r=>r.role==='validation'&&r.y<800,typicalLower:r=>r.role==='validation'&&band(r.y)===1
  })){
    const a=rows.flatMap((r,i)=>f(r)?[{y:r.y,base:r[e].base,...(shifts?apply(r[e],shifts[i]):
      {value:r[e].base,hidden:r[e].plain})}]:[]);
    out[k]={n:a.length,mae:mean(a.map(r=>Math.abs(r.value-r.y))),hidden:mean(a.map(r=>Math.abs(r.hidden-r.y))),
      bias:mean(a.map(r=>r.value-r.y)),low:mean(a.map(r=>Number(r.value<800))),
      changed:mean(a.map(r=>Number(r.value!==r.base)))};
  }
  return out;
}
export function evaluate(rows,e){
  const train=rows.filter(r=>r.role==='train'),extra=rows.filter(r=>r.role==='reference');
  const dev=rows.filter(r=>r.role!=='train'&&r.y<2500);
  const base=compare(dev,e,null),alternatives=[];
  for(const weights of [null,[.1,.1,.35,.35,.1],[.2,.1,.3,.3,.1],[.35,.1,.25,.25,.05]])
    for(const penalty of [0,.5])
      for(const reg of [.0005,.003]){
        const settings={weights,penalty,reg};
        const full=fit(train.concat(extra),e,settings);
        const held=folds.map(f=>fit(train.concat(extra.filter(r=>r.fold!==f)),e,settings));
        const shifts=dev.map(r=>dot(r.role==='reference'?held[r.fold]:full,input(r,e)));
        for(const scale of [.25,.5,1,1.5]){
          const stats=compare(dev,e,shifts.map(v=>scale*v));
          alternatives.push({settings:{...settings,scale},stats,...screen(base,stats)});
        }
      }
  return {base,alternatives:alternatives.sort((a,b)=>b.gain.beginner-a.gain.beginner)};
}
