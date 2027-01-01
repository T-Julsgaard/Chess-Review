import assert from 'node:assert/strict';
import {fitMoves,estimate} from '../E282-rating-models/moves.mjs';
import {digest} from '../E282-rating-models/evidence.mjs';
import {display} from '../E285-engine-performance/performance.mjs';
import {interval} from '../E297-longer-history/metrics.mjs';

const folds=[0,1,2,3,4],methods=['direct','base','shipped'];
const each=(keys,f)=>Object.fromEntries(keys.map(k=>[k,f(k)]));
const avg=(a,f=v=>v)=>a.length?a.reduce((s,x)=>s+f(x),0)/a.length:null;
const count=(rows,f)=>rows.filter(f).length;
const target=y=>Number.isInteger(y)&&y>0&&y<2500;
const config={kind:'boost',rounds:240,depth:4,clock:false};

export function refit(histories,frozen,done=()=>{}){
  assert(histories.length>=5&&histories.length%5===0);
  assert(frozen.names.length>0&&new Set(frozen.names).size===frozen.names.length);
  const check=rich=>{
    assert.deepEqual(Object.keys(rich),frozen.names);
    assert(Object.values(rich).every(Number.isFinite));
    assert(Number.isFinite(rich.base)&&Number.isFinite(rich.shipped));
  };
  const training=[],features=[],prepared=[];
  for(const [i,h] of histories.entries()){
    const {fold,general,early,late,ratings}=h;
    assert(folds.includes(fold)&&typeof general==='boolean');
    assert(ratings.length===6&&ratings.every(target));
    assert(early.length===3&&late.length===3);
    const focal=[];
    for(const [j,g] of early.entries()){
      assert(g.rows.length===2&&(g.focal===0||g.focal===1));
      for(const row of g.rows){
        check(row.rich);assert(target(row.ratingTarget));
        // Preserve E315's original interleaving, including the opponent.
        const input={rich:row.rich,ratingTarget:row.ratingTarget,split:'train'};
        training.push({fold,input,signature:digest(input)});
      }
      const own=g.rows[g.focal];
      assert.equal(own.ratingTarget,ratings[j]);
      focal.push(own.rich);
    }
    for(const rich of late){check(rich);focal.push(rich);}
    features.push(digest(focal));
    prepared.push({i,fold,general,ratings,focal});
  }
  const scores=new Array(histories.length),records=[];
  // Confirm the original fit first. The offset from its held-out players
  // is never read, recomputed or applied as a ceiling.
  for(const fold of [4,0,1,2,3]){
    const train=training.filter(r=>r.fold!==fold);
    const held=prepared.filter(r=>r.fold===fold);
    assert.equal(held.length,histories.length/5);
    assert.equal(train.length,held.length*4*6);
    const tree=fitMoves(train.map(r=>r.input),config);
    assert.deepEqual(tree.names,frozen.names);
    if(fold===4)assert.equal(digest(tree),digest(frozen),'E315 direct tree differs');
    for(const {i,general,ratings,focal} of held){
      assert(!scores[i]);
      const direct=focal.map(rich=>estimate(tree,{rich}));
      assert(direct.every(Number.isFinite));
      scores[i]={fold,general,ratings,direct,
        shipped:focal.map(x=>x.shipped),base:focal.map(x=>x.base)};
    }
    const proof={fold,train:train.length,held:held.length,general:count(held,r=>r.general),
      training:digest(train.map(t=>t.signature)),model:digest(tree),
      predictions:digest(held.map(r=>scores[r.i]))};
    records.push(proof);
    done(proof);
  }
  assert.equal(scores.filter(Boolean).length,histories.length);
  return {scores,proof:{folds:records,features:digest(features),scores:digest(scores)}};
}

const bands=['below','lower','midLow','midHigh','upper','high'];
const band=y=>bands[[800,1000,1400,1800,2000].filter(c=>y>=c).length];
export function horizons(values,scale){
  assert(values.length===6&&values.every(Number.isFinite));
  const f=scale==='shown'?display:x=>x;
  assert(scale==='raw'||scale==='shown');
  return {...each([1,2,3,4,5,6],h=>f(avg(values.slice(0,h)))),late:f(avg(values.slice(3)))};
}

function summary(rows,k,label='y'){
  const e=r=>r.v[k]-r[label];
  const risk=rows.filter(r=>r[label]>=800);
  const falseLow=count(risk,r=>r.v[k]<800);
  return {mae:avg(rows,r=>Math.abs(e(r))),bias:avg(rows,e),large:count(rows,r=>Math.abs(e(r))>=300),
    high300:count(rows,r=>e(r)>=300),low300:count(rows,r=>e(r)<=-300),
    falseLow,atRisk:risk.length,falseLowRate:risk.length?falseLow/risk.length:null};
}

