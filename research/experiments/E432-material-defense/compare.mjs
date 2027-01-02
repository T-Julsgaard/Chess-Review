import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {each,bands,groups} from '../E386-order-scale/order.mjs';
import {digest} from '../E404-pace-risk/risk.mjs';
import {models} from '../E414-single-player-rank/scale.mjs';
import {band,change,sum} from '../E415-direction-costs/direction.mjs';
import {opportunity} from '../E418-switch-benefit/switch.mjs';
import {policy} from '../E418-switch-benefit/score.mjs';

const features=['effective','material','low','opportunities'];
const thresholds=[1,3,5];
export function combine(games){
  assert.equal(games.length,3);
  const counters=each(['tested','threats','afterCapture',...features],k=>sum(games,r=>r.defense[k]));
  const {tested,threats,afterCapture,opportunities,material,low,effective}=counters;
  assert(tested>=threats&&threats>=afterCapture&&threats>=opportunities);
  assert(opportunities>=material+low-effective&&Math.min(low,material)>=effective);
  return {...counters,games:games.filter(r=>r.defense.opportunities>0).length};
}
export function supported({def},n){
  return def.opportunities>=n&&(n===1||def.games>=2);
}

export function link(rows,key){
  const v=rows.map(({j,B,H,stats,[key]:R})=>({j,other:stats.other,strict:stats.strict,
    features:[display(R),display(B),display(H),stats.costly,stats.loss,stats.n]})).sort((a,b)=>a.j-b.j);
  assert.equal(v.length,new Set(v.map(r=>r.j)).size);
  const edges=[],limits=[100,100,100,3,1.5,30];
  for(let i=0;i<v.length;i++)for(let j=i+1;j<v.length;j++){
    const a=v[i],b=v[j];
    if(a.other!==b.other||a.strict!==b.strict)continue;
    let d=0;
    for(let k=0;k<limits.length;k++){
      const gap=Math.abs(a.features[k]-b.features[k])/limits[k];
      if(gap>1){d=Infinity;break;}
      d+=gap;
    }
    if(Number.isFinite(d))edges.push({a:a.j,b:b.j,d});
  }
  edges.sort((x,y)=>x.d-y.d||x.a-y.a||x.b-y.b);
  const used=new Set(),pairs=[];
  for(const {a,b} of edges){
    if(used.has(a)||used.has(b))continue;
    used.add(a);used.add(b);pairs.push([a,b]);
  }
  return pairs;
}

export function order(a,b,key){
  const gain=r=>change({B:r[key],y:r.y},r.H,true);
  const p=gain(a),q=gain(b),A=a.def,B=b.def;
  const outcome=Math.sign(p.gain-q.gain);
  const scores=each(features,k=>{
    const prediction=k==='opportunities'?A[k]-B[k]:B[k]*A.opportunities-A[k]*B.opportunities;
    return .5+.5*outcome*Math.sign(prediction);
  });
  return {opposite:(p.gain>0&&q.further)||(q.gain>0&&p.further),
    ...scores,difference:scores.effective-scores.low};
}

function interval(a){
  const n=a.length;
  if(!n)return null;
  let seed=432;
  const values=[];
  for(let i=0;i<5000;i++){
    let total=0;
    for(let j=0;j<n;j++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      total+=a[Math.floor(seed/4294967296*n)];
    }
    values.push(total/n);
  }
  values.sort((a,b)=>a-b);
  return {mean:sum(a,x=>x)/n,lower:values[125],upper:values[4874]};
}

function describe(data){
  return {n:data.length,ties:data.filter(x=>x.effective===.5).length,
    ...each([...features,'difference'],k=>interval(data.map(x=>x[k])))};
}

export function compare(held,key,n,prior){
  const eligible=held.filter(r=>opportunity(r,r[key]));
  const pool=eligible.filter(r=>supported(r,n));
  const links=link(pool,key);
  const byId=new Map(pool.map(r=>[r.j,r]));
  const values=links.map(([a,b])=>order(byId.get(a),byId.get(b),key));
  const full=describe(values),opposite=describe(values.filter(r=>r.opposite));
  const coverage=each([...bands,'general'],b=>{
    const keep=r=>groups[b].includes(band(r.y));
    const all=held.filter(keep),sub=pool.filter(keep),available=eligible.filter(keep);
    const switched=sub.filter(r=>policy(r,key,'protected')===r.H);
    const changes=switched.map(r=>change({B:r[key],y:r.y},r.H,true));
    const base=sum(all,r=>change(r,r[key],true).gain);
    const max=sum(sub,r=>Math.max(0,change({B:r[key],y:r.y},r.H,true).gain));
    const {n:players,required}=prior.grid.groups[b];
    assert.equal(all.length,players);
    return {players,eligible:available.length,supported:sub.length,
      count:available.filter(r=>r.def.opportunities>=n).length,
      repeated:available.filter(r=>r.def.games>=2).length,
      switched:switched.length,further:changes.filter(v=>v.further).length,
      required,maximum:(base+max)/players};
  });
  const reach=bands.slice(0,2).every(b=>coverage[b].maximum>=coverage[b].required);
  const pursue=key==='pace'&&n===3&&reach&&full.n>=100&&opposite.n>=50&&
    full.effective.lower>.5&&full.difference.lower>0;
  return {full,opposite,coverage,reach,pursue,hash:digest(links)};
}

export function report(held,prior){
  return each(models,key=>{
    const eligible=held.filter(r=>opportunity(r,r[key]));
    const totals=each(Object.keys(eligible[0].def),k=>sum(eligible,r=>r.def[k]));
    return {totals,panels:each(thresholds,n=>compare(held,key,n,prior))};
  });
}
