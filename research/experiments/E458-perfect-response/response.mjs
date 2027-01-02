import assert from 'node:assert/strict';
import {contextPeers,contextualRating,ratingGameQuality} from '../../../lib/public-scoring.js';
import {display,route} from '../E285-engine-performance/performance.mjs';
import {soften} from '../E313-narrow-peers/model.mjs';
import {game} from '../E315-moves-recognition/model.mjs';
import {qualities} from '../E330-peer-quality/quality.mjs';
import {headers} from '../E340-peer-perfect/metrics.mjs';
import {get,pair,compact,each} from '../E391-terminal-choice/choice.mjs';
import {soleLoss} from '../E391-terminal-choice/metrics.mjs';
import {quality,segments} from '../E454-paired-loss/fit.mjs';
import {percentile} from '../E454-paired-loss/compare.mjs';

const curves=['rms','learned'],arms=['original','near','miss'];
const controls=['shipped','direct','rmsQuality','learnedQuality','rmsRank','learnedRank'];
const methods=['current','routed',...curves];
const count=(rows,f)=>rows.filter(f).length;
const rating=raw=>({raw,shown:display(raw)});
export function stats(values){
  const v=values.filter(Number.isFinite).sort((a,b)=>a-b),n=v.length;
  return {n,missing:values.length-n,min:v[0]??null,max:v.at(-1)??null,
    median:n?(v[Math.floor((n-1)/2)]+v[Math.floor(n/2)])/2:null};
}
export function contrast(pairs){
  const valid=pairs.filter(p=>p.every(Boolean));
  const result={missing:pairs.length-valid.length};
  for(const field of ['raw','shown']){
    const d=valid.map(([a,b])=>a[field]-b[field]);
    assert(d.every(Number.isFinite));
    result[field]={...stats(d),drop:count(d,x=>x>0),same:count(d,x=>x===0),rise:count(d,x=>x<0)};
  }
  return result;
}
export function midrank(sorted,x){
  assert(sorted.length>0&&Number.isFinite(x));
  const lower=count(sorted,v=>v<x),tied=count(sorted,v=>v===x);
  const raw=100*(lower+tied/2)/sorted.length,shown=percentile(sorted,x);
  assert(Math.abs(raw-shown)<=.500000001);
  return {raw,shown};
}
export function changes(test,lo=100,hi=4000,step=25){
  assert(step>0&&(hi-lo)%step===0);
  const initial=test(lo),edges=[];
  let before=initial;
  for(let r=lo+step;r<=hi;r+=step){
    const after=test(r);
    if(before!==after){
      let prev=before;
      for(let j=r-step+1;j<=r;j++){
        const next=test(j);
        if(next!==prev)edges.push({from:j-1,to:j,before:prev,after:next});
        prev=next;
      }
    }
    before=after;
  }
  return {lo,hi,step,initial,edges};
}
function peer(h,x,pool,current=false){
  const v=contextualRating(h,x,20,pool);
  if(!v?.adjusted)return null;
  return rating(current?v.rating:soften(h,v.rating));
}
export function oneMove(moves,b){
  const {w,W,d}=soleLoss(moves);
  const q=qualities(moves).rms;
  const learned=quality(segments(moves.map(m=>[m.bestExpected,m.quality])),b);
  const single=quality(segments([[1,moves.at(-1).quality]]),b);
  assert(Math.abs(q-(100-d*Math.sqrt(w/W)))<1e-8);
  assert(Math.abs(learned-(100-(100-single)*Math.sqrt(w/W)))<1e-8);
  return {rms:q,learned};
}
function branch(context,r,arm,prior,pools,ordered,b){
  const {cache,Chess,models,cal}=context;
  const move=arm==='original'?r.original:r.choice[arm].move;
  const line=[...r.history,move],best=get(cache,r,'nodes19'),played=get(cache,r,'nodes19',move);
  const packed=[...r.prefix,pair(best,played).map(compact)];
  const [{moves,rich}]=game(Chess,line,'180+0',packed,models,[r.color]);
  assert.equal(moves.length,20);assert.equal(rich.shipped,prior.shipped);
  assert.equal(count(moves,m=>m.top),arm==='original'?20:19);
  const q=oneMove(moves,b),wdl=ratingGameQuality(moves);
  if(arm==='original')for(const v of [wdl,q.rms,q.learned])assert.equal(v,100);
  const out={shipped:rating(prior.shipped),direct:rating(prior.direct)};
  for(const key of curves){
    out[key+'Quality']={raw:q[key],shown:q[key]};
    out[key+'Rank']=midrank(ordered[key],q[key]);
  }
  const byHeader=each([...headers,null],h=>{
    const shipped=route(moves,'sf19',h,cal);
    const current=peer(h,wdl,pools.current,true);
    const routed=rating(shipped.value);
    assert.equal(shipped.moves,prior.shipped);
    assert.deepEqual(routed,current??out.shipped);
    const v={current,routed,...each(curves,k=>peer(h,q[k],pools[k]))};
    assert.equal(!!v.rms,!!v.learned);
    if(h===null)assert(!current&&!v.rms&&shipped.method==='moves');
    else{
      const src=prior.results[h];
      assert.equal(current?.shown??null,src.current?.shown??null);
      assert.equal(!current?routed.shown:null,src.fallback);
      if(src.rms){
        assert.equal(v.rms.raw,src.rms.raw);
        assert.equal(v.rms.shown,src.rms.shown);
      }
    }
    return v;
  });
  return {...out,byHeader};
}
const pick=(rows,arm)=>rows.map(r=>r.values[arm]).filter(Boolean);
const allHeaders=[...headers,null];
function absolute(rows){
  const describe=values=>({raw:stats(values.map(v=>v?.raw)),shown:stats(values.map(v=>v?.shown)),
    hundred:count(values,v=>v?.shown===100)});
  return each(arms,k=>{
    const a=pick(rows,k);
    return {n:a.length,accountFree:each(controls,m=>describe(a.map(x=>x[m]))),
      peer:each(allHeaders,h=>each(methods,m=>{
        const values=a.map(x=>x.byHeader[h][m]);
        return {...describe(values),equal:h===null?null:count(values,v=>v?.shown===display(h))};
      })),range:each(methods,m=>stats(a.map(x=>{
        const t=stats(headers.map(h=>x.byHeader[h][m]?.shown));
        return t.n?t.max-t.min:null;
      })))};
  });
}
function paired(rows,first,second){
  const group=rows.filter(r=>r.values[first]&&r.values[second]);
  const test=f=>contrast(group.map(r=>[f(r.values[first]),f(r.values[second])]));
  return {n:group.length,accountFree:each(controls,k=>test(x=>x[k])),
    peer:each(allHeaders,h=>each(methods,m=>test(x=>x.byHeader[h][m])))};
}
const common=f=>f?.common;
const deep=f=>common(f)&&f.deep18&&f.deep19;
function comparisons(rows,filter){
  const use=(r,k)=>k==='original'||filter(r.flags[k]);
  const compare=(a,b)=>paired(rows.filter(r=>use(r,a)&&use(r,b)),a,b);
  return {miss:compare('original','miss'),near:compare('original','near'),separation:compare('near','miss')};
}
export function checks(all,common){
  const low=headers.filter(v=>v<2000);
  const screen=get=>{
    const a=get(all.miss),c=get(common.miss),s=get(common.separation);
    return {support:a.missing===0&&c.missing===0,confirmed:c.shown.n>=18,
      visible:a.shown.n>=18&&a.shown.drop>=.75*all.miss.n,
      noReversal:c.raw.rise===0&&c.shown.rise===0,
      separation:s.shown.n<6?null:s.shown.drop>=.75*s.shown.n};
  };
  return each(curves,k=>({percentile:screen(x=>x.accountFree[k+'Rank']),
    peers:each(low,h=>screen(x=>x.peer[h][k]))}));
}
export function evaluateResponses({observed,context,selected},reference,b){
  assert.equal(observed.length,24);assert.equal(selected.length,24);
  assert.deepEqual(context.reference,reference.map(({rating,fresh,rms,worst,blend})=>({rating,fresh,rms,worst,blend})));
  const pools={current:context.cal.context.sf19.model,...each(curves,k=>({bandwidth:200,peers:reference.map(v=>({
    rating:v.rating,weight:1,quality:k==='rms'?v.rms:quality(v.segments,b)}))}))};
  const ordered=each(curves,k=>pools[k].peers.map(v=>v.quality).sort((a,b)=>a-b));
  const rows=observed.map((r,i)=>{
    assert.equal(r.key,selected[i].key);
    const values=each(Object.keys(r.scores),k=>branch(context,selected[i],k,r.scores[k],pools,ordered,b));
    return {values,flags:r.flags};
  });
  const result=absolute(rows),all=comparisons(rows,()=>true),shared=comparisons(rows,common);
  const support=each(['current',...curves],k=>{
    const pool=pools[k];
    const grid=changes(h=>contextPeers(h,pool).supported);
    return {...grid,headers:each(headers,h=>{
      const v=contextPeers(h,pool);return {effective:v.effectiveSides,supported:v.supported};
    })};
  });
  for(const e of support.current.edges){
    const score=h=>stats(rows.map(r=>peer(h,100,pools.current,true)?.shown??r.values.original.shipped.shown));
    e.prior=score(e.from);e.next=score(e.to);
    e.jump=stats(rows.map(r=>{
      const route=h=>peer(h,100,pools.current,true)?.shown??r.values.original.shipped.shown;
      return route(e.to)-route(e.from);
    }));
  }
  const saturation=each(curves,k=>{
    const v=ordered[k],top=percentile(v,100);
    return {top,perfect:count(v,x=>x===100),topCount:count(v,x=>percentile(v,x)===top),
      imperfect:count(v,x=>x<100&&percentile(v,x)===top)};
  });
  return {absolute:result,all,common:shared,deep:comparisons(rows,deep),support,saturation,checks:checks(all,shared)};
}