const uncertainty=d=>d.length>=2?interval(d):{players:d.length,gain:avg(d),lower:null,upper:null};
function change(rows,a,b,shown,ci,label='y'){
  const error=(r,k)=>Math.abs(r.v[k]-r[label]);
  const gains=rows.map(r=>error(r,a)-error(r,b)),gain=avg(gains);
  const better=count(gains,g=>g>0),worse=count(gains,g=>g<0),cuts=rows.filter(r=>r.v[b]<r.v[a]);
  const low=r=>r.v[a]<=(shown?display(r[label]):r[label]);
  const atRisk=rows.filter(r=>r[label]>=800);
  return {gain,...(ci?{interval:uncertainty(gains)}:{}),
    shift:avg(rows,r=>r.v[b]-r.v[a]),better,worse,tied:rows.length-better-worse,
    hurt100:count(gains,g=>g<=-100),help100:count(gains,g=>g>=100),
    cuts:cuts.length,alreadyLow:count(rows,low),further:count(cuts,low),
    falseLowNew:count(atRisk,r=>r.v[a]>=800&&r.v[b]<800),
    falseLowRepaired:count(atRisk,r=>r.v[a]<800&&r.v[b]>=800)};
}

export function paired(rows,method,scale,ci=true){
  assert(methods.includes(method));
  const shown=scale==='shown';
  const values=rows.map(r=>({y:r.ratings[0],fourth:r.ratings[3],v:horizons(r[method],scale)}));
  const estimates=each([1,2,3,4,5,6,'late'],k=>summary(values,k));
  const vsThree=each([1,2,4,5,6,'late'],k=>change(values,3,k,shown,ci&&(k===6||k==='late')));
  for(const k of Object.keys(vsThree)){
    const c=vsThree[k];
    if(values.length)assert(Math.abs(estimates[3].mae-estimates[k].mae-c.gain)<1e-8);
    assert.equal(c.falseLowNew-c.falseLowRepaired,estimates[k].falseLow-estimates[3].falseLow);
    assert(c.further<=c.alreadyLow&&c.further<=c.cuts);
  }
  return {estimates,vsThree,sixVsFive:change(values,5,6,shown,false),
    fourthTarget:{early:summary(values,3,'fourth'),late:summary(values,'late','fourth'),
      delta:change(values,3,'late',shown,false,'fourth')}};
}

function group(rows){
  const drift=each([4,6],k=>{
    const d=rows.map(r=>r.ratings[k-1]-r.ratings[0]);
    return {mean:avg(d),meanAbsolute:avg(d,Math.abs),up100:count(d,x=>x>=100),down100:count(d,x=>x<=-100)};
  });
  return {n:rows.length,general:count(rows,r=>r.general),byFold:each(folds,f=>count(rows,r=>r.fold===f)),
    drift,...each(methods,k=>each(['raw','shown'],s=>paired(rows,k,s)))};
}

function controls(rows){
  return each(['base','shipped'],k=>each(['raw','shown'],scale=>each([3,6],n=>{
    const err=(r,key)=>Math.abs(horizons(r[key],scale)[n]-r.ratings[0]);
    return uncertainty(rows.map(r=>err(r,k)-err(r,'direct')));
  })));
}

export function screen(groups){
  const primary=groups.general.direct.raw.vsThree[6];
  const enough=groups.general.n>=1000&&groups.below.n>=75&&
    [...bands,'upperCombined'].every(k=>groups[k].n>0);
  const failures=[];
  if(primary.gain===null||primary.gain<10||!(primary.interval.lower>0))failures.push('general gain');
  for(const k of [...bands,'upperCombined']){
    if(groups[k].direct.raw.vsThree[6].gain< -5)failures.push(k);
  }
  return {enough,status:!enough?'unresolved':failures.length?'fail':'pass',failures,
    protection:each(['raw','shown'],s=>{
      const c=groups.general.direct[s].vsThree[6];
      return {further:c.further,falseLowNew:c.falseLowNew,hurt100:c.hurt100};
    })};
}

export function report(rows){
  assert(rows.length);
  for(const r of rows){
    assert(folds.includes(r.fold)&&typeof r.general==='boolean');
    assert(r.ratings.length===6&&r.ratings.every(target));
  }
  const general=rows.filter(r=>r.general);
  const groups={general:group(general),under2000:group(general.filter(r=>r.ratings[0]<2000)),
    upperCombined:group(rows.filter(r=>r.ratings[0]>=1800))};
  for(const k of bands){
    const members=rows.filter(r=>band(r.ratings[0])===k);
    groups[k]=group(members);
    groups[k+'General']=group(members.filter(r=>r.general));
  }
  const byFold=each(folds,f=>{
    const a=general.filter(r=>r.fold===f);
    return {n:a.length,...each(methods,k=>paired(a,k,'raw',false).vsThree[6])};
  });
  return {groups,byFold,controls:controls(general),screen:screen(groups)};
}
