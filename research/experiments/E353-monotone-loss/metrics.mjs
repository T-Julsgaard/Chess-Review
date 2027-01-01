import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {interval} from '../E324-peer-visibility/metrics.mjs';
import {band} from '../E341-move-response/metrics.mjs';

const bands=['below','lower','midLow','midHigh','upper','high'];
const each=(keys,fn)=>Object.fromEntries(keys.map(k=>[k,fn(k)]));
const controls=['direct','shipped'],methods=[...controls,'monotone'];
const scales={raw:x=>x,shown:display};
const total=(rows,f)=>rows.reduce((s,r)=>s+r.w*f(r),0);
const mass=a=>total(a,()=>1);
const avg=(a,f)=>a.length?total(a,f)/mass(a):null;
const size=a=>({n:a.length,weighted:mass(a),effective:a.length?mass(a)**2/total(a,r=>r.w):0});
const event=(a,f)=>{
  const keep=a.filter(f);
  return {n:keep.length,weighted:mass(keep),rate:a.length?mass(keep)/mass(a):null};
};

function strength(a,scale){
  const score=(r,k)=>scale(r.before[k]);
  const error=(r,k)=>score(r,k)-r.y;
  const abs=(r,k)=>Math.abs(error(r,k));
  const stats=each(methods,k=>({mae:avg(a,r=>abs(r,k)),bias:avg(a,r=>error(r,k)),
    within200:event(a,r=>abs(r,k)<=200),low:event(a,r=>score(r,k)<=scale(r.y))}));
  const comparison=each(controls,k=>{
    const gain=r=>abs(r,k)-abs(r,'monotone');
    const cut=r=>score(r,'monotone')<score(r,k);
    const further=r=>cut(r)&&score(r,k)<=scale(r.y);
    const cuts=a.filter(cut);
    const paired=interval(a,gain);
    if(a.length)assert(Math.abs(stats[k].mae-stats.monotone.mae-paired.point)<1e-7);
    return {gain:paired,better:event(a,r=>gain(r)>0),same:event(a,r=>gain(r)===0),
      worse:event(a,r=>gain(r)<0),worse100:event(a,r=>gain(r)<=-100),
      cuts:event(a,cut),further:event(a,further),furtherAmongCuts:event(cuts,further),
      wrongRaise:event(a,r=>score(r,'monotone')>score(r,k)&&score(r,k)>=scale(r.y))};
  });
  return {stats,comparison};
}

function response(a,scale){
  return each(methods,k=>{
    const delta=r=>scale(r.after[k])-scale(r.before[k]);
    const up=event(a,r=>delta(r)>0),down=event(a,r=>delta(r)<0),tied=event(a,r=>!delta(r));
    assert.equal(up.n+down.n+tied.n,a.length);
    return {up,down,tied,down100:event(a,r=>delta(r)<=-100),mean:avg(a,delta),
      min:a.length?a.reduce((v,r)=>Math.min(v,delta(r)),Infinity):null};
  });
}
function group(a){
  const changed=a.filter(r=>r.after);
  return {players:size(a),eligible:size(changed),...each(Object.keys(scales),k=>({
    strength:strength(a,scales[k]),response:response(changed,scales[k])}))};
}

export function report(list){
  assert(list.length);
  for(const r of list){
    assert(Number.isFinite(r.w)&&r.w>=1&&r.y>0&&r.y<2500&&r.band===band(r.y));
    assert(Number.isInteger(r.n)&&r.n>=10);
    assert(methods.every(k=>Number.isFinite(r.before[k])));
    if(r.after){
      assert(r.loss>=.10-1e-12&&r.loss<=1&&methods.every(k=>Number.isFinite(r.after[k])));
      assert(r.after.monotone>r.before.monotone);
    }else assert(r.loss===undefined);
  }
  const groups={general:group(list),under2000:group(list.filter(r=>r.y<2000)),
    beginner:group(list.filter(r=>r.y<1000)),middle:group(list.filter(r=>r.y>=1000&&r.y<1800)),
    ...each(bands,k=>group(list.filter(r=>r.band===k)))};
  const {general,under2000}=groups;
  const shown=under2000.shown.response;
  const response=general.eligible.n>0&&under2000.eligible.n>0&&
    general.raw.response.monotone.up.n===general.eligible.n&&general.shown.response.monotone.down.n===0&&
    controls.every(k=>shown.monotone.up.rate>=shown[k].up.rate);
  const gates=each(controls,k=>each(Object.keys(scales),s=>{
    const compare=band=>groups[band][s].strength.comparison[k];
    const gains=each(['below','lower','midLow','midHigh','upper','under2000','general'],b=>{
      const g=compare(b).gain.point;
      return Number.isFinite(g)&&(['below','lower'].includes(b)?g>0:g>=0);
    });
    const noFurther=compare('general').further.n===0;
    return {gains,noFurther,pass:noFurther&&Object.values(gains).every(Boolean)};
  }));
  const pass=response&&controls.every(k=>gates[k].raw.pass&&gates[k].shown.pass);
  return {groups,response,gates,pass};
}
