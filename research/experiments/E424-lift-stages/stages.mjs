import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {each,bands,groups,near} from '../E386-order-scale/order.mjs';
import {models} from '../E414-single-player-rank/scale.mjs';
import {band,sum} from '../E415-direction-costs/direction.mjs';
import {policy} from '../E418-switch-benefit/score.mjs';
import {checks} from '../E422-upward-repairs/repair.mjs';

const common=['keep','natural','protected','voteNatural','voteProtected'];
const options={rank:common,history:[...common,'capNatural','capProtected','voteCapNatural','voteCapProtected']};
const names=Object.keys(groups).filter(b=>b!=='upperAll');
const stages=Object.keys(options);
const loss=(v,y)=>Math.abs(v-y);

export function choices({S,R,median,lifts}){
  assert(Number.isFinite(median)&&S<=R);
  const out=each(options[S===R?'rank':'history'],name=>{
    if(name==='keep'||(name.startsWith('vote')&&median<=R))return S;
    const value=name.toLowerCase().endsWith('natural')?lifts.natural:lifts.protected;
    assert(value>=S);
    return name.toLowerCase().includes('cap')?Math.min(value,R):value;
  });
  return out;
}

// Every convex combination of supporting planes remains an upper bound.
// Solve a small packing problem for the weights. Always re-evaluate the
// resulting combination on the original vertices, even after early exit.
export function planeBound(planes,trial){
  const n=planes[0].length,m=planes.length;
  assert(planes.every(v=>v.length===n&&v.every(Number.isFinite)));
  const low=Math.min(...planes.map(v=>Math.min(...v)));
  const span=Math.max(...planes.map(v=>Math.max(...v)))-low;
  if(!span){if(trial)trial[0]=1;return low;}
  const rows=Array.from({length:n+1},()=>new Float64Array(m+n+1));
  const rhs=m+n,basis=[];
  for(let i=0;i<n;i++){
    basis.push(i+m);
    for(let j=0;j<m;j++)rows[i][j]=1+(planes[j][i]-low)/span;
    rows[i][m+i]=1;rows[i][rhs]=1;
  }
  rows[n].fill(-1,0,m);
  for(let iter=0;iter<500;iter++){
    const col=rows[n].findIndex((v,j)=>j<rhs&&v< -1e-10);
    if(col<0)break;
    let pivot=-1,best=Infinity;
    for(let i=0;i<n;i++){
      if(rows[i][col]<=1e-10)continue;
      const ratio=rows[i][rhs]/rows[i][col];
      if(ratio<best){best=ratio;pivot=i;}
    }
    if(pivot<0)break;
    const p=rows[pivot],d=p[col];
    for(let j=0;j<=rhs;j++)p[j]/=d;
    basis[pivot]=col;
    for(let i=0;i<=n;i++)if(i!==pivot){
      const f=rows[i][col];
      for(let j=0;j<=rhs;j++)rows[i][j]-=f*p[j];
    }
  }
  if(trial){
    const dual=Array.from(rows[n].slice(m,rhs),v=>Math.max(0,v)),norm=sum(dual,v=>v);
    assert(norm>0&&Number.isFinite(norm));
    for(let i=0;i<n;i++)trial[i]=dual[i]/norm;
  }
  const weights=basis.map((j,i)=>j<m?Math.max(0,rows[i][rhs]):0);
  const total=sum(weights,v=>v);
  assert(total>0&&Number.isFinite(total));
  return Math.max(...Array.from({length:n},(_,k)=>weights.reduce((v,w,i)=>
    w?v+w/total*planes[basis[i]][k]:v,0)));
}

export function tangent(rows,n,steps=128){
  assert(n>=1&&steps>=1);
  const values=rows.map(r=>r.values[0]);
  const planes=[];
  let upper=Infinity,lower=-Infinity;
  for(let t=0;t<steps;t++){
    const slopes=Array(n).fill(0);
    let at=0;
    for(let i=0;i<rows.length;i++){
      const r=rows[i],v=values[i];
      assert(r.w>=0&&r.values.length===n);
      at+=r.w*(loss(r.ref,r.y)-loss(v,r.y));
      const slope=Math.sign(r.y-v)*r.w;
      for(let j=0;j<n;j++)slopes[j]+=slope*(r.values[j]-v);
    }
    planes.push(slopes.map(v=>at+v));
    const best=Math.max(...slopes),j=slopes.indexOf(best);
    upper=Math.min(upper,at+best);
    lower=Math.max(lower,at);
    for(let i=0;i<rows.length;i++)values[i]+=2/(t+2)*(rows[i].values[j]-values[i]);
    if(upper-lower<1e-9)break;
  }
  for(let iter=0;iter<32;iter++){
    const trial=Array(n).fill(0);
    upper=Math.min(upper,planeBound(planes,trial));
    if(upper-lower<1e-8)break;
    const plane=Array(n).fill(0);
    let at=0;
    for(const r of rows){
      const v=trial.reduce((s,p,j)=>s+p*r.values[j],0);
      const term=r.w*(loss(r.ref,r.y)-loss(v,r.y)),slope=r.w*Math.sign(r.y-v);
      at+=term;
      for(let j=0;j<n;j++)plane[j]+=term+slope*(r.values[j]-v);
    }
    lower=Math.max(lower,at);
    planes.push(plane);
  }
  for(let j=0;j<n;j++){
    const v=sum(rows,r=>r.w*(loss(r.ref,r.y)-loss(r.values[j],r.y)));
    assert(v<=upper+1e-7);
    lower=Math.max(lower,v);
  }
  assert(upper+1e-7>=lower);
  return {upper,lower};
}

