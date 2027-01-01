import assert from 'node:assert/strict';
import {hash} from '../E281-paired-accuracy/panel.mjs';
import {forecast,train,pinball} from './quantile.mjs';

export const fold=i=>{
  assert(Number.isSafeInteger(i)&&i>=0);
  return parseInt(hash('E380:'+i).slice(0,8),16)%5;
};

export function variation({direct,q,x}){
  assert(direct.length===3&&q.length===3&&x.single.length===3);
  assert(direct.every(Number.isFinite));
  const avg=direct.reduce((s,v)=>s+v,0)/3;
  const sd=Math.sqrt(direct.reduce((s,v)=>s+(v-avg)**2,0)/3);
  let total=0;
  const counts=x.single.map(({eligibleCount},i)=>{
    const n=q[i].n;
    assert(Number.isSafeInteger(n)&&n>=10&&n<=200);
    total+=n;
    assert(Number.isFinite(eligibleCount)&&eligibleCount>=0);
    const v=Math.expm1(eligibleCount),k=Math.round(v);
    assert(k>=0&&k<=n&&Math.abs(v-k)<1e-8);
    return k;
  });
  const result={spread:Math.log1p(sd/100),weakest:Math.log1p(Math.min(...counts)),
    share:counts.reduce((s,n)=>s+n,0)/total};
  assert(Object.values(result).every(Number.isFinite));
  return result;
}

const arms=['control','candidate'];
const both=f=>Object.fromEntries(arms.map(a=>[a,f(a)]));
const folds=[0,1,2,3,4];

export function rotation(general,f){
  assert(folds.includes(f));
  const fit=[],held=[];
  for(const [i,row] of general.entries()){
    assert.equal(row.sample,'general');
    if(fold(i)===f)held.push(i);else fit.push(row);
  }
  assert(fit.length&&held.length);
  const model=both(arm=>train(fit,arm==='candidate'));
  const saved=JSON.parse(JSON.stringify(model));
  function predict(x){
    return both(arm=>{
      const forecasts=forecast(x,model[arm]);
      assert.deepEqual(forecasts,forecast(x,saved[arm]));
      return forecasts;
    });
  }
  const scores=held.map(i=>({i,...predict(general[i])}));
  return {model,scores,predict,n:fit.length};
}

export function crossfit(rows,done=()=>{}){
  const general=rows.filter(r=>r.sample==='general');
  const extra=rows.filter(r=>r.sample!=='general');
  assert(extra.every(r=>['below','lower'].includes(r.sample)));
  const out=Array(general.length),models=[],counts=[];
  const supplemental=extra.map(()=>both(()=>[0,0]));
  for(const f of folds){
    const {model,scores,predict,n}=rotation(general,f);
    for(const {i,control,candidate} of scores){
      assert(!out[i]&&fold(i)===f);
      out[i]={control,candidate};
    }
    for(const [i,r] of extra.entries()){
      const values=predict(r);
      for(const arm of arms)for(let k=0;k<2;k++)supplemental[i][arm][k]+=values[arm][k];
    }
    models.push(model);
    counts.push({f,fit:n,held:scores.length});
    done(f,counts.at(-1));
  }
  assert(!out.includes(undefined));
  for(const v of supplemental)for(const arm of arms)v[arm]=v[arm].map(x=>x/5);
  return {models,counts,out,supplemental};
}

export function score({B,y},pred){
  assert(Number.isFinite(B)&&Number.isInteger(y)&&y>0&&y<2500);
  const u=y-B;
  const values=both(arm=>{
    const [l,h]=pred[arm];
    const lower=pinball(u-l,.05),upper=pinball(u-h,.95);
    return {lower,upper,joint:lower+upper,below:Number(u<l),above:Number(u>h),crossed:Number(l>h)};
  });
  return {y,...values};
}

const bands=['below','lower','midLow','midHigh','upper','high'];
const band=y=>bands[[800,1000,1400,1800,2000].filter(c=>y>=c).length];
const loss=['lower','upper','joint'];
const each=(list,f)=>Object.fromEntries(list.map(k=>[k,f(k)]));

// Keep every re-sampled pair together. The same stratum draws contribute
// to the corresponding natural group and its pooled summaries.
export function report(rows,{out,supplemental},reps=5000){
  assert(Number.isInteger(reps)&&reps>0);
  const general=rows.filter(r=>r.sample==='general'),extra=rows.filter(r=>r.sample!=='general');
  assert.equal(out.length,general.length);assert.equal(supplemental.length,extra.length);
  const supplements=['extraBelow','extraLower'];
  const groups=each([...bands,...supplements],()=>[]);
  general.forEach((r,i)=>groups[band(r.y)].push(score(r,out[i])));
  extra.forEach((r,i)=>{
    const j=bands.indexOf(band(r.y));assert(j<2&&bands[j]===r.sample);
    groups[supplements[j]].push(score(r,supplemental[i]));
  });
  let seed=380;
  const draws=each(Object.keys(groups),key=>{
    const list=groups[key],n=list.length;
    const gain=list.map(r=>[r.control.lower-r.candidate.lower,r.control.upper-r.candidate.upper]);
    const lower=new Float64Array(reps),upper=new Float64Array(reps);
    for(let i=0;i<reps;i++)for(let j=0;j<n;j++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const a=gain[Math.floor(seed/4294967296*n)];
      lower[i]+=a[0];upper[i]+=a[1];
    }
    return {lower,upper};
  });
  function summary(keys){
    const list=keys.flatMap(k=>groups[k]),n=list.length;
    const support=n>=50&&keys.every(k=>groups[k].length>=2);
    const mean=f=>n?list.reduce((s,r)=>s+f(r),0)/n:null;
    const totals=both(arm=>each([...loss,'below','above','crossed'],m=>mean(r=>r[arm][m])));
    const gains=each(loss,m=>{
      const point=mean(r=>r.control[m]-r.candidate[m]);
      if(!support)return {point,lower:null,upper:null};
      const pooled=new Float64Array(reps);
      for(const key of keys){
        const {lower,upper}=draws[key];
        for(let i=0;i<reps;i++)pooled[i]+=m==='joint'?lower[i]+upper[i]:draws[key][m][i];
      }
      pooled.sort();
      const cut=Math.floor(reps*.025);
      return {point,lower:pooled[cut]/n,upper:pooled[reps-1-cut]/n};
    });
    return {n,support,...totals,gains};
  }
  const tables={general:summary(bands),under2000:summary(bands.slice(0,5)),
    ...each(Object.keys(groups),k=>summary([k]))};
  const protectedKeys=bands.slice(0,4);
  const unresolved=['under2000',...protectedKeys].filter(k=>!tables[k].support);
  const failures=protectedKeys.flatMap(k=>loss.filter(m=>tables[k].gains[m].point<0).map(m=>k+' '+m));
  const primary=tables.under2000.gains.joint.lower>0;
  const intermediateLimits=['midLow','midHigh'].every(k=>tables[k].gains.joint.lower>0);
  return {tables,screen:{primary,intermediateLimits,failures,unresolved,
    pass:primary&&!failures.length&&!unresolved.length}};
}
