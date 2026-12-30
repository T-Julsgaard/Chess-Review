import assert from 'node:assert/strict';
import {estimate} from '../E295-recovery/history.mjs';

// This estimate has no test rating or outcome argument. Reference scores
// come only from the disjoint calibration triplets.
export function upper(rows,query,q=.90){
  assert(Number.isFinite(query)&&rows.length>=60&&q>0&&q<1);
  const a=rows.map(({signal,rating})=>{
    assert(Number.isFinite(signal)&&Number.isFinite(rating));
    return {distance:Math.abs(query-signal),error:rating-signal};
  }).sort((a,b)=>a.distance-b.distance);
  const radius=a[59].distance;
  const near=a.filter(x=>x.distance<=radius).map(x=>x.error).sort((a,b)=>a-b);
  const index=Math.min(near.length,Math.ceil(q*(near.length+1)))-1;
  return {value:query+near[index],count:near.length,radius};
}

export function protect(base,plain,proposed,bound){
  assert([base,plain,proposed,bound].every(Number.isFinite));
  const reduction=Math.min(base-proposed,base-bound,plain-bound,100);
  if(reduction<50)return base;
  const value=base-reduction;
  assert(value>=bound-1e-8&&value>=proposed-1e-8);
  return value;
}

export function predict(games,guard,sensitivity){
  const {control,plain,gradual,noClocks}=estimate(games);
  return {base:control,plain,previous:gradual,previousPlain:noClocks,bound:guard.value,
    protected:protect(control,plain,gradual,guard.value),
    sensitivity:protect(control,plain,gradual,sensitivity.value),
    hidden:protect(plain,plain,noClocks,guard.value)};
}

// A known profile is an input. Game performance lives in a separate
// field. Absent profile data must stay absent, including on fallback.
export function recorded(rating,percentile){
  assert(rating===null||Number.isFinite(rating));
  assert(percentile===null||Number.isFinite(percentile)&&percentile>=0&&percentile<=1);
  return {recordedStrength:rating,gamePercentile:percentile};
}
