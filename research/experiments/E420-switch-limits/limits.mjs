import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {each,bands,near} from '../E386-order-scale/order.mjs';
import {band,sum} from '../E415-direction-costs/direction.mjs';
import {opportunity,objectives} from '../E418-switch-benefit/switch.mjs';

const beginners=bands.slice(0,2),middle=bands.slice(2,4);
const scales=['grid','raw'],project=s=>s==='grid'?display:x=>x;
const gain=(a,b,y)=>Math.abs(a-y)-Math.abs(b-y);
const meets=(v,t)=>v>0&&v+1e-8>=t;
const stepEnd=(rows,i)=>i===rows.length-1||rows[i].s!==rows[i+1].s;

export function ordered(data,key,objective){
  return data.map(r=>{
    const R=r[key],s=r.decision[key][objective],{H,y}=r;
    assert.equal(s!==null,opportunity(r,R));
    if(s!==null)assert(Number.isFinite(s)&&R>H&&display(R)>0);
    return {R,H,s,y,b:band(y)};
  }).filter(r=>r.s!==null).sort((a,b)=>b.s-a.s);
}

export function scan(rows,base){
  const delta=each(scales,()=>each(bands,()=>0));
  const counts=each(scales,()=>({further:0,tie:0}));
  let total=0,retained=0,averages=0,preserve=0,first=null,best=null,original=null;
  function check(n){
    total++;
    const out=each(scales,s=>{
      const g=base[s],d=delta[s];
      const by=each(bands,b=>g[b].start+d[b]/g[b].n);
      const group=(k,keys)=>g[k].start+sum(keys,b=>d[b])/g[k].n;
      const costs=middle.map(b=>d[b]/g[b].n);
      const weak=[...middle.map(b=>by[b]),by.upper,group('general',bands),
        group('under2000',bands.slice(0,5))].every(v=>v>=-1e-8);
      return {by,costs,...counts[s],weak,
        beginners:beginners.every(b=>meets(by[b],g[b].required)),
        rank:costs.every(v=>v>=-1e-8)};
    });
    const point={n,...out};
    if(n===0||rows[n-1].s>0)original=point;
    const every=k=>scales.every(s=>out[s][k]);
    if(every('rank')&&(!best||out.grid.by.lower>best.grid.by.lower))best=point;
    if(!every('beginners'))return;
    retained++;
    if(!first)first=point;
    if(!every('weak'))return;
    averages++;
    if(every('rank'))preserve++;
  }
  check(0);
  rows.forEach(({R,H,y,b},i)=>{
    for(const s of scales){
      const D=project(s);
      delta[s][b]+=gain(D(R),D(H),y);
      if(!middle.includes(b))continue;
      if(D(R)<=y)counts[s].further++;
      if(s==='grid'&&D(R)===display(y))counts[s].tie++;
    }
    if(stepEnd(rows,i))check(i+1);
  });
  return {total,retained,averages,preserve,first,best,original};
}

export function envelope(rows,scale){
  const D=project(scale),risk=rows.filter(r=>middle.includes(r.b)&&D(r.R)<=r.y);
  const items=rows.filter(r=>beginners.includes(r.b)).map(r=>{
    const limits=risk.filter(p=>p.s>=r.s).map(p=>{
      if(scale==='raw')return 0;
      const t=(p.R-display(p.R)+25)/(p.R-p.H);
      assert(t>=-1e-9&&t<=1+1e-9);
      return Math.min(1,Math.max(0,t)+1e-10);
    }).sort((a,b)=>a-b);
    return {...r,limits};
  });
  return {n:risk.length,items};
}

export function ceiling(items,scale,k,base){
  const D=project(scale);
  return each(beginners,b=>{
    const extra=sum(items.filter(r=>r.b===b),({R,H,y,limits})=>{
      const f=limits[k]??1,low=f===1?H:R-f*(R-H);
      const floor=scale==='grid'?display(low-1e-8):low;
      return gain(D(R),Math.min(D(R),Math.max(D(y),floor)),y);
    });
    return base[b].start+extra/base[b].n;
  });
}

function bound(rows,scale,base){
  const {n,items}=envelope(rows,scale);
  const at=k=>ceiling(items,scale,k,base);
  const enough=v=>beginners.every(b=>meets(v[b],base[b].required));
  let lo=0,hi=n+1;
  while(lo<hi){
    const mid=Math.floor((lo+hi)/2);
    if(enough(at(mid)))hi=mid;
    else lo=mid+1;
  }
  const minimum=lo<=n?lo:null;
  return {n,zero:at(0),minimum,before:lo?at(lo-1):null,
    relaxed:minimum===null?null:at(lo)};
}

// An f-level set of a monotone rule is a prefix. Optimizing each level
// separately also covers discontinuous weights and tied decision scores.
export function support(rows,target,base,bins=512){
  assert(Number.isInteger(bins)&&bins>0);
  const weights=[0,...Array.from({length:9},(_,i)=>2**(i-4))];
  const groups=[[middle[0]],[middle[1]],middle];
  const totals=groups.map(()=>weights.map(()=>0));
  const relevant=rows.filter(r=>r.b===target||middle.includes(r.b));
  const n=base[target].n,a=base.midLow.n,b=base.midHigh.n;
  const best=new Float64Array(groups.length*weights.length);
  for(let j=0;j<bins;j++){
    best.fill(0);
    let young=0,low=0,high=0;
    for(let i=0;i<relevant.length;i++){
      const r=relevant[i],d=r.R-r.H;
      const slope=r.R-d*j/bins>=r.y-1e-9?d:-d;
      if(r.b===target)young+=slope;
      else if(r.b==='midLow')low+=slope;
      else high+=slope;
      if(!stepEnd(relevant,i))continue;
      for(let m=0;m<3;m++){
        const rate=m===0?low/a:m===1?high/b:(low+high)/(a+b);
        for(let l=0;l<weights.length;l++){
          const index=m*weights.length+l;
          best[index]=Math.max(best[index],young/n+weights[l]*rate);
        }
      }
    }
    totals.forEach((v,m)=>weights.forEach((_,l)=>v[l]+=best[m*weights.length+l]/bins));
  }
  const bounds=totals.flatMap((v,m)=>v.map((sum,l)=>({bound:base[target].start+sum,
    multiplier:weights[l],group:groups[m]}))).sort((a,b)=>a.bound-b.bound);
  return {...bounds[0],bins,excluded:bounds[0].bound+1e-8<base[target].required};
}

export function report(data,prior){
  return each(['plain','pace'],key=>each(objectives,o=>{
    const rows=ordered(data,key,o),old=prior.results[key][o].scales;
    const base=each(scales,s=>each([...bands,'general','under2000'],b=>{
      const {fromB,fromR,n,required}=old[s].table[b];
      return {start:fromB.gain-fromR.gain,n,required};
    }));
    const thresholds=scan(rows,base);
    for(const s of scales){
      const actual=thresholds.original[s],table=old[s].table;
      assert.equal(thresholds.original.n,table.general.fromR.cuts);
      for(const b of bands)near(actual.by[b],table[b].fromB.gain);
      for(const k of ['further','tie'])assert.equal(actual[k],sum(middle,b=>table[b].fromR[k]??0));
    }
    return {base,thresholds,safety:each(scales,s=>bound(rows,s,base[s])),
      mean:each(beginners,b=>support(rows,b,base.raw))};
  }));
}
