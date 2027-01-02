import assert from 'node:assert/strict';
import {hash,json} from '../E281-paired-accuracy/panel.mjs';
import {display} from '../E285-engine-performance/performance.mjs';
import {bands,groups,each,paired,near} from '../E386-order-scale/order.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {band,metrics,sum} from '../E415-direction-costs/direction.mjs';
import {checks} from '../E418-switch-benefit/score.mjs';
import {nested,extract} from '../E493-step-benefit/steps.mjs';
import {fit,decompose} from '../E497-joint-steps/joint.mjs';
import {learn,options,target,choose,reassign,report as previous} from '../E499-band-cost/cost.mjs';

const keys=['plain','pace'],rules=['local','neutral','rank','unit'];
const sq=x=>x*x;
const order=(a,b)=>a.d-b.d||a.t.i-b.t.i;
const distance=(q,t,rank)=>sq(q.R-t.R)+(rank?0:sq(q.B-t.B)+sq(q.H-t.H));

export function training(rows,k){
  const pool=rows.filter(t=>t.clock&&t.fold!==k);
  const sizes=each(bands,b=>pool.filter(r=>band(r.y)===b).length);
  assert(Object.values(sizes).every(n=>n>0));
  const table=pool.map(t=>({...t,weight:.5+pool.length/(12*sizes[band(t.y)])}));
  assert(new Set(table.map(t=>t.i)).size===table.length);
  return table.sort((a,b)=>a.R-b.R||a.i-b.i);
}

export function nearest(table,q,rank=false,n=128){
  assert(Number.isInteger(n)&&n>0&&n<=table.length);
  let lo=0,hi=table.length;
  while(lo<hi){
    const mid=(lo+hi)>>1;
    if(table[mid].R<q.R)lo=mid+1;else hi=mid;
  }
  let left=lo-1,right=lo;
  const kept=[];
  while(left>=0||right<table.length){
    const a=left>=0?sq(table[left].R-q.R):Infinity;
    const b=right<table.length?sq(table[right].R-q.R):Infinity;
    if(kept.length===n&&Math.min(a,b)>kept[n-1].d)break;
    const t=table[a<=b?left--:right++],d=distance(q,t,rank);
    if(kept.length===n&&d>kept[n-1].d)continue;
    const candidate={d,t};
    let low=0,high=kept.length;
    while(low<high){
      const mid=(low+high)>>1;
      if(order(kept[mid],candidate)<0)low=mid+1;else high=mid;
    }
    if(low<n){
      kept.splice(low,0,candidate);
      if(kept.length>n)kept.pop();
    }
  }
  assert.equal(kept.length,n);
  assert(kept.every(v=>Number.isFinite(v.d)&&v.t.fold!==q.fold&&v.t.i!==q.i));
  return kept;
}

export function fullSort(table,q,rank=false,n=128){
  return table.map(t=>({t,d:distance(q,t,rank)})).sort(order).slice(0,n);
}

export function forecast(q,neighbors,rule){
  const actions=[...options(q,'up'),...options(q,'down')];
  const weights=neighbors.map(({t})=>rule==='unit'?1:t.weight);
  const total=sum(weights,w=>w);
  assert(total>0&&weights.every(w=>w>0));
  const trials=neighbors.map(({t})=>({R:q.R,y:t.y}));
  return choose(q,actions,a=>{
    let s=0;
    for(let i=0;i<trials.length;i++)s+=weights[i]*target(trials[i],a,rule);
    return s/total;
  }).value;
}

function resolve(t,table,verify){
  const all=nearest(table,t),rank=nearest(table,t,true);
  if(verify){
    assert.deepEqual(all,fullSort(table,t));
    assert.deepEqual(rank,fullSort(table,t,true));
    const masked={...t,y:-1};
    assert.deepEqual(nearest(table,masked),all);
    assert.deepEqual(nearest(table,masked,true),rank);
  }
  const values=each(rules,k=>{
    const candidates=k==='rank'?rank:all;
    const value=forecast(t,candidates,k);
    assert.equal(value,forecast({...t,y:-1},candidates,k));
    return value;
  });
  const w=sum(all,r=>r.t.weight);
  return {values,radius:Math.sqrt(all.at(-1).d),effective:w*w/sum(all,r=>sq(r.t.weight)),
    beginners:all.filter(v=>v.t.y<1000).length/all.length};
}

