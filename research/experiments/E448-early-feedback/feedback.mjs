import assert from 'node:assert/strict';
import {each} from '../E371-comparable-loss/loss.mjs';

const names=['below','lower','midLow','midHigh'],eps=1e-12;
const count=(rows,f)=>rows.reduce((s,r)=>s+Number(f(r)),0);
const ratio=(x,n)=>n?x/n:null;
const supported=v=>v.realized||v.missedMate||v.offeredMate;
export function select(losses){
  assert(losses.length>=10&&losses.every(v=>Number.isFinite(v)&&v>=0&&v<=1));
  return losses.slice(0,10).findIndex(v=>v>=.3-eps);
}
export function localize(trace){
  const losses=trace.map(r=>r.loss);
  const i=select(losses);
  if(i<0)return null;
  const r=trace[i],early=trace.slice(0,10),others=early.filter((_,j)=>j!==i);
  const peak=losses.indexOf(Math.max(...losses.slice(0,10)));
  const matches=others.filter(t=>r.best.every((v,k)=>Math.abs(t.best[k]-v)<=.1+eps));
  const reference=ratio(count(matches,supported),matches.length);
  return {i,confirmed:supported(r),realized:r.realized,mate:r.offeredMate||r.missedMate,
    broad:supported(r)||r.adverse,peak:supported(trace[peak]),changed:peak!==i,
    others:count(others,supported)/9,controls:matches.length,reference};
}
export function paired(rows,seed){
  const table=new Map();
  for(const {id,note} of rows){
    if(!table.has(id))table.set(id,{n:0,hits:0,expected:0});
    const p=table.get(id);
    if(!note||note.reference===null)continue;
    p.n++;p.hits+=Number(note.confirmed);p.expected+=note.reference;
  }
  const players=[...table.values()];
  const matched=players.filter(r=>r.n);
  const n=count(players,r=>r.n),hits=count(players,r=>r.hits),expected=count(players,r=>r.expected);
  const gain=ratio(hits-expected,n);
  let ci=null;
  if(matched.length>=40&&seed!==null){
    const draws=new Float64Array(5000);
    for(let i=0;i<5000;i++){
      let total=0,d=0;
      for(let j=0;j<players.length;j++){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const r=players[Math.floor(seed/2**32*players.length)];
        total+=r.n;d+=r.hits-r.expected;
      }
      draws[i]=total?d/total:NaN;
    }
    draws.sort();
    if(Number.isFinite(draws.at(-1))&&draws[124]<draws[4874])ci=[draws[124],draws[4874]];
  }
  return {players:players.length,contributors:matched.length,n,hits,expected,gain,ci};
}
export function summarize(rows,seed=null){
  const notes=rows.map(r=>r.note).filter(Boolean);
  const n=notes.length,hits=count(notes,v=>v.confirmed);
  return {total:rows.length,n,hits,unconfirmed:n-hits,coverage:ratio(n,rows.length),rate:ratio(hits,n),
    realized:count(notes,v=>v.realized),mate:count(notes,v=>v.mate),broad:count(notes,v=>v.broad),
    peak:count(notes,v=>v.peak),changed:count(notes,v=>v.changed),otherMean:ratio(count(notes,v=>v.others),n),
    paired:paired(rows,seed)};
}
function table(rows,prior,seed){
  const total=summarize(rows,seed);
  const gates={opportunity:count(rows,r=>r.limited&&!r.thin),competitive:count(rows,r=>!r.limited&&r.thin),
    both:count(rows,r=>r.limited&&r.thin)};
  assert.equal(gates.opportunity+gates.competitive+gates.both,rows.length);
  assert.equal(total.total,prior.lost.games);assert.equal(total.n,prior.lost.early);
  const parts={long:r=>r.trace.length>=20,certain:r=>r.reason==='opportunity',
    shortEvidence:r=>r.reason==='unclear',unpaired:r=>r.pos<0};
  const subsets=each(Object.keys(parts),k=>summarize(rows.filter(parts[k])));
  assert.equal(subsets.long.total,prior.lost.atLeast20);
  assert.equal(subsets.certain.total,prior.lost.opportunity);
  const pairs=each(['all','exceptional','longPair'],k=>{
    const part=rows.filter(r=>r.pos>=0&&(k==='all'||r[k]));
    const clean=summarize(part.filter(r=>r.pos===0)),other=summarize(part.filter(r=>r.pos===1));
    if(k==='all'){
      for(const [x,y] of [[clean,prior.missingClean],[other,prior.missingOther]]){
        assert.equal(x.total,y.games);assert.equal(x.n,y.early);
      }
    }
    return {clean,other,extra:other.n-clean.n,confirmedExtra:other.hits-clean.hits};
  });
  assert.equal(total.n,pairs.all.clean.n+pairs.all.other.n+subsets.unpaired.n);
  return {total,gates,subsets,pairs};
}
export function screen(samples){
  const checks=each(['cal','general'],k=>{
    const s=samples[k],g=s.lower,p=g.total.paired;
    const stable=b=>s[b].pairs.all.extra>=0&&s[b].pairs.all.confirmedExtra>=0;
    return {support:p.contributors>=40,localized:!!p.ci&&p.ci[0]>.10,
      majority:g.total.rate!==null&&g.total.rate>=.5,contrast:g.pairs.all.extra>0&&g.pairs.all.confirmedExtra>0,
      long:g.pairs.longPair.extra>=0,protection:['below','midLow','midHigh'].every(stable)};
  });
  return {checks,advance:Object.values(checks).every(g=>Object.values(g).every(Boolean))};
}
export function report(data,prior){
  const rows=data.map(r=>({...r,note:localize(r.trace)}));
  const samples=each(['cal','general','supplement'],key=>{
    let seed={cal:448,general:548,supplement:648}[key];
    return each(key==='supplement'?names.slice(0,2):names,b=>
      table(rows.filter(r=>r.band===b&&r.sample===key),prior[key][b],seed++));
  });
  const n=count(Object.values(samples),cells=>count(Object.values(cells),r=>r.total.total));
  assert.equal(n,data.length);
  return {n,samples,...screen(samples)};
}
