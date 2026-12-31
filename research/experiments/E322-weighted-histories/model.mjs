import assert from 'node:assert/strict';
import {estimate} from '../E282-rating-models/moves.mjs';
import {affine} from '../E321-sf19-histories/model.mjs';
import {audit} from './audit.mjs';
import {fitWeighted} from './weighted.mjs';

export const weights=[0,.0625,.125,.25,.5,1];
const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
const clamp=v=>Math.max(0,Math.min(1,v));
const each=(keys,fn)=>Object.fromEntries(keys.map(k=>[k,fn(k)]));
const margins=[0,100],ceilings=[1000,1100,1200],levels=[.90,.95];
const suffix=w=>'w'+(w*16);

export function residualInput({plain,direct}){
  assert(direct.length===3&&direct.every(Number.isFinite));
  return {...plain,refMean:mean(direct),refSpan:Math.max(...direct)-Math.min(...direct)};
}
export function training(row,w,residual){
  const {role,extra,y,plain,direct,oof,fold}=row;
  assert(role==='fit'&&typeof extra==='boolean'&&weights.includes(w));
  assert(extra?fold===null&&!oof:Number.isInteger(fold)&&fold>=0&&fold<4&&oof?.length===3);
  const x=residual?residualInput({plain,direct:extra?direct:oof}):plain;
  return {rich:x,weight:extra?w:1,split:'train',ratingTarget:residual?y-x.refMean:y};
}
export function percentile(rows,level){
  assert(rows.length&&level>0&&level<=1);
  let total=0;
  for(const {weight,value} of rows){
    assert(Number.isFinite(weight)&&weight>=1&&Number.isFinite(value));
    total+=weight;
  }
  let sum=0;
  const sorted=rows.slice().sort((a,b)=>a.value-b.value);
  for(const {value,weight} of sorted)if((sum+=weight)>=total*level)return value;
  return sorted.at(-1).value;
}
export function fit(fit,cal){
  assert(fit.length&&cal.length&&cal.every(r=>r.role==='cal'&&r.weight>=1));
  const map=affine(cal.map(({role,y,weight,base})=>({role,y,weight,raw:base,sample:'general'})));
  const pairs=each(weights,w=>{
    const direct=fitWeighted(fit.map(r=>training(r,w,false)));
    const residual=fitWeighted(fit.map(r=>training(r,w,true)));
    const miss=cal.map(r=>{
      const {d,s}=score({direct,residual},r);
      return {value:r.y-Math.max(d,s),weight:r.weight};
    });
    const tail=each(levels,q=>Math.max(0,percentile(miss,q)));
    console.log('Fitted direct and residual trees for supplement mass',w);
    return {direct,residual,tail};
  });
  return {map,pairs};
}
function score(pair,{plain,direct}){
  const rich=residualInput({plain,direct});
  return {d:estimate(pair.direct,{rich:plain}),s:rich.refMean+estimate(pair.residual,{rich})};
}
export function guard(base,d,s,tail){
  assert([base,d,s].every(Number.isFinite));
  const lo=Math.min(d,s),hi=Math.max(d,s),out={direct:d,residual:s,
    agree:Math.min(hi,Math.max(base,lo))};
  for(const c of ceilings)for(const m of margins){
    const confidence=clamp((c-hi)/150);
    out['low'+c+'m'+m]=base-confidence*Math.max(0,base-hi-m);
  }
  for(const q of levels){
    assert(Number.isFinite(tail[q])&&tail[q]>=0);
    out['tail'+q*100]=Math.min(base,hi+tail[q]);
  }
  return out;
}
export function predict({map,pairs},{plain,direct}){
  const base=mean(direct),out={base,calibrated:map.intercept+map.slope*base};
  for(const w of weights){
    const pair=pairs[w],{d,s}=score(pair,{plain,direct});
    for(const [k,v] of Object.entries(guard(base,d,s,pair.tail)))out[k+'_'+suffix(w)]=v;
  }
  assert(Object.values(out).every(Number.isFinite));
  return out;
}
const beginners=['below','lower'];
const protectedGroups=['general','under2000','midLow','midHigh','upper'];
export function screen(a,unit){
  const nonempty=[...beginners,...protectedGroups].every(k=>a[k].n>0);
  const harm=['general','below'].some(k=>a[k].raw.sampled.further||a[k].shown.sampled.further);
  const regressions=protectedGroups.filter(k=>a[k].gain.gain<0);
  const safe=nonempty&&!harm&&!regressions.length;
  const active=a.general.raw.sampled.helped+a.general.raw.sampled.hurt>0;
  const support=beginners.every(k=>unit[k].gain.gain>0);
  const fraction=support?Math.min(...beginners.map(k=>a[k].gain.gain/unit[k].gain.gain)):null;
  return {active,harm,regressions,safe,fraction,pass:active&&safe&&support&&fraction>=.5};
}
export function select(table){
  const keys=Object.keys(table).filter(k=>k!=='base'&&k!=='calibrated');
  const results=each(keys,k=>screen(table[k],table.direct_w16));
  const sortBy=(key,g='general')=>table[key][g].next.mae;
  const stable=(a,b)=>sortBy(a)-sortBy(b)||(a<b?-1:a>b?1:0);
  const ordered=keys.slice().sort((a,b)=>(results[b].fraction??0)-(results[a].fraction??0)||stable(a,b));
  const min=prefix=>keys.filter(k=>k.startsWith(prefix+'_')).sort((a,b)=>
    sortBy(a,'under2000')-sortBy(b,'under2000')||stable(a,b))[0];
  return {selected:ordered.find(k=>results[k].pass)??'base',
    protected:ordered.find(k=>results[k].safe&&results[k].active)??null,
    direct:min('direct'),residual:min('residual')};
}
export function evaluate(rows,model,selection=null){
  assert(rows.length&&rows.every(r=>r.role===(selection?'test':'cal')));
  const scored=rows.map(({y,weight,plain,direct,base})=>{
    const predictions=predict(model,{plain,direct});
    assert.equal(predictions.base,base);
    return {y,weight,predictions};
  });
  const keys=Object.keys(scored[0].predictions);
  const compare=(key,reps=0)=>audit(scored.map(({y,weight,predictions:p})=>({
    y,weight,base:p.base,next:p[key]
  })),reps);
  const table=each(keys,k=>compare(k));
  const finalists=selection??select(table);
  const principal=new Set(['base','calibrated',...Object.values(finalists).filter(Boolean),
    ...keys.filter(k=>/^(direct|residual)_/.test(k))]);
  const details=each([...principal],k=>compare(k,5000));
  const summary=each(keys,k=>{
    const a=table[k];
    return {screen:screen(a,table.direct_w16),mae:each(Object.keys(a),g=>a[g].next.mae),
      raw:a.general.raw.sampled,shown:a.general.shown.sampled,
      extra:a.below.raw.sampled.further-a.generalBelow.raw.sampled.further,
      extraShown:a.below.shown.sampled.further-a.generalBelow.shown.sampled.further};
  });
  return {finalists,summary,details};
}
