import assert from 'node:assert/strict';
import {each} from '../E371-comparable-loss/loss.mjs';
import {localize,summarize} from '../E448-early-feedback/feedback.mjs';
import {detail} from '../E450-severity-crossings/crossings.mjs';

const eps=1e-12;
const count=(rows,f)=>rows.reduce((n,r)=>n+Number(f(r)),0);
export function choose({sample,band,id,pos,exceptional,trace}){
  const old=localize(trace);
  const mapped=trace.map(t=>{
    const d=t.best.map((x,k)=>Math.max(0,x-t.played[k]));
    assert.equal(t.loss,Math.min(...d));
    return {...t,loss:d[0]};
  });
  const note=localize(mapped);
  if(old)assert(note&&note.i<=old.i);
  const kind=!note?'none':!old?'added':old.i===note.i?'same':'moved';
  const fallback=old??note;
  return {sample,band,id,pos,exceptional,kind,old,note,fallback,long:trace.length>=20};
}
export function quality(pair){
  if(!pair)return null;
  const a=detail(pair.sf19),b=detail(pair.sf18);
  return {wdl:Math.min(a.gaps.wdl,b.gaps.wdl)>=.30-eps,
    joint:Math.min(a.x,b.x)>=.30-eps,material:Math.min(a.x,b.x)>=.20-eps,
    small:Math.min(a.x,b.x)<.10-eps,top:pair.sf19.length===1||pair.sf18.length===1};
}
export function attach(entries,old,fresh){
  let j=0,k=0;
  const rows=entries.map(v=>{
    const original=v.old?quality(old[v.control]):null;
    const candidate=v.kind==='same'?original:v.note?quality(fresh[v.fresh]):null;
    if(v.old)assert.equal(v.control,j++);
    if(v.note&&v.kind!=='same')assert.equal(v.fresh,k++);
    assert.equal(!!v.note,!!candidate);assert.equal(!!v.old,!!original);
    return {...v,original,candidate};
  });
  assert.equal(j,old.length);assert.equal(k,fresh.length);
  return rows;
}
function interval(draws){
  draws.sort();
  return Number.isFinite(draws.at(-1))&&draws[124]<draws[4874]?[draws[124],draws[4874]]:null;
}
export function paired(rows,seed){
  const players=new Map();
  for(const v of rows){
    if(!players.has(v.id))players.set(v.id,[0,0,0,0,0]);
    const r=players.get(v.id);
    r[0]++;
    r[1]+=Number(v.candidate.wdl);
    r[2]+=Number(v.candidate.material);
    r[3]+=Number(v.note.confirmed)-Number(!!v.old?.confirmed);
    r[4]+=Number(v.candidate.material)-Number(!!v.original?.material);
  }
  const pool=[...players.values()],draws=Array.from({length:4},()=>new Float64Array(5000));
  const names=['wdl','material','hitChange','sizeChange'];
  if(pool.length<40)return {players:pool.length,...each(names,()=>null)};
  for(let i=0;i<5000;i++){
    const total=[0,0,0,0,0];
    for(let j=0;j<pool.length;j++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const p=pool[Math.floor(seed/2**32*pool.length)];
      for(let k=0;k<5;k++)total[k]+=p[k];
    }
    for(let k=0;k<4;k++)draws[k][i]=total[k+1]/total[0];
  }
  return {players:pool.length,...Object.fromEntries(names.map((k,i)=>[k,interval(draws[i])]))};
}
export function stats(rows,key='candidate'){
  const group=rows.filter(v=>v[key]);
  const note=v=>key==='original'?v.old:v.note;
  const countIf=f=>count(group,f);
  const hit=v=>note(v).confirmed;
  return {n:group.length,hits:countIf(hit),
    clean:countIf(v=>v.pos===0),other:countIf(v=>v.pos===1),
    cleanHits:countIf(v=>v.pos===0&&hit(v)),otherHits:countIf(v=>v.pos===1&&hit(v)),
    exceptional:countIf(v=>v.exceptional),long:countIf(v=>v.long),
    ...each(['wdl','joint','material','small','top'],k=>countIf(v=>v[key][k])),
    unconfirmedMaterial:countIf(v=>!hit(v)&&v[key].material)};
}
function table(rows,prior,seed){
  const added=rows.filter(v=>v.kind==='added'),moved=rows.filter(v=>v.kind==='moved');
  const old=stats(rows,'original'),current=stats(rows),extra=stats(added);
  const same=stats(rows.filter(v=>v.kind==='same'));
  const earlier=stats(moved),displaced=stats(moved,'original');
  const untouched=count(rows,v=>v.kind==='none');
  assert.equal(rows.length,prior.total.total);
  assert.equal(old.n,prior.total.n);assert.equal(old.hits,prior.total.hits);
  assert.equal(old.n+extra.n,current.n);assert.equal(same.n+earlier.n,old.n);
  assert.equal(current.n+untouched,rows.length);
  const changes=each(['confirmed','material','wdl'],k=>{
    const before=v=>k==='confirmed'?v.old.confirmed:v.original[k];
    const after=v=>k==='confirmed'?v.note.confirmed:v.candidate[k];
    return {gain:count(moved,v=>after(v)&&!before(v)),loss:count(moved,v=>before(v)&&!after(v))};
  });
  const audit=summarize(rows.map(v=>({id:v.id,note:v.kind==='added'?v.note:null})),seed);
  assert.equal(audit.n,extra.n);assert.equal(audit.hits,extra.hits);
  const fallback=stats(rows.map(v=>({...v,note:v.fallback,candidate:v.original??v.candidate})));
  assert.equal(fallback.hits,old.hits+extra.hits);
  assert.equal(current.hits-fallback.hits,changes.confirmed.gain-changes.confirmed.loss);
  return {total:rows.length,untouched,old,current,fallback,same,added:extra,earlier,displaced,changes,
    matched:audit.paired,extraLimits:paired(added,seed+1),earlierLimits:paired(moved,seed+2)};
}

export function screen(samples){
  const checks=each(['cal','general'],k=>{
    const g=samples[k],v=g.lower,a=v.added;
    const protectedGroup=r=>r.added.other>=r.added.clean&&r.added.otherHits>=r.added.cleanHits&&r.added.top===0;
    const preserve=r=>r.earlier.hits>=r.displaced.hits&&r.earlier.material>=r.displaced.material&&r.earlier.top===0;
    return {support:v.extraLimits.players>=40,matched:!!v.matched.ci&&v.matched.ci[0]>.10,
      wdl:a.n>0&&a.wdl>=.85*a.n&&!!v.extraLimits.wdl&&v.extraLimits.wdl[0]>=.75,
      size:a.n>0&&a.material>=.95*a.n,contrast:a.other>a.clean,
      protection:Object.values(g).every(protectedGroup),
      displacement:Object.values(g).every(preserve)};
  });
  const fallback=Object.values(checks).every(c=>Object.entries(c).every(([k,v])=>k==='displacement'||v));
  return {checks,fallback,replace:fallback&&Object.values(checks).every(c=>c.displacement)};
}

export function evaluate(entries,old,fresh,reference){
  const rows=attach(entries,old,fresh);
  const samples=each(['cal','general','supplement'],key=>{
    let seed={cal:451,general:551,supplement:651}[key];
    return each(Object.keys(reference[key]),b=>{
      const r=table(rows.filter(v=>v.sample===key&&v.band===b),reference[key][b],seed);
      seed+=3;return r;
    });
  });
  return {games:rows.length,newSearchCases:fresh.length,samples,...screen(samples)};
}
