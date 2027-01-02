import assert from 'node:assert/strict';
import {each} from '../E371-comparable-loss/loss.mjs';
import {edit} from '../E467-mating-decision/mate.mjs';

export const methods=['global','length','prior','joint'];
const options=[...methods,'account'];
const count=(rows,f)=>rows.filter(f).length;
const flag=p=>p===null?null:p>=.9?1:p<=.1?-1:0;
const sign=d=>d>=.05-1e-12?1:d<=-.05+1e-12?-1:0;
export function direction([a,b,c]){
  const both=[sign(a.rate-c.rate),sign(b.rate-c.rate)];
  const pooled=(a.adverse+b.adverse)/(a.n+b.n);
  const primary=sign(pooled-c.rate);
  const strong=both[0]===both[1]?both[0]:0;
  if(strong)assert.equal(strong,primary);
  return {primary,strong,tie:Math.abs(pooled-c.rate)<1e-12};
}
export function input(first,second,n,rms){
  assert([first,second,rms].every(Number.isFinite)&&n>=10&&Number.isInteger(n));
  assert(rms>=0&&rms<=100);
  return {prior:(first+second)/2,len:Math.log2(n),rms};
}
export function rank(x,refs,excluded){
  const mass=[0,0,0,0],sq=[0,0,0,0],under=[0,0,0,0];
  const weights=[1,0,0,0];
  for(const r of refs){
    if(excluded===r.fold)continue;
    weights[1]=Math.exp(-.5*((r.len-x.len)/.5)**2);
    weights[2]=Math.exp(-.5*((r.prior-x.prior)/200)**2);
    weights[3]=weights[1]*weights[2];
    const hit=r.rms<x.rms?1:r.rms===x.rms?.5:0;
    for(let i=0;i<4;i++){
      const w=weights[i];
      mass[i]+=w;sq[i]+=w*w;under[i]+=w*hit;
    }
  }
  return Object.fromEntries(methods.map((key,i)=>{
    const n=sq[i]>0?mass[i]**2/sq[i]:0;
    const p=n>=20?(under[i]/mass[i]*n+.5)/(n+1):null;
    assert(p===null||(p>0&&p<1));
    return [key,{p,n}];
  }));
}
export function sameVolume(rows){
  const set=rows.filter(v=>v.joint!==null&&v.global!==null);
  const sorted=set.map(r=>r.global).sort((a,b)=>a-b);
  const choose=dir=>{
    const n=count(set,r=>flag(r.joint)===dir);
    const order=dir>0?sorted.slice().reverse():sorted;
    if(!n)return ()=>false;
    const cut=order[n-1],split=order[n]===cut;
    return v=>dir*(v-cut)>0||(!split&&v===cut);
  };
  const top=choose(1),bottom=choose(-1);
  return set.map(v=>{
    assert(!(top(v.global)&&bottom(v.global)));
    return {...v,matched:top(v.global)?1:bottom(v.global)?-1:0};
  });
}
function measure(rows,key,criterion){
  const get=v=>key==='matched'?v.matched:flag(v[key]);
  const unsupported=count(rows,v=>get(v)===null);
  const tails=each(['high','low'],k=>{
    const d=k==='high'?1:-1;
    const selected=rows.filter(v=>get(v)===d);
    const right=count(selected,v=>v[criterion]===d),wrong=count(selected,v=>v[criterion]===-d);
    return {n:selected.length,right,wrong,inconclusive:selected.length-right-wrong};
  });
  const right=tails.high.right+tails.low.right,wrong=tails.high.wrong+tails.low.wrong;
  return {unsupported,neutral:rows.length-unsupported-tails.high.n-tails.low.n,...tails,right,wrong,net:right-wrong};
}
export function change(rows,kind,seed){
  const delta=rows.map(v=>{
    if(!v.primary)return 0;
    const wanted=kind==='right'?v.primary:-v.primary;
    return Number(flag(v.joint)===wanted)-Number(flag(v.global)===wanted);
  });
  const n=rows.length,total=delta.reduce((a,b)=>a+b,0);
  let ci=null;
  if(n>=40&&delta.some(x=>x!==delta[0])){
    const draws=new Float64Array(5000);
    for(let i=0;i<draws.length;i++){
      let d=0;
      for(let j=0;j<n;j++){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        d+=delta[Math.floor(seed/2**32*n)];
      }
      draws[i]=d/n;
    }
    draws.sort();
    if(draws[124]<draws[4874])ci=[draws[124],draws[4874]];
  }
  return {total,perPlayer:n?total/n:null,ci};
}

