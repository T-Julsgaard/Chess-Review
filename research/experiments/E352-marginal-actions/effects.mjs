import assert from 'node:assert/strict';
import {audit} from '../E322-weighted-histories/audit.mjs';
import {unsafe} from '../E325-population-histories/guard.mjs';
import {grid} from '../E336-direction-risk/model.mjs';
import {each,shifts,gain,band} from '../E345-action-values/actions.mjs';
import {issue,zero,paired} from './policy.mjs';

const names=['generalBelow','lower','midLow','midHigh','upper','high','under2000','general'];
const ratio=(x,n)=>n?x/n:null;
const scale={raw:x=>x,shown:grid};
const group=(rows,k)=>rows.filter(r=>k==='general'||(k==='under2000'?r.y<2000:k===names[band(r.y)]));
const overshoot=(b,c,y,f)=>f(b)>f(y)&&f(c)<f(y)&&gain(f(b),f(c),y)<0;

export function harm(rows,f) {
  function count(weight) {
    let n=0,further=0,points=0,harmfulOvershoots=0,excess=0,improvement=0;
    for(const {base,next,y,weight:w} of rows) {
      const x=weight?w:1;
      n+=x;
      const a=f(base),b=f(next),d=gain(a,b,y);
      improvement+=x*d;
      if(a<=f(y)&&b<a){further+=x;points+=x*(a-b);}
      if(overshoot(base,next,y,f)){harmfulOvershoots+=x;excess-=x*d;}
    }
    return {further,points,harmfulOvershoots,excess,gain:ratio(improvement,n)};
  }
  return {sampled:count(false),weighted:count(true)};
}

export function evidence(rows,reps=0) {
  const table=audit(rows,reps);
  const extra=each(names,key=>{
    const part=group(rows,key);
    assert.equal(part.length,table[key].n);
    const severity=each(Object.keys(scale),s=>{
      const result=harm(part,scale[s]);
      assert.equal(result.sampled.further,table[key][s].sampled.further);
      assert(result.sampled.harmfulOvershoots<=table[key][s].sampled.crossed);
      return result;
    });
    const actions=each([0,...shifts],a=>part.filter(r=>Math.round(r.next-r.base)===a).length);
    return {severity,actions};
  });
  return {table,extra};
}

// Concordance within predeclared strata of winner amount and winner score.
// Pairs share players. Count unique participants and do not infer sample size
// from the number of comparisons.
export function concordance(rows,key,risk) {
  assert(['veto','raw','shown'].includes(risk));
  const strata=new Map();
  let positive=0,n=0;
  for(const r of rows) {
    const {amount,steps}=r.paths[key];
    if(![-150,-300].includes(amount)) continue;
    const winner=steps[0].winner,bin=amount+'/'+Math.floor(4*winner);
    const bad=risk==='veto'?unsafe(r.B,r.B+amount,r.y):overshoot(r.B,r.B+amount,r.y,scale[risk]);
    const marginal=risk==='veto'?steps[0].marginal:Math.min(...steps.map((s,i)=>s.marginal-i/8));
    if(!strata.has(bin)) strata.set(bin,{safe:[],bad:[]});
    strata.get(bin)[bad?'bad':'safe'].push({winner,marginal,w:r.weight});
    positive+=Number(bad);
    n++;
  }
  let pairs=0,weight=0,inPairs=0,cells=0,first=0,second=0;
  for(const {safe,bad} of strata.values()) {
    if(!safe.length||!bad.length) continue;
    cells++;
    inPairs+=safe.length+bad.length;
    for(const a of safe) for(const b of bad) {
      const w=a.w*b.w;
      pairs++;
      weight+=w;
      first+=w*(.5+.5*Math.sign(a.winner-b.winner));
      second+=w*(.5+.5*Math.sign(a.marginal-b.marginal));
    }
  }
  return {n,positive,inPairs,cells,pairs,weight,winner:ratio(first,weight),
    marginal:ratio(second,weight),difference:ratio(second-first,weight)};
}

// Fixed zero hurdle. Every policy in a cell sees the exact same players.
function matched(rows,key) {
  const actions={original:p=>p.amount,winner:p=>issue(p,'winner',zero),
    marginal:p=>issue(p,'marginal',zero),noFallback:p=>issue(p,'marginal',zero,false)};
  return each(shifts,a=>{
    const cases=rows.filter(r=>r.paths[key].amount===a);
    const policies=each(Object.keys(actions),mode=>{
      const part=paired(cases,r=>r.B+actions[mode](r.paths[key]));
      const retained=part.filter(r=>Math.round(r.next-r.base)===a).length;
      const deferred=part.filter(r=>r.next===r.base).length;
      const veto=part.filter(r=>unsafe(r.base,r.next,r.y)).length;
      for(const r of part) {
        const d=Math.round(r.next-r.base);
        assert(!d||Math.sign(d)===Math.sign(a)&&Math.abs(d)<=Math.abs(a));
        if(d) assert.equal(unsafe(r.base,r.next,r.y),unsafe(r.base,r.base+a,r.y));
      }
      return {retained,deferred,reduced:part.length-retained-deferred,veto,
        raw:harm(part,scale.raw),shown:harm(part,scale.shown)};
    });
    return {n:cases.length,weight:cases.reduce((s,r)=>s+r.weight,0),...policies};
  });
}
export function diagnostics(rows,key) {
  return each(['general','generalBelow','lower','midLow','midHigh'],k=>{
    const subset=group(rows,k);
    return {amounts:matched(subset,key),
      risk:each(['veto','raw','shown'],risk=>concordance(subset,key,risk))};
  });
}