function certify(rows,prior,b){
  const rates=[0,...Array.from({length:9},(_,j)=>2**(j-6))];
  const audit=rates.map(multiplier=>{
    const endpoints=each(stages,s=>{
      const terms=rows.filter(r=>r.stage===s&&(r.b===b||r.b==='lower')).map(r=>({
        y:r.y,values:Object.values(r.menu),ref:r.b===b?r.R:r.B,
        w:r.b===b?1/prior[b].n:multiplier/prior.lower.n
      })).filter(t=>t.w>0);
      return tangent(terms,options[s].length);
    });
    const margin=multiplier*prior.lower.required;
    return {multiplier,upper:sum(stages,s=>endpoints[s].upper)-margin,
      lower:sum(stages,s=>endpoints[s].lower)-margin};
  });
  const best=audit.reduce((a,b)=>a.upper<=b.upper?a:b);
  return {alone:audit[0],best,excluded:best.upper< -1e-7};
}

function part(rows,from,to,n){
  const diffs=rows.map(r=>loss(display(from(r)),r.y)-loss(display(to(r)),r.y));
  const changed=rows.filter(r=>display(from(r))!==display(to(r))).length;
  return {changed,worse:diffs.filter(v=>v<0).length,gain:sum(diffs,x=>x)/n};
}

export function split(rows,key){
  const rank=rows.filter(r=>r.S===r.R),history=rows.filter(r=>r.S<r.R);
  const S=r=>r.S,V=r=>r.menu[key],C=r=>Math.min(r.R,V(r)),n=rows.length;
  const total=part(rows,S,V,n),early=part(rank,S,V,n);
  const back=part(history,S,C,n),above=part(history,C,V,n);
  near(total.gain,early.gain+back.gain+above.gain);
  return {total,early,back,above,history:part(history,S,V,n)};
}

function effects(rows,stage,option,D){
  const keys=['B','R','furtherB','furtherR','tieB','tieR'];
  const by=each(bands,()=>each(keys,()=>0));
  for(const r of rows){
    if(r.stage!==stage)continue;
    const v=D(r.menu[option]),g=by[r.b];
    for(const k of ['B','R']){
      const ref=D(r[k]);
      g[k]+=loss(ref,r.y)-loss(v,r.y);
      g['further'+k]+=Number(v<ref&&ref<=r.y);
      g['tie'+k]+=Number(D===display&&v<ref&&ref===display(r.y));
    }
  }
  return each(names,b=>each(keys,k=>sum(groups[b],g=>by[g][k])));
}

function combine(scales,a,b,prior){
  const tables=each(['grid','raw'],s=>each(names,g=>{
    const P=scales[s].rank[a][g],Q=scales[s].history[b][g];
    const {n,required}=prior[s].table[g];
    return {n,required,...each(Object.keys(P),k=>P[k]+Q[k])};
  }));
  const compact=each(['grid','raw'],s=>{
    const t=tables[s],{furtherB,furtherR,tieB,tieR}=t.general;
    return {B:bands.slice(0,4).map(b=>t[b].B/t[b].n),
      R:bands.slice(2,4).map(b=>t[b].R/t[b].n),furtherB,furtherR,tieB,tieR};
  });
  return {rank:a,history:b,...compact,checks:checks(tables)};
}

export function report(held,baseline,reference){
  return each(models,key=>{
    const rows=held.map(r=>{
      const S=policy(r,key,'protected'),R=r[key];
      const menu=choices({S,R,median:r.median,lifts:r.lifts[key]});
      return {S,R,B:r.B,y:r.y,b:band(r.y),stage:S===R?'rank':'history',menu};
    });
    const prior=baseline.results[key].protected.scales;
    const effectsBy=each(['grid','raw'],s=>each(stages,k=>each(options[k],o=>
      effects(rows,k,o,s==='grid'?display:x=>x))));
    const pairs=common.flatMap(a=>options.history.map(b=>combine(effectsBy,a,b,prior)));
    for(const o of common.slice(0,3)){
      const score=pairs.find(p=>p.rank===o&&p.history===o);
      for(const s of ['grid','raw']){
        const earlier=reference.results[key][o].scales[s];
        for(const [j,g] of bands.slice(0,4).entries())near(score[s].B[j],earlier[g].B.gain);
        for(const k of ['B','R'])assert.equal(score[s]['further'+k],earlier.general[k].further);
      }
    }
    const parts=each(common.slice(1),o=>each(names,b=>split(rows.filter(r=>groups[b].includes(r.b)),o)));
    const bounds=each(['midLow','midHigh'],b=>certify(rows,prior.raw.table,b));
    const sparse=bands.filter(b=>prior.raw.table[b].n<100);
    return {parts,pairs,bounds,sparse,passed:sparse.length?0:pairs.filter(p=>p.checks.feasible).length};
  });
}
