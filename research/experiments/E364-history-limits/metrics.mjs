import assert from 'node:assert/strict';
import {blocks,shared} from './limits.mjs';

const each=(keys,fn)=>Object.fromEntries(keys.map(k=>[k,fn(k)]));
const avg=(a,f)=>a.length?a.reduce((s,x)=>s+Number(f(x)),0)/a.length:null;
const count=(rows,f)=>rows.filter(f).length;
const near=(x,y)=>assert(Math.abs(x-y)<1e-8);
const scales=['raw','shown'];
const levels=['original','later'];
const names=['below','lower','midLow','midHigh','upper','high'];
const band=y=>names[[800,1000,1400,1800,2000].filter(c=>y>=c).length];
const means=['first','late','actual','minimum','quantization','excess','gain','ceiling','guardGain',
  'visibleGain','remaining','firstTerm','cancellation','rounding','residual'];
const events=['highBoth','lowBoth','opposed','touch','cut','raise','tie','further','wrongRaise',
  'hurt','hurt100','escaped','boundary'];

// Same order of additions and same E297 draw for every component of a player.
export function paired(rows,functions){
  const keys=Object.keys(functions),n=rows.length,p=keys.length;
  const stats=each(keys,k=>({mean:avg(rows,functions[k]),lower:null,upper:null}));
  if(n<2)return stats;
  const raw=new Float64Array(n*p);
  const event=new Array(p).fill(true),constant=new Array(p).fill(true);
  for(let i=0;i<n;i++)for(let k=0;k<p;k++){
    const v=functions[keys[k]](rows[i]);
    if(typeof v!=='boolean')event[k]=false;
    assert(Number.isFinite(Number(v)));
    raw[i*p+k]=Number(v);
    if(raw[i*p+k]!==raw[k])constant[k]=false;
  }
  const replicates=20000,draws=keys.map(()=>new Float64Array(replicates)),sums=new Float64Array(p);
  let seed=297;
  for(let i=0;i<replicates;i++){
    sums.fill(0);
    for(let j=0;j<n;j++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const start=Math.floor(seed/4294967296*n)*p;
      for(let k=0;k<p;k++)sums[k]+=raw[start+k];
    }
    for(let k=0;k<p;k++)draws[k][i]=sums[k]/n;
  }
  for(const [k,d] of draws.entries()){
    if(event[k]&&constant[k])continue;
    d.sort();
    stats[keys[k]].lower=d[250];stats[keys[k]].upper=d[19749];
  }
  return stats;
}

function uncertainty(a){
  const f={drift:r=>r.drift,absoluteDrift:r=>Math.abs(r.drift)};
  for(const s of scales){
    for(const k of ['gain','ceiling','guardGain','visibleGain','remaining','minimum','firstTerm',
      'cancellation','opposed','further','wrongRaise','hurt','hurt100']){
      f[s+'_'+k]=r=>r[s].original[k];
    }
    for(const k of ['gain','ceiling','further','wrongRaise','hurt100'])f[s+'_later_'+k]=r=>r[s].later[k];
    for(const k of ['deltaGain','deltaCeiling'])f[s+'_'+k]=r=>r[s][k];
  }
  return paired(a,f);
}

function summary(rows){
  const numeric=each(means,k=>avg(rows,r=>r[k]));
  const counts=each(events,k=>count(rows,r=>r[k]));
  assert.equal(counts.lowBoth+counts.highBoth+counts.opposed+counts.touch,rows.length);
  assert.equal(counts.cut+counts.raise+counts.tie,rows.length);
  if(rows.length)near(numeric.gain,numeric.firstTerm+numeric.cancellation+numeric.rounding+numeric.residual);
  return {...numeric,counts};
}

function group(a,ci){
  const byScale=each(scales,s=>({
    ...each(levels,l=>summary(a.map(r=>r[s][l]))),
    deltaGain:avg(a,r=>r[s].deltaGain),deltaCeiling:avg(a,r=>r[s].deltaCeiling)
  }));
  const detail=ci?uncertainty(a):null;
  const margin=x=>!Number.isFinite(x)?null:{five:x>=-5,zero:x>=0};
  return {n:a.length,general:count(a,r=>r.general),
    drift:avg(a,r=>r.drift),absoluteDrift:avg(a,r=>Math.abs(r.drift)),
    ...byScale,limits:shared(a),laterLimits:shared(a.map(r=>({...r,y:r.fourth}))),
    intervals:detail,lowerMargins:detail?each(scales,s=>margin(detail[s+'_gain'].lower)):null};
}

function analyze(rows,key){
  const a=rows.map(({general,fold,ratings,[key]:values})=>({general,fold,
    ...blocks(values,ratings[0],ratings[3])}));
  const general=a.filter(r=>r.general),ci=key==='direct';
  const groups={general:group(general,ci),under2000:group(general.filter(r=>r.y<2000),ci),
    upperCombined:group(a.filter(r=>r.y>=1800),ci)};
  for(const name of names){
    const members=a.filter(r=>band(r.y)===name);
    groups[name]=group(members,ci);
    groups[name+'General']=group(members.filter(r=>r.general),false);
  }
  const byFold=each([0,1,2,3,4],fold=>{
    const f=general.filter(r=>r.fold===fold);
    return {n:f.length,...each(scales,s=>summary(f.map(r=>r[s].original)))};
  });
  return {groups,byFold};
}
export function report(rows){
  const methods=each(['direct','base','shipped'],k=>analyze(rows,k));
  const {general,below}=methods.direct.groups;
  const enough=general.n>=1000&&below.n>=75;
  const raw=general.raw.original;
  const conclusion={enough,shortfall:Math.max(0,75-below.n),
    generalTargetImpossible:raw.ceiling===null?null:raw.ceiling<10,
    constantPositiveViolatesLowerGuard:general.limits?general.limits.rawDown>0:null,
    constantPositiveViolatesEitherGuard:general.limits?!general.limits.rawPositive:null};
  return {methods,conclusion};
}

export function parity(results,prior){
  for(const [method,{groups}] of Object.entries(results.methods)){
    for(const [key,g] of Object.entries(groups)){
      const source=prior.groups[key];
      assert.equal(source.n,g.n);
      if(!g.n)continue;
      for(const s of scales){
        const {estimates,vsThree,fourthTarget}=source[method][s];
        const {original:r,later}=g[s];
        near(r.first,estimates[3].mae);near(r.late,estimates.late.mae);near(r.actual,estimates[6].mae);
        near(r.gain,vsThree[6].gain);
        near(later.first,fourthTarget.early.mae);near(later.late,fourthTarget.late.mae);
        near(later.first-later.late,fourthTarget.delta.gain);
        assert.equal(r.counts.further,vsThree[6].further);
        assert.equal(r.counts.hurt100,vsThree[6].hurt100);
        assert.equal(r.counts.hurt,vsThree[6].worse);
        if(g.intervals&&g.n>=2){
          const c=g.intervals[s+'_gain'],d=vsThree[6].interval;
          near(c.lower,d.lower);near(c.upper,d.upper);
        }
      }
    }
  }
}
