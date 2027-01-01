import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {audit} from '../E322-weighted-histories/audit.mjs';
import {fold} from '../E380-tail-information/tails.mjs';
import {each,byFold,groups,exchange,paired,attribution,near} from './order.mjs';

const controls=['B','independent','sham'];
const keys=Object.keys(groups);
const bin=y=>y<800?'below':y<1000?'lower':y<1400?'midLow':y<1800?'midHigh':y<2000?'upper':'high';
const categories=[...keys,'belowVsMidLow','lowerVsMidLow'];
const empty=()=>({pairs:0,correctC:0,correctR:0,tiedC:0,tiedR:0,better:0,worse:0});

function add(cell,c,r){
  cell.pairs++;
  if(c>0)cell.correctC++;else if(!c)cell.tiedC++;
  if(r>0)cell.correctR++;else if(!r)cell.tiedR++;
  if(c<r)cell.better++;else if(c>r)cell.worse++;
}
function pair(cell,c,r,wide){
  add(cell.all,c,r);
  if(wide)add(cell.wide,c,r);
}

// Evaluate rankings only after both transformations are fixed. Ratings
// equal on the two sides imply no preferred ordering and are excluded.
export function concordance({C,R},targets,folds){
  const cells=each(categories,()=>({all:empty(),wide:empty()}));
  const bands=targets.map(bin);
  for(const ids of byFold(folds))for(let i=0;i<ids.length;i++){
    const a=ids[i],y=targets[a];
    for(let j=0;j<i;j++){
      const b=ids[j],z=targets[b];
      if(y===z)continue;
      const sign=y>z?1:-1,wide=Math.abs(y-z)>=200;
      const c=sign*Math.sign(C[a]-C[b]),r=sign*Math.sign(R[a]-R[b]);
      pair(cells.general,c,r,wide);
      if(y<2000&&z<2000)pair(cells.under2000,c,r,wide);
      if(y>=1800&&z>=1800)pair(cells.upperAll,c,r,wide);
      const left=bands[a],right=bands[b];
      if(left===right)pair(cells[left],c,r,wide);
      else if(left==='midLow'||right==='midLow'){
        const small=left==='midLow'?right:left;
        if(small==='below')pair(cells.belowVsMidLow,c,r,wide);
        if(small==='lower')pair(cells.lowerVsMidLow,c,r,wide);
      }
    }
  }
  for(const item of Object.values(cells))for(const x of Object.values(item)){
    const {pairs:n}=x;
    x.C=n?(x.correctC+.5*x.tiedC)/n:null;
    x.R=n?(x.correctR+.5*x.tiedR)/n:null;
    x.change=n?x.R-x.C:null;
  }
  return cells;
}

export function safety(base,next,targets){
  const t=audit(targets.map((y,i)=>({weight:1,y,base:base[i],next:next[i]})));
  const further={raw:t.general.raw.sampled.further,shown:t.general.shown.sampled.further};
  const middle=each(['midLow','midHigh'],k=>{
    const a=t[k];
    const count=x=>targets.reduce((s,y,i)=>s+Number(bin(y)===k&&display(x[i])<800),0);
    const raw=a.gain.gain,shown=a.base.shownMae-a.next.shownMae;
    return {n:a.n,baseSub800:count(base),nextSub800:count(next),raw,shown,
      regression:a.n?raw<0||shown<0:null};
  });
  const veto=!!(further.raw||further.shown||middle.midLow.regression||middle.midHigh.regression);
  const bands=each(keys,k=>{
    const {n,base,next,raw,shown}=t[k];
    return {n,base,next,raw:raw.sampled,shown:shown.sampled};
  });
  return {further,middle,veto,bands};
}

export function match(audit,prior){
  for(const k of keys){
    const t=audit[k],p=prior[k];
    assert.equal(t.n,p.n);
    near(t.total.mean,p.gain.gain);
    for(const key of ['lower','upper'])near(t.total[key],p.gain[key]);
  }
}

export function diagnose(general,prior,reps=5000){
  assert(general.length&&general.every(r=>r.sample==='general'));
  const folds=general.map((_,i)=>fold(i));
  const forecasts=k=>general.map(row=>row.values[0][k]);
  const R=forecasts('repeated'),B=forecasts('B');
  const exchanges=each(controls,k=>exchange(forecasts(k),R,folds));
  const targets=general.map(r=>r.y);
  return each(controls,k=>{
    const values=exchanges[k],gains=paired(values,targets,reps);
    match(gains,prior.one.vs[k]);
    const versus=(base,names)=>each(names,m=>safety(base,values[m],targets));
    const checks=versus(values.C,['R','O','S']);
    for(const g of keys){
      const record=prior.one.vs[k][g],current=checks.R.bands[g];
      assert.deepEqual(current.base,record.base);
      assert.deepEqual(current.next,record.next);
      for(const scale of ['raw','shown'])assert.deepEqual(current[scale],record[scale].sampled);
    }
    const safetyVsB=k==='B'?null:versus(B,['O','S']);
    return {spread:values.spread,gains,below2000:attribution(gains.under2000),
      rank:concordance(values,targets,folds),checks,safetyVsB};
  });
}
