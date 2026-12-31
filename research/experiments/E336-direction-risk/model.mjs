import assert from 'node:assert/strict';
import {estimate} from '../E282-rating-models/moves.mjs';
import {fitWeighted} from '../E322-weighted-histories/weighted.mjs';
import {audit} from '../E322-weighted-histories/audit.mjs';
import {unsafe,eligible} from '../E325-population-histories/guard.mjs';

export const grid=v=>50*Math.round(Math.max(0,Math.min(5000,v))/50);
const ratio=(x,n)=>n?x/n:null;
const average=a=>a.reduce((s,v)=>s+v,0)/a.length;
const visible=(b,h)=>grid(h)<grid(b);
const improvement=(base,next,y)=>Math.abs(base-y)-Math.abs(next-y);
const each=(keys,fn)=>Object.fromEntries(keys.map(k=>[k,fn(k)]));
const thresholds=[0,.05,.10,.20];

export function proposal({x,direct},prior){
  assert(direct.length===3&&direct.every(Number.isFinite));
  const b=average(direct),h=estimate(prior,{rich:x.plain});
  const rich={...x.rich,controlB:b,proposalH:h,deltaBH:b-h,spanB:Math.max(...direct)-Math.min(...direct)};
  assert.equal(Object.keys(rich).length,183);
  assert(Object.values(rich).every(Number.isFinite));
  return {rich,b,h,shipped:x.plain.shipped,action:visible(b,h)};
}

export function labels(b,h,y){
  assert([b,h,y].every(Number.isFinite));
  const danger=Number(grid(b)<=grid(y));
  if(!visible(b,h))return {danger,gain:null};
  assert.equal(!!danger,unsafe(b,h,y));
  const gain=improvement(b,h,y)/(b-h);
  assert(Math.abs(gain)<=1+1e-8);
  return {danger,gain:Math.min(1,Math.max(-1,gain))};
}

function train(rows,prior){
  const danger=[],gain=[];
  for(const r of rows){
    assert(r.role==='fit'&&r.sample==='general'&&r.weight===1);
    const {rich,b,h}=proposal(r,prior),z=labels(b,h,r.y);
    const example=ratingTarget=>({rich,split:'train',weight:1,ratingTarget});
    danger.push(example(z.danger));
    if(z.gain!==null)gain.push(example(z.gain));
  }
  assert(gain.length>=80);
  return {danger:fitWeighted(danger),gain:fitWeighted(gain),counts:{danger:danger.length,gain:gain.length}};
}

export function forecast(game,prior,trees){
  const {rich,...values}=proposal(game,prior);
  const danger=estimate(trees.danger,{rich}),gain=estimate(trees.gain,{rich});
  assert([danger,gain,values.shipped].every(Number.isFinite));
  return {...values,danger,gain};
}

const passes=(score,ceiling)=>ceiling===null||score<ceiling;
const canCut=v=>v.action&&v.gain>0;
const accept=(v,limit)=>canCut(v)&&passes(v.danger,limit);

export function calibrate(rows){
  assert(rows.length&&rows.every(r=>r.role==='cal'&&r.weight>=1));
  const actions=rows.filter(v=>v.action);
  const unsafeActions=actions.filter(v=>unsafe(v.b,v.h,v.y));
  const ceiling=list=>list.length?Math.min(...list.map(v=>v.danger)):null;
  const primary=ceiling(unsafeActions.filter(canCut)),alone=ceiling(unsafeActions);
  const count=actions.filter(v=>accept(v,primary)).length;
  // Strictly exceed the largest excluded gap so ties cannot inflate coverage.
  const sorted=actions.map(v=>v.b-v.h).sort((a,b)=>b-a);
  const gap=sorted[count]??0;
  assert(actions.filter(v=>v.b-v.h>gap).length<=count);
  return {primary,alone,gap};
}

export function apply(v,rules){
  const {b,h,shipped,action,danger}=v;
  assert.equal(action,visible(b,h));
  assert(Number.isFinite(rules.gap)&&rules.gap>=0);
  for(const k of ['primary','alone'])assert(rules[k]===null||Number.isFinite(rules[k]));
  const cut=ok=>action&&ok?h:b;
  return {base:b,shipped,e321:h,visible:cut(true),gain:cut(canCut(v)),
    danger:cut(passes(danger,rules.alone)),gap:cut(b-h>rules.gap),
    primary:cut(accept(v,rules.primary)),
    ...Object.fromEntries(thresholds.map(t=>['risk'+Math.round(100*t),cut(accept(v,t))]))};
}

