import assert from 'node:assert/strict';
import {distribution} from '../E282-rating-models/peers.mjs';

export const engines=['sf19','sf18'];
export function expand(original,rows){
  assert(rows.every(r=>r.source==='reference'));
  function compact(a){
    return a.map(r=>{
      const x={rating:r.rating};
      for(const e of engines){
        const q=r[e].quality;
        assert(Number.isFinite(q)&&q>=-1&&q<=0);
        x[e]=q;
      }
      return x;
    });
  }
  return {original:original.length,rows:[...compact(original),...compact(rows.filter(r=>r.rating<1000))]};
}
export function lookup({original,rows},engine){
  assert(original>=180&&original<=rows.length&&engines.includes(engine));
  const all=rows.map((r,i)=>({rating:r.rating,quality:r[engine],old:i<original})).sort((a,b)=>a.quality-b.quality);
  const old=all.filter(r=>r.old);
  const cache=new Map();
  function nearest(pool,y){
    const radius=pool.map(r=>Math.abs(r.rating-y)).sort((a,b)=>a-b)[179];
    return {radius,list:pool.filter(r=>Math.abs(r.rating-y)<=radius)};
  }
  function support(y){
    const a=nearest(old,y),f=Math.min(1,Math.max(0,(1000-y)/100));
    const b=f?nearest(all,y):a;
    if(b.list.length===a.list.length&&b.list.every((r,i)=>r===a.list[i]))
      return {a,base:a.list.map(()=>1),pool:a.list,weights:null,radius:a.radius};
    const pool=f===1?b.list:f===0?a.list:all.filter(r=>Math.abs(r.rating-y)<=(r.old?a.radius:b.radius));
    const weights=pool.map(r=>(r.old&&Math.abs(r.rating-y)<=a.radius?(1-f)/a.list.length:0)+
      (Math.abs(r.rating-y)<=b.radius?f/b.list.length:0));
    return {a,base:a.list.map(()=>1),pool,weights,radius:(1-f)*a.radius+f*b.radius};
  }
  return (y,q)=>{
    if(!cache.has(y))cache.set(y,support(y));
    const {a,base,pool,weights,radius}=cache.get(y);
    function summary(list,w,d){
      const x=distribution(list,w,q);
      return {...x,crps:100*x.crps,radius:d,n:list.length};
    }
    const local=summary(a.list,base,a.radius);
    return {local,expanded:weights===null?local:summary(pool,weights,radius)};
  };
}
