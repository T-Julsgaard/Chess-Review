import assert from 'node:assert/strict';
import {mean} from '../E282-rating-models/metrics.mjs';
import {distribution} from '../E282-rating-models/peers.mjs';
import {flag} from '../E288-performance-tails/measure.mjs';
import {lookup} from '../E290-beginner-peers/peers.mjs';
import {folds} from './folds.mjs';

export const grid=[.35,.65,1].flatMap(length=>[null,.25,.5].flatMap(legal=>
  [.5,1].map(amount=>({length,legal,amount}))));
export function pool(rows,e,fold){
  return rows.filter(r=>r.role==='train'?r.y<2500:r.role==='reference'&&r.y<1000&&r.fold!==fold)
    .map(r=>({old:r.role==='train',rating:r.y,quality:r[e].quality,
      length:r[e].stats.length,legal:r[e].stats.legal}));
}
// Sort once and select by binary search on integer rating differences.
// Preserve the E290 support, including all ties, for every query.
function index(rows){
  const byQuality=rows.slice().sort((a,b)=>a.quality-b.quality);
  const y=rows.map(r=>r.rating).sort((a,b)=>a-b);
  assert(y.length>=180&&y.every(Number.isInteger));
  function lower(v){
    let a=0,b=y.length;
    while(a<b){const m=(a+b)>>1;if(y[m]<v)a=m+1;else b=m}
    return a;
  }
  return rating=>{
    assert(Number.isInteger(rating));
    let lo=0,hi=Math.max(Math.abs(rating-y[0]),Math.abs(y.at(-1)-rating));
    while(lo<hi){
      const m=(lo+hi)>>1;
      if(lower(rating+m+1)-lower(rating-m)>=180)hi=m;
      else lo=m+1;
    }
    return byQuality.filter(r=>Math.abs(r.rating-rating)<=lo);
  };
}
export function local(peers,settings=grid){
  const old=index(peers.filter(p=>p.old)),expanded=index(peers);
  return (rating,{length,legal},q)=>{
    const a=old(rating),f=Math.max(0,Math.min(1,(1000-rating)/100));
    const b=f?expanded(rating):a;
    const list=f===1?b:f===0?a:[...new Set(a.concat(b))].sort((x,y)=>x.quality-y.quality);
    const previous=new Set(a),added=new Set(b);
    const score=w=>{
      const v=distribution(list,w,q);
      return {...v,crps:100*v.crps};
    };
    if(!f)return Array(settings.length+1).fill(score(a.map(()=>1)));
    return [null,...settings].map(s=>{
      const w=list.map(r=>{
        if(!added.has(r))return 0;
        if(!s)return 1;
        const z=((length-r.length)/s.length)**2+(s.legal?((legal-r.legal)/s.legal)**2:0);
        return Math.exp(-.5*Math.min(50,z));
      });
      const total=w.reduce((x,y)=>x+y,0),alpha=s?.amount??1;
      return score(w.map((x,i)=>(previous.has(list[i])?(1-f)/a.length:0)+
        (x?f*(alpha*x/total+(1-alpha)/b.length):0)));
    });
  };
}
function summary(a,i){
  const current=a.map(r=>r.v[i]);
  const top=mean(current.map(x=>Number(flag(x.rank)===1))),bottom=mean(current.map(x=>Number(flag(x.rank)===-1)));
  const crps=mean(current.map(x=>x.crps)),base=mean(a.map(r=>r.v[0].crps)),gain=base-crps;
  const blocks=[...Map.groupBy(a,r=>r.game).values()];
  const u=blocks.map(g=>g.reduce((s,r)=>s+r.v[0].crps-r.v[i].crps-gain,0)*blocks.length/a.length);
  const sd=Math.sqrt(u.reduce((s,v)=>s+v*v,0)/(u.length-1));
  return {top,bottom,error:Math.abs(top-.2)+Math.abs(bottom-.2),crps,relative:gain/base,
    minimum:Math.min(...current.map(x=>x.effective)),sd,
    projectedGames:i?Math.ceil(((2.242+.842)*sd/(.01*base))**2):null};
}
export function evaluate(rows,e){
  const results=[];
  let unchanged=0;
  for(const fold of [null,...folds]){
    const target=rows.filter(r=>r.y<2500&&(fold===null?r.role==='validation':r.role==='reference'&&r.fold===fold));
    const peers=pool(rows,e,fold),score=local(peers);
    const control=lookup({original:peers.filter(r=>r.old).length,
      rows:peers.map(p=>({rating:p.rating,[e]:p.quality}))},e);
    for(const r of target){
      const v=score(r.y,r[e].stats,r[e].quality),base=control(r.y,r[e].quality).expanded;
      for(const k of ['rank','crps','effective'])assert(Math.abs(v[0][k]-base[k])<1e-8);
      if(r.y>=1000){
        assert(v.every(x=>x.rank===base.rank&&x.crps===base.crps));
        unchanged++;
      }else results.push({role:r.role,y:r.y,game:r.game,v});
    }
  }
  assert.equal(unchanged+results.length,rows.filter(r=>r.y<2500&&r.role!=='train').length);
  const groups={below:results.filter(r=>r.y<800),lower:results.filter(r=>r.y>=800),
    validation:results.filter(r=>r.role==='validation'),all:results};
  const [base,...alternatives]=[null,...grid].map((setting,i)=>({setting,...Object.fromEntries(
    Object.entries(groups).map(([k,a])=>[k,summary(a,i)]))}));
  for(const x of alternatives)x.pass=x.all.relative>=.01&&x.validation.relative>=0&&x.all.minimum>=30&&
    ['below','lower'].every(k=>x[k].relative>=0&&x[k].error<=base[k].error+1e-12);
  return {unchanged,base,alternatives:alternatives.sort((a,b)=>b.all.relative-a.all.relative)};
}