// E325 and E453 preserve the validated chronological order of each triple.
// Only E315 games 1–2 and the game's own n and RMS enter the prediction.
export function references(raw,rows,reference,inputs,folds){
  const pool=[];
  let j=0;
  for(const r of raw){
    const sample=r.role==='cal'?'cal':r.sample==='general'?'general':'supplement';
    assert(['cal','fit'].includes(r.role));
    const [first,second]=r.direct;
    if(sample==='general'){
      const i=pool.length*3;
      for(let t=0;t<3;t++){
        assert.equal(folds[i+t],folds[i]);
        assert.equal(r.gameY[t],reference[i+t].rating);
        assert.equal(r.q[t].n,inputs[i+t].length);
      }
      pool.push({...input(first,second,r.q[2].n,reference[i+2].rms),fold:folds[i]});
    }
    if(r.gameY[0]>=1800)continue;
    const p=rows[j++];
    assert.equal(p.sample,sample);
    assert.equal(p.pool,sample==='general'?pool.at(-1).fold:5);
    for(const [t,g] of p.games.entries()){
      assert.equal(r.gameY[t],g.y);assert.equal(r.direct[t],g.direct.raw);
      assert.equal(r.q[t].n,g.n);
    }
  }
  assert.equal(j,rows.length);assert.equal(pool.length,10000);
  return pool;
}
export function predict(p,refs){
  const [a,b,c]=p.games;
  const x=input(a.direct.raw,b.direct.raw,c.n,c.squares);
  const values=rank(x,refs,p.pool);
  return {...each(methods,k=>values[k].p),effective:values.joint.n};
}
export function summarize(rows,nextSeed){
  const match=sameVolume(rows);
  const main=each(options,k=>measure(rows,k,'primary'));
  const strict=each(options,k=>measure(rows,k,'strong'));
  const volume=each(['matched','joint'],k=>measure(match,k,'primary'));
  const diffs=each(['right','wrong'],k=>change(rows,k,nextSeed()));
  for(const k of Object.keys(diffs))assert.equal(diffs[k].total,main.joint[k]-main.global[k]);
  const keep=each(['high','low'],k=>({
    right:main.joint[k].right>=main.global[k].right,
    wrong:main.joint[k].wrong<=main.global[k].wrong}));
  const coverage=main.joint.unsupported<=main.global.unsupported;
  const volumeKept=volume.joint.net>=volume.matched.net;
  return {n:rows.length,minEffective:rows.length?Math.min(...rows.map(r=>r.effective)):null,
    favorable:count(rows,r=>r.primary>0),adverse:count(rows,r=>r.primary<0),ties:count(rows,r=>r.tie),
    bothFavorable:count(rows,r=>r.strong>0),bothAdverse:count(rows,r=>r.strong<0),
    main,strict,volume,diffs,keep,coverage,volumeKept,
    pass:!!rows.length&&coverage&&volumeKept&&Object.values(keep).every(v=>v.right&&v.wrong)};
}
export function evaluate(rows,edits,refs){
  assert.equal(edits.length,3*rows.length);
  const before=Date.now();
  const forecasts=rows.map((p,i)=>{
    const result=predict(p,refs);
    if(i===49){
      const seconds=(Date.now()-before)*rows.length/50000;
      console.log('pilot projection',Math.round(seconds));assert(seconds<1200);
    }
    return result;
  });
  const scored=rows.map((p,i)=>{
    const facts=p.games.map((g,t)=>edit(g,edits[i*3+t]).tactics);
    const account=p.games[2].rms.percentile;
    assert(account>0&&account<1);
    return {...forecasts[i],...direction(facts),account,band:p.band,sample:p.sample};
  });
  let seed=471;
  const stats=a=>summarize(a,()=>seed++);
  const bands=['below','lower','midLow','midHigh'];
  const samples=each(['cal','general','supplement'],s=>{
    const cells=s==='supplement'?bands.slice(0,2):bands;
    const a=scored.filter(r=>r.sample===s);
    assert(a.every(r=>cells.includes(r.band)));
    const byBand=each(cells,b=>stats(a.filter(r=>r.band===b)));
    const beginners=stats(a.filter(r=>bands.slice(0,2).includes(r.band)));
    const improves=beginners.diffs.right.total>=0&&beginners.diffs.wrong.total<0;
    return {byBand,beginners,improves,pass:improves&&cells.every(k=>byBand[k].pass)};
  });
  const combined=stats(scored.filter(r=>r.sample!=='supplement'));
  return {combined,samples,pass:samples.cal.pass&&samples.general.pass};
}