export function impact(rows,confirmation){
  let rawOnly=0,displayOnly=0,unsafeCuts=0,cuts=0;
  for(const {base,next,y,weight} of rows){
    assert(weight>=1&&(!confirmation||weight===1));
    if(next>=base)continue;
    cuts++;
    const a=improvement(base,next,y),b=improvement(grid(base),grid(next),y);
    if(a>0&&b<0)rawOnly++;
    if(a<0&&b>0)displayOnly++;
    if(unsafe(base,next,y))unsafeCuts++;
  }
  return {cuts,unsafeCuts,rate:ratio(cuts,rows.length),perCut:ratio(unsafeCuts,cuts),rawOnly,displayOnly,
    upper95:confirmation&&cuts&&!unsafeCuts?1-.05**(1/cuts):null};
}

export function screen(table,unit,confirmation){
  const natural=t=>({...t,below:t.generalBelow});
  const checks=eligible(natural(table),natural(unit),confirmation);
  const supplementCuts=table.below.raw.sampled.further-table.generalBelow.raw.sampled.further+
    table.below.shown.sampled.further-table.generalBelow.shown.sampled.further>0;
  return {...checks,supplementCuts,pass:checks.pass&&!supplementCuts};
}

function rates(table){
  return each(Object.keys(table),k=>each(['raw','shown'],kind=>each(['sampled','weighted'],type=>{
    const col=table[k],s=col[kind][type];
    return {action:ratio(s.cuts,type==='sampled'?col.n:col.weighted),
      perCut:ratio(s.further,s.cuts),perAlreadyLow:ratio(s.further,s.alreadyLow)};
  })));
}

function evaluate(rows,rules,selection=null){
  const test=selection!==null;
  assert(rows.length&&rows.every(v=>v.role===(test?'test':'cal')));
  const forecasts=rows.map(v=>apply(v,rules));
  const keys=Object.keys(forecasts[0]);
  const tables={},counts={},frequency={};
  for(const key of keys){
    const paired=rows.map(({y,weight,b},i)=>({y,weight,base:b,next:forecasts[i][key]}));
    tables[key]=audit(paired,5000);
    counts[key]=impact(paired.filter(v=>v.weight>0),test);
    frequency[key]=rates(tables[key]);
  }
  const checks=each(keys,key=>screen(tables[key],tables.e321,test));
  const selected=test?selection:checks.primary.pass?'primary':'base';
  assert(test||!counts.primary.unsafeCuts);
  const result={rules,selected,pass:selected==='primary'&&checks.primary.pass,
    checks,counts,frequency,tables};
  if(!test){
    const candidates=rows.filter(v=>v.action);
    const bound=list=>ratio(list.reduce((s,v)=>s+(accept(v,rules.primary)?
      Math.max(0,improvement(v.b,v.h,v.y)):0),0),list.length);
    result.diagnostic={visible:candidates.length,positive:candidates.filter(canCut).length,
      maximum:[bound(rows.filter(v=>v.y<800)),bound(rows.filter(v=>v.y>=800&&v.y<1000))]};
  }
  return result;
}

const predict=(rows,prior,trees)=>rows.map(r=>({role:r.role,weight:r.weight,y:r.y,...forecast(r,prior,trees)}));
export function develop(rows,prior){
  assert(rows.every(r=>r.role==='cal'||r.role==='fit'));
  const fit=rows.filter(r=>r.role==='fit'&&r.sample==='general'),cal=rows.filter(r=>r.role==='cal');
  assert.equal(fit.length,10000);assert.equal(cal.length,2317);
  const trees=train(fit,prior),values=predict(cal,prior,trees);
  const rules=calibrate(values),results=evaluate(values,rules);
  results.training=trees.counts;
  return {results,fit:{trees,rules,selected:results.selected}};
}
export function confirm(rows,prior,fit){
  assert(['base','primary'].includes(fit.selected));
  assert(rows.length&&rows.every(r=>r.role==='test'&&
    (r.sample==='general'?r.weight===1:r.sample==='below'&&r.weight===0&&r.y<800)));
  return evaluate(predict(rows,prior,fit.trees),fit.rules,fit.selected);
}