function localPredictions(archive,baseline){
  const out=each(keys,()=>[]),proof=[];
  for(let k=0;k<5;k++){
    const tables=each(keys,key=>training(archive.held.map((_,i)=>extract(archive,i,key,k)),k));
    for(const key of keys){
      const test=baseline[key].filter(t=>t.fold===k);
      for(const [j,t] of test.entries()){
        const use=t.clock?key:'plain';
        const v=resolve(t,tables[use],j<2);
        out[key].push({...t,...v,P:t.values.cost});
      }
    }
    proof.push({k,...each(keys,key=>({n:tables[key].length,hash:digest(tables[key])}))});
  }
  for(const key of keys){
    out[key].sort((a,b)=>a.i-b.i);
    assert.equal(out[key].length,archive.held.length);
    assert(out[key].every((r,i)=>r.i===i));
  }
  out.pace.forEach((r,i)=>{if(!r.clock)assert.deepEqual(r.values,out.plain[i].values);});
  return {out,proof};
}

function score(rows,key,arm,prior,base){
  const values=rows.map(t=>({...t,value:t.values[arm]}));
  return each(['grid','raw'],s=>{
    const grid=s==='grid';
    const table=each(Object.keys(groups),g=>{
      const set=values.filter(t=>groups[g].includes(band(t.y)));
      const {required,n}=prior[s].groups[g];
      assert.equal(n,set.length);
      const fromB=metrics(set,'value','full',grid);
      const fromR=metrics(set.map(t=>({...t,B:t.R})),'value','full',grid);
      const fromP=metrics(set.map(t=>({...t,B:t.P})),'value','full',grid);
      const d=decompose(set,grid);
      near(d.up.gain+d.down.gain,fromR.gain);
      near(fromB.gain-base.analysis[key].variants.cost[s].table[g].fromB.gain,fromP.gain);
      assert.equal(d.inherited+d.added,fromB.further);
      assert.equal(d.inherited+d.removed,prior[s].groups[g].changes[key].full.further);
      return {n,required,fromB,fromR,fromP,d};
    });
    return {table,checks:checks(table)};
  });
}

export function report(archive,prior,base,original,combined,penalty){
  const ref=previous(archive,prior,base,original,combined);
  assert.equal(hash(json(ref)),penalty);
  const earlier=nested(archive),joint=fit(archive,earlier.out);
  const costs=learn(archive,joint.out);
  assert.equal(digest(costs.out),ref.forecasts);
  assert.deepEqual(costs.proof,ref.proof);
  const {out,proof}=localPredictions(archive,costs.out);
  const analysis=each(keys,key=>{
    const rows=out[key];
    const variants=each(rules,k=>score(rows,key,k,prior,ref));
    const matched=each(['local','neutral'],k=>reassign(rows,k));
    for(const [k,v] of Object.entries(matched))for(const [g,t] of Object.entries(v)){
      const m=variants[k].grid.table[g].fromR;
      near(t.actual,m.gain);assert.equal(t.changed,m.changed);
    }
    const C=rows.map(t=>display(t.P)),R=rows.map(t=>display(t.values.local));
    const limits=paired({C,R,O:R,S:C},rows.map(t=>t.y));
    const intervals=each(Object.keys(groups),g=>{
      near(limits[g].total.mean,variants.local.grid.table[g].fromP.gain);
      return limits[g].total;
    });
    const neighborhoods=each([...bands,'general'],g=>{
      const set=rows.filter(t=>g==='general'||band(t.y)===g);
      return each(['radius','effective','beginners'],z=>sum(set,t=>t[z])/set.length);
    });
    const pass=!ref.sparse.length&&Object.values(variants.local).every(({checks:c})=>
      c.averages&&!c.worseThanRank.length&&!c.unsafe.length);
    return {variants,matched,intervals,neighborhoods,pass};
  });
  return {proof,forecasts:digest(out),analysis,sparse:ref.sparse};
}
