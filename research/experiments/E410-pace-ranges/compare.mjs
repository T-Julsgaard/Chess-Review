import assert from 'node:assert/strict';
import {digest} from '../E404-pace-risk/risk.mjs';
import {measure,prepare,foldFit} from './ranges.mjs';

const names=['below','lower','midLow','midHigh','upper','high'];
const band=y=>names[[800,1000,1400,1800,2000].filter(c=>y>=c).length];
const each=(list,f)=>Object.fromEntries(list.map(k=>[k,f(k)]));
const keys=['lower','upper','combined','score','coverage','newPossible','resolvedPossible',
  'newEntire','resolvedEntire','newMiss','resolvedMiss'];

export function difference(a,b){
  const entered=k=>Number(!a[k]&&b[k]),left=k=>Number(a[k]&&!b[k]);
  return [a.lower-b.lower,a.upper-b.upper,a.combined-b.combined,a.score-b.score,
    b.cover-a.cover,entered('possible'),left('possible'),entered('entire'),left('entire'),
    left('cover'),entered('cover')];
}

function average(rows,arm){
  return each(Object.keys(rows[0][arm]),k=>rows.reduce((s,r)=>s+r[arm][k],0)/rows.length);
}

const zero=()=>new Float64Array(keys.length);
function add(a,b){
  for(let j=0;j<a.length;j++)a[j]+=b[j];
}

export function paired(rows,draws=5000){
  const groups=names.map(name=>rows.filter(r=>band(r.y)===name));
  const all=[...names,'under2000','all'];
  const sizes=[...groups.map(g=>g.length),rows.filter(r=>r.y<2000).length,rows.length];
  const totals=all.map(()=>zero()),samples=all.map(()=>keys.map(()=>new Float64Array(draws)));
  const vectors=groups.map((g,i)=>{
    assert(g.length);
    return g.map(r=>{
      const v=difference(r.a,r.b);
      add(totals[i],v);if(i<5)add(totals[6],v);add(totals[7],v);
      return v;
    });
  });
  let seed=410;
  for(let d=0;d<draws;d++){
    const sums=all.map(()=>zero());
    for(const [i,v] of vectors.entries()){
      for(let j=0;j<v.length;j++){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        add(sums[i],v[Math.floor(seed/4294967296*v.length)]);
      }
      if(i<5)add(sums[6],sums[i]);
      add(sums[7],sums[i]);
    }
    for(let i=0;i<all.length;i++)for(let j=0;j<keys.length;j++)samples[i][j][d]=sums[i][j]/sizes[i];
  }
  const sets=[...groups,rows.filter(r=>r.y<2000),rows],cut=Math.floor(draws*.025);
  return Object.fromEntries(all.map((name,i)=>{
    const part=sets[i],n=part.length;
    const changes=Object.fromEntries(keys.map((k,j)=>{
      const v=samples[i][j].sort();
      return [k,{mean:totals[i][j]/n,lower:v[cut],upper:v[draws-1-cut],
        ...(j>=5?{count:totals[i][j]}:{})}];
    }));
    assert.equal(changes.resolvedMiss.count-changes.newMiss.count,totals[i][4]);
    return [name,{n,supported:part.filter(r=>r.supported).length,
      control:average(part,'a'),candidate:average(part,'b'),changes}];
  }));
}

export function checks(g){
  const failures=[];
  for(const key of ['combined','score'])if(g.under2000.changes[key].lower<=0)failures.push('under2000 '+key);
  for(const b of names){
    const {candidate,changes:c}=g[b];
    if(candidate.cover<.85)failures.push(b+' coverage');
    if(['below','lower'].includes(b)){
      if(c.lower.mean<=0)failures.push(b+' lower');
      if(c.score.mean<=0)failures.push(b+' score');
      if(c.coverage.mean<0)failures.push(b+' more misses');
    }
    if(['midLow','midHigh'].includes(b)){
      for(const k of ['combined','score'])if(c[k].lower<0)failures.push(b+' '+k);
      if(c.newPossible.count>c.resolvedPossible.count)failures.push(b+' more suggestions');
      if(c.newEntire.count)failures.push(b+' new entirely beginner');
    }
  }
  if(g.all.changes.score.mean<0)failures.push('all score');
  const sparse=names.filter(b=>g[b].n<100);
  return {failures,sparse,pass:!failures.length&&!sparse.length};
}

export function report(people,cache){
  const {rows,invalid}=prepare(people,cache);
  const folds=[0,1,2,3,4].map(k=>foldFit(rows,k));
  const held=folds.flatMap(f=>f.held);
  assert.equal(held.length,10000);
  assert.equal(new Set(held.map(r=>r.i)).size,held.length);
  const pairs=held.map(r=>({y:r.y,supported:r.supported,a:measure(r,r.control),b:measure(r,r.candidate)}));
  const groups=paired(pairs),supported=paired(pairs.filter(r=>r.supported));
  return {input:digest(rows),invalid,proof:folds.map(f=>f.proof),groups,checks:checks(groups),supported};
}
