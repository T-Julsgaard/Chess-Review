import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {each,bands,near} from '../E386-order-scale/order.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {models} from '../E414-single-player-rank/scale.mjs';
import {sum} from '../E415-direction-costs/direction.mjs';
import {policy} from '../E418-switch-benefit/score.mjs';
import {checks} from '../E422-upward-repairs/repair.mjs';
import {table} from '../E423-joint-restoration/evaluate.mjs';
import {partition} from '../E425-score-conflicts/conflict.mjs';

const signals=['R','B','H','M','mean'];
const mean=a=>a.length?sum(a,v=>v)/a.length:null;
const gain=(r,D)=>Math.abs(D(r.S)-r.y)-Math.abs(D(r.U)-r.y);
export function observation(r,key,i){
  const B=r.B,R=r[key],M=r.median,H=r.H,S=policy(r,key,'protected'),U=Math.max(B,R);
  const raw={B,R,H,M},delta=each(Object.keys(raw),k=>raw[k]-display(raw[k]));
  delta.mean=mean(Object.values(delta));
  const match=each(Object.keys(raw),k=>display(raw[k]));
  return {i,B,R,S,U,fold:r.fold,pick:S<R,delta,match,order:digest('E426:'+i)};
}

export function cells(rows,strict){
  const keys=['fold','pick','B','R','H'];
  if(strict)keys.push('M');
  const eligible=rows.filter(r=>display(r.S)<display(r.U));
  const sets=partition(eligible.map(({match,fold,pick,i})=>({...match,fold,pick,i})),keys);
  return sets.map(a=>a.map(({i})=>rows[i]).sort((a,b)=>a.order<b.order?-1:a.order>b.order?1:0));
}

export function pairs(groups,single){
  const out=[];
  for(const a of groups){
    for(let i=0;i<a.length;i+=single?2:1){
      const end=single?Math.min(a.length,i+2):a.length;
      for(let j=i+1;j<end;j++){
        assert.equal(a[i].fold,a[j].fold);
        for(const k of ['S','U'])assert.equal(display(a[i][k]),display(a[j][k]));
        out.push([a[i],a[j]]);
      }
    }
  }
  if(single)assert.equal(new Set(out.flat().map(r=>r.i)).size,2*out.length);
  return out;
}

export function allocation(a,b,k){
  const x=gain(a,display),y=gain(b,display);
  const sign=Math.sign(a.delta[k]-b.delta[k]),p=(1+sign)/2;
  const expected=(x+y)/2,value=p*x+(1-p)*y;
  const harm=p*Number(x<0)+(1-p)*Number(y<0);
  return {order:a.y===b.y?null:(1+sign*Math.sign(a.y-b.y))/2,
    choice:x*y<0?(1+sign*Math.sign(x-y))/2:null,
    value,expected,extra:value-expected,best:Math.max(x,y),
    harm,randomHarm:(Number(x<0)+Number(y<0))/2};
}

export function interval(values,reps=5000){
  const n=values.length;
  if(n<2)return {n,mean:mean(values),lower:null,upper:null};
  let seed=426;
  const draws=[];
  for(let t=0;t<reps;t++){
    let total=0;
    for(let j=0;j<n;j++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      total+=values[Math.floor(seed/4294967296*n)];
    }
    draws.push(total/n);
  }
  draws.sort((a,b)=>a-b);
  const q=Math.floor(.025*reps);
  return {n,mean:mean(values),lower:draws[q],upper:draws[reps-q-1]};
}

function score(list,single){
  const fingerprint=digest(list.map(([a,b])=>[a.i,b.i]));
  return {n:list.length,people:new Set(list.flat().map(r=>r.i)).size,fingerprint,
    signals:each(signals,k=>{
      const points=list.map(([a,b])=>allocation(a,b,k));
      const estimate=field=>{
        const values=points.map(p=>p[field]).filter(v=>v!==null);
        return single?interval(values):{mean:mean(values),n:values.length};
      };
      const order=estimate('order'),choice=estimate('choice'),extra=estimate('extra');
      const stats=each(['value','expected','best','harm','randomHarm'],f=>mean(points.map(p=>p[f])));
      if(points.length)near(stats.value-stats.expected,extra.mean);
      return {order,choice,extra,...stats,
        evidence:single&&order.lower>.5&&choice.lower>.5&&extra.lower>0};
    })};
}

export function permutation(groups,k,D){
  let n=0,raised=0,total=0,harm=0,expected=0,randomHarm=0,mixed=0;
  for(const cell of groups){
    const changed=cell.filter(r=>r.delta[k]>0),p=changed.length/cell.length;
    n+=cell.length;raised+=changed.length;
    if(p>0&&p<1)mixed+=cell.length;
    for(const r of cell){
      const g=gain(r,D);
      expected+=p*g;randomHarm+=p*Number(g<0);
      if(r.delta[k]>0){total+=g;harm+=Number(g<0);}
    }
  }
  return {n,raised,total,harm,expected,randomHarm,mixed,extra:total-expected};
}

function direct(rows,groups,k,prior){
  const chosen=rows.map(r=>({...r,v:display(r.S)<display(r.U)&&r.delta[k]>0?r.U:r.S}));
  const scales=each(['grid','raw'],s=>{
    const t=table(chosen,s,prior[s]);
    const control=permutation(groups,k,s==='grid'?display:x=>x);
    near(control.total/rows.length,t.general.S.gain);
    assert.equal(control.harm,t.general.S.newHarm);
    assert.equal(control.raised,t.general.raised);
    return {t,control};
  });
  const gates=each(['grid','raw'],s=>each(Object.keys(scales[s].t),b=>{
    const {n,required,B,R}=scales[s].t[b];
    return {n,required,B:B.gain*n,R:R.gain*n,furtherB:B.further,furtherR:R.further,tieB:B.tie,tieR:R.tie};
  }));
  const c=checks(gates),sparse=bands.filter(b=>gates.grid[b].n<100);
  return {scales,checks:c,sparse,passed:c.feasible&&!sparse.length};
}

export function report(held,baseline){
  return each(models,key=>{
    const clean=held.map((r,i)=>observation(r,key,i));
    const rows=clean.map((r,i)=>({...r,y:held[i].y}));
    const comparisons=each(['strict','broad'],kind=>{
      const sets=cells(rows,kind==='strict');
      const disjoint=score(pairs(sets,true),true);
      assert.equal(disjoint.fingerprint,digest(pairs(cells(clean,kind==='strict'),true).map(([a,b])=>[a.i,b.i])));
      return {cells:sets.length,eligible:sum(sets,a=>a.length),
        disjoint,all:score(pairs(sets,false),false)};
    });
    const strict=cells(rows,true),prior=baseline.results[key].protected.scales;
    return {comparisons,policies:each(signals,k=>direct(rows,strict,k,prior))};
  });
}
