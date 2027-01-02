import assert from 'node:assert/strict';
import {each,bands,near} from '../E386-order-scale/order.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {band,sum} from '../E415-direction-costs/direction.mjs';
import {solve,predict} from '../E418-switch-benefit/weighted.mjs';
import {extract} from '../E493-step-benefit/steps.mjs';
import {columns,first,gain,interval,allocate} from '../E501-fixed-action/compare.mjs';

const keys=['plain','pace'],scales=['grid','raw'];
const count=(rows,f)=>sum(rows,t=>Number(f(t)));

export function safe(t,v){
  assert(v<t.R);
  const a=gain(t,v,true),b=gain(t,v,false);
  assert.equal(a.start-a.end,50);
  return !a.further&&!a.tie&&!b.further&&a.gain>=0&&b.gain>=0;
}

export function inputs(data,t,v,mode){
  return [...columns(data[t.i],t,mode),t.R-v];
}

function fit(data,pool,mode){
  const train=pool.map(({t,v})=>({target:Number(safe(t,v)),weight:1,x:inputs(data,t,v,mode)}));
  const model=solve(train,train[0].x.length);
  return {model,proof:{n:train.length,safe:sum(train,r=>r.target),input:digest(train),model:digest(model)}};
}

export function decide(p,cost=2){
  assert(p>=0&&p<=1);
  return p>cost/(1+cost);
}

export function forecasts(data,archive,prior){
  const proof=[],out=each(keys,()=>[]);
  for(let k=0;k<5;k++){
    const inputsByKey=each(keys,key=>data.map((_,i)=>{
      const t=extract(archive,i,key,k);
      return {t,v:first(t,'down')};
    }).filter(e=>e.v!==null));
    const fits={};
    for(const key of keys){
      const pool=inputsByKey[key].filter(({t})=>t.fold!==k&&t.clock);
      fits[key]=each(key==='pace'?['summary','clock']:['summary'],mode=>fit(data,pool,mode));
    }
    proof.push({k,...each(keys,key=>each(Object.keys(fits[key]),m=>fits[key][m].proof))});
    const copy=JSON.parse(JSON.stringify(fits));
    for(const key of keys){
      const held=inputsByKey[key].filter(({t})=>t.fold===k);
      for(const [j,{t,v}] of held.entries()){
        const use=t.clock?key:'plain';
        const scores=(x,f)=>each(Object.keys(f[use]),m=>{
          const p=predict(f[use][m].model,inputs(data,x,v,m));
          assert(Number.isFinite(p));
          return Math.max(0,Math.min(1,p));
        });
        const a=scores(t,fits);
        assert.deepEqual(a,scores({...t,y:held[held.length-1-j].t.y},copy));
        out[key].push({...t,v,p:a.clock??a.summary,simple:a.summary});
      }
    }
  }
  for(const key of keys){
    out[key].sort((a,b)=>a.i-b.i);
    assert.deepEqual(out[key].map(({p,simple,...t})=>{
      assert(p>=0&&p<=1&&simple>=0&&simple<=1);
      return t;
    }),prior[key].map(({pred,cost,...t})=>{
      assert(pred&&typeof cost==='boolean');
      return t;
    }));
  }
  assert.deepEqual(out.plain.filter(t=>!t.clock),out.pace.filter(t=>!t.clock));
  return {proof,out};
}

export function prepare(rows,prior,key){
  const names=key==='pace'?['summary','clock','simple']:['summary'];
  const candidates=rows.map((t,i)=>({...t,cost:decide(t.p),pred:{...prior[i].pred,simple:t.simple}}));
  const {chosen,counts}=allocate(candidates,names);
  const enriched=rows.map((t,i)=>{
    const {cost,...matched}=chosen.get(t.i);
    return {...t,safe:safe(t,t.v),grid:gain(t,t.v,true),raw:gain(t,t.v,false),
      use:{original:prior[i].cost,strict:cost,equal:decide(t.p,1),...matched}};
  });
  const all=['original','strict','equal',...names];
  for(const name of names)assert.equal(count(enriched,t=>t.use[name]),count(enriched,t=>t.use.strict));
  return {counts,enriched,all,names};
}

const value=(t,k,s)=>t.use[k]?t[s].gain:0;
function table(rows,all,names){
  const n=rows.length;
  if(!n)return {n};
  const policies=each(all,k=>{
    const chosen=rows.filter(t=>t.use[k]),cuts=chosen.length,kept=rows.filter(t=>!t.use[k]);
    const v=each(scales,s=>({
      gain:sum(chosen,t=>t[s].gain)/n,
      better:count(chosen,t=>t[s].gain>0),worse:count(chosen,t=>t[s].gain<0),
      further:count(chosen,t=>t[s].further),tie:count(chosen,t=>t[s].tie),
      dropped:sum(kept,t=>t.use.original?t[s].gain:0)/n,
      added:sum(chosen,t=>t.use.original?0:t[s].gain)/n
    }));
    return {cuts,unsafe:count(chosen,t=>!t.safe),missed:count(kept,t=>t.safe),
      predicted:cuts?sum(chosen,t=>t.p)/cuts:null,...v};
  });
  const paired=each(['original',...names],k=>each(scales,s=>{
    const d=interval(rows,t=>value(t,'strict',s)-value(t,k,s));
    near(d.mean,policies.strict[s].gain-policies[k][s].gain);
    return d;
  }));
  for(const k of all)for(const s of scales){
    const t=policies[k][s];
    near(t.gain,policies.original[s].gain+t.added-t.dropped);
  }
  return {n,safe:count(rows,t=>t.safe),brier:sum(rows,t=>(t.p-Number(t.safe))**2)/n,policies,paired};
}

export function report(data,archive,prior,previous){
  const {out,proof}=forecasts(data,archive,prior);
  const analysis=each(keys,key=>{
    const {counts,enriched,all,names}=prepare(out[key],prior[key],key);
    const groups=each(['general',...bands],b=>{
      const rows=b==='general'?enriched:enriched.filter(t=>band(t.y)===b);
      const r=table(rows,all,names),m=previous.analysis[key].groups[b];
      assert.equal(r.n,m.n);
      if(r.n)for(const s of scales){
        const original=r.policies.original,ref=m.models.cost[s];
        assert.equal(original.cuts,ref.n);
        near(original[s].gain,ref.gain);
        for(const z of ['better','worse','further','tie'])assert.equal(original[s][z],ref[z]);
      }
      return r;
    });
    const pass=groups.general.policies.strict.unsafe===0&&scales.every(s=>
      ['below','lower'].every(b=>groups[b].policies.strict[s].gain>=groups[b].policies.original[s].gain)&&
      ['midLow','midHigh'].every(b=>groups[b].policies.strict[s].gain>=0))&&
      names.every(k=>groups.general.paired[k].grid.lo>0);
    return {counts,groups,pass};
  });
  return {proof,forecasts:digest(out),analysis};
}
