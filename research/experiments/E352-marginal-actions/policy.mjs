import assert from 'node:assert/strict';
import {estimate} from '../E282-rating-models/moves.mjs';
import {audit} from '../E322-weighted-histories/audit.mjs';
import {unsafe} from '../E325-population-histories/guard.mjs';
import {grid,proposal,screen} from '../E336-direction-risk/model.mjs';
import {best,each,objectives,shifts} from '../E345-action-values/actions.mjs';
import {fold} from '../E345-action-values/thresholds.mjs';

export const bases=[0,.25,.5,.75,null];
export const zero={down:0,up:0};
const winners=['marginal','winner'];
const middle=['midLow','midHigh'];
const beginners=['generalBelow','lower'];

// Keep the exact E345 winner even if an unselected path looks more attractive.
export function path(b,utilities) {
  const {amount,score}=best(b,utilities);
  const steps=[],sign=Math.sign(amount);
  if(!amount) return {amount,score,steps};
  const average=utilities[shifts.indexOf(amount)];
  let previous=0,value=0;
  for(const a of [50,150,300]) {
    if(a>Math.abs(amount)) break;
    const shift=a*sign;
    const allowed=b+shift>=0&&b+shift<=5000&&grid(b+shift)!==grid(b);
    const total=a*utilities[shifts.indexOf(shift)];
    const marginal=(total-value)/(a-previous);
    assert([total,marginal,average].every(Number.isFinite));
    steps.push({shift,marginal,winner:average,allowed});
    value=total;
    previous=a;
  }
  assert.equal(steps.at(-1).shift,amount);
  assert.equal(value,score);
  return {amount,score,steps};
}

export function reconstruct({x,direct},H,models) {
  const {rich,b,h,shipped}=proposal({x,direct},H);
  assert([b,h,shipped].every(Number.isFinite));
  const paths=each(objectives,key=>{
    assert.equal(models[key].length,shifts.length);
    return path(b,models[key].map(model=>estimate(model,{rich})));
  });
  return {B:b,H:h,shipped,paths,...each(objectives,key=>{
    const {amount,score}=paths[key];
    return {amount,score};
  })};
}

export function issue({amount,steps},mode,rule,partial=true) {
  assert(winners.includes(mode));
  if(!rule||!amount) return 0;
  const t=amount<0?rule.down:rule.up;
  assert(bases.includes(t));
  if(t===null) return 0;
  let admitted=0;
  for(const [i,s] of steps.entries()) {
    if(!s.allowed||!(s[mode]>t+i/8)) return partial?admitted:0;
    admitted=s.shift;
  }
  return admitted;
}

export function paired(rows,estimate,base=r=>r.B) {
  return rows.map((r,i)=>({y:r.y,weight:r.weight,base:base(r,i),next:estimate(r,i)}));
}

export function middleCheck(table,shipped) {
  return each(middle,k=>{
    const {n,base,next}=table[k],s=shipped[k].next;
    assert.equal(n,shipped[k].n);
    return each(['mae','shownMae'],m=>({
      B:base[m],shipped:s[m],next:next[m],
      gainB:n?base[m]-next[m]:null,gainShipped:n?s[m]-next[m]:null,
      pass:n>0&&next[m]<=base[m]&&next[m]<=s[m]
    }));
  });
}
export function gates(table,H,shipped) {
  const original=screen(table,H,false);
  const intermediate=middleCheck(table,shipped);
  const extra=middle.every(k=>Object.values(intermediate[k]).every(check=>check.pass));
  const protectedGroups=!original.losses.length&&!original.missing.length&&extra;
  const groupPass=protectedGroups&&!original.beginnersMissed.length&&!original.inactive;
  return {original,intermediate,protectedGroups,groupPass,pass:original.pass&&extra};
}

const better=(a,b)=>!b||a.under>b.under||a.under===b.under&&
  (a.total>b.total||a.total===b.total&&a.count<b.count);
const empty=()=>({feasible:0,rule:null,maxFraction:null});
function search(rows,key,mode,H,shipped) {
  const strict=empty(),groups=empty();
  // Counts overlap. This separates failure of a middle display comparison
  // from failure of E345's original goals even if no candidate qualifies.
  const failures={pairs:0,cuts:0,inactive:0,missing:0,
    beginner:each(['below','lower'],()=>0),
    rawB:each(['general','under2000','midLow','midHigh','upper'],()=>0),
    middle:each(middle,()=>({rawShipped:0,shownShipped:0,shownB:0}))};
  let minUnsafe=null;
  for(const down of bases) for(const up of bases) {
    const rule={down,up};
    const pairs=paired(rows,r=>r.B+issue(r.paths[key],mode,rule));
    const table=audit(pairs);
    const check=gates(table,H,shipped);
    failures.pairs++;
    failures.cuts+=Number(check.original.cuts);
    failures.inactive+=Number(check.original.inactive);
    failures.missing+=Number(check.original.missing.length>0);
    for(const k of check.original.beginnersMissed) failures.beginner[k]++;
    for(const k of check.original.losses) failures.rawB[k]++;
    for(const k of middle) {
      const {mae,shownMae}=check.intermediate[k],f=failures.middle[k];
      f.rawShipped+=Number(mae.gainShipped<0);
      f.shownShipped+=Number(shownMae.gainShipped<0);
      f.shownB+=Number(shownMae.gainB<0);
    }
    if(!check.protectedGroups) continue;
    const fraction=Math.min(...beginners.map(k=>table[k].gain.gain/Math.max(1,H[k].gain.gain)));
    let cuts=0,raises=0,veto=0;
    for(const {base,next,y} of pairs) {
      cuts+=Number(next<base);
      raises+=Number(next>base);
      veto+=Number(unsafe(base,next,y));
    }
    assert.equal(veto>0,check.original.cuts);
    if(check.groupPass) minUnsafe=Math.min(minUnsafe??Infinity,veto);
    for(const gate of veto?[groups]:[groups,strict]) {
      gate.maxFraction=Math.max(fraction,gate.maxFraction??-Infinity);
      if(!check.groupPass) continue;
      assert(gate!==strict||check.pass);
      gate.feasible++;
      const item={down:cuts?down:null,up:raises?up:null,count:cuts+raises,veto,
        under:table.under2000.gain.gain*table.under2000.weighted,
        total:table.general.gain.gain*table.general.weighted};
      if(better(item,gate.rule)) gate.rule=item;
    }
  }
  return {strict,groups,minUnsafe,failures};
}

export function calibrate(rows) {
  assert(rows.length&&rows.every(r=>r.role==='cal'&&r.sample==='general'&&r.weight>=1));
  const H=audit(paired(rows,r=>r.H)),shipped=audit(paired(rows,r=>r.shipped));
  return each(objectives,key=>each(winners,mode=>search(rows,key,mode,H,shipped)));
}

export function crossfit(rows) {
  const folds=rows.map((_,i)=>fold(i));
  const parts=Array.from({length:5},(_,k)=>{
    const train=rows.filter((_,i)=>folds[i]!==k);
    assert(train.length>0&&train.length<rows.length);
    return {n:rows.length-train.length,rules:calibrate(train)};
  });
  return {parts,rules:folds.map(k=>parts[k].rules)};
}
