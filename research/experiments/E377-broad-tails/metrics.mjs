import assert from 'node:assert/strict';
import {each,flag,scales,score} from '../E371-comparable-loss/loss.mjs';
import {pairIndices} from '../E324-peer-visibility/metrics.mjs';

export const band=y=>y<800?'below':y<1000?'lower':y<1400?'midLow':y<1800?'midHigh':y<2000?'upper':'high';
const bands=['below','lower','midLow','midHigh','upper','high'];
const contrasts=['all','same','exceptional','mate','material'];
const tails=['high','low'];
const groups=['general','under2000',...bands,'middle','expanded'];
const eps=1e-12;

export function describe(x,ref) {
  const {flags,ranks}=score(x,ref);
  const values=scales.map(k=>ranks[k].unmatched);
  const raw=flags.unmatched;
  assert.equal(raw,flag(values,x.veto));
  const rounded=flag(values.map(v=>v===null?null:Math.round(100*v)/100),x.veto);
  assert.equal(raw===null,rounded===null);
  return {raw,rounded,severe:x.severe,lostMate:x.lostMate,
    vetoed:x.veto&&flag(values,false)===1};
}

export function evidence(games) {
  assert.equal(games.length,3);
  const selected=pairIndices(games);
  const x={players:1,games:3};
  const count=fn=>games.filter(fn).length;
  for(const g of games) {
    for(const k of ['raw','rounded'])assert([null,1,0,-1].includes(g[k]));
    assert.equal(g.raw===null,g.rounded===null);
  }
  x.supported=count(g=>g.raw!==null);
  x.unsupported=3-x.supported;
  x.central=count(g=>g.raw===0);
  x.high=count(g=>g.raw===1);
  x.low=count(g=>g.raw===-1);
  x.roundHigh=count(g=>g.rounded===1);
  x.roundLow=count(g=>g.rounded===-1);
  x.changed=count(g=>g.raw!==g.rounded);
  for(const k of ['severe','lostMate','vetoed'])x[k]=count(g=>g[k]);
  for(const k of ['high','low','unsupported']) {
    x[k+'Twice']=Number(x[k]>=2);
    x[k+'Thrice']=Number(x[k]===3);
  }
  const mate=t=>t.missed||t.offered;
  const probes={mate,material:t=>t.realized,adverse:t=>mate(t)||t.realized,
    clean:t=>t.n>=20&&t.adverse===0};
  for(const [k,fn] of Object.entries(probes)){
    const cohort=games.filter(g=>fn(g.tactics));
    x[k+'Probe']=cohort.length;
    x[k+'Missing']=cohort.filter(g=>g.raw===null).length;
    x[k+'Conflict']=cohort.filter(g=>g.raw===(k==='clean'?-1:1)).length;
  }
  for(const k of contrasts){
    const picked=selected[k];
    const [a,z]=picked?picked.map(i=>games[i]):[{},{}];
    const pair=Number(!!picked),missing=Number(picked&&(a.raw===null||z.raw===null));
    const high=Number(a.raw===1)-Number(z.raw===1);
    const low=Number(z.raw===-1)-Number(a.raw===-1);
    const net=(high+low)/2;
    const rHigh=Number(a.rounded===1)-Number(z.rounded===1);
    const rLow=Number(z.rounded===-1)-Number(a.rounded===-1);
    const changes={pairs:pair,missing,complete:pair-missing,net,netHigh:high,netLow:low,
      completeNet:missing?0:net,cleanerHigh:Number(a.raw===1),otherLow:Number(z.raw===-1),
      cleanerLow:Number(a.raw===-1),otherHigh:Number(z.raw===1),
      wrong:Number(a.raw===-1||z.raw===1),
      roundedNet:(rHigh+rLow)/2,netChange:(rHigh+rLow)/2-net,
      highChange:rHigh-high,lowChange:rLow-low};
    for(const [field,value] of Object.entries(changes))x[k+'.'+field]=value;
  }
  return x;
}

const specs=[];
function add(name,n,d){specs.push({name,n,d});}
for(const k of ['supported','unsupported','central','high','low','roundHigh','roundLow',
  'changed','severe','lostMate','vetoed'])add(k,k,'games');
for(const k of tails)add(k+'Supported',k,'supported');
for(const k of ['high','low','unsupported'])for(const j of ['Twice','Thrice'])add(k+j,k+j,'players');
for(const k of ['mate','material','adverse','clean'])for(const j of ['Conflict','Missing'])
  add(k+j,k+j,k+'Probe');
for(const k of contrasts)for(const j of ['missing','net','netHigh','netLow','completeNet',
  'cleanerHigh','otherLow','cleanerLow','otherHigh','wrong','roundedNet','netChange','highChange','lowChange'])
  add(k+'.'+j,k+'.'+j,k+(j==='completeNet'?'.complete':'.pairs'));
const fields=[...new Set(specs.flatMap(s=>[s.n,s.d]))];
const columns=specs.map(({name,n,d})=>({name,n:fields.indexOf(n),d:fields.indexOf(d)}));
const position=Object.fromEntries(columns.map((s,i)=>[s.name,i]));
const vector=()=>new Float64Array(fields.length);

function build(players,month) {
  const blocks=new Map();
  for(const p of players){
    const {weight:w,y,stratum,games}=p;
    const g=band(y);
    assert(Number.isInteger(y)&&y>0&&y<2500);
    assert.equal(stratum,g==='high'?'upper':g);
    const extra=w===0;
    assert(!extra||g==='below'&&month==='july');
    assert(Number.isFinite(w)&&(month==='june'?w>=1:extra||w===1));
    const target=extra?'extra':g;
    const key=month==='june'?stratum:extra?'extra':'general';
    if(!blocks.has(key))blocks.set(key,{weight:w,rows:[]});
    const block=blocks.get(key);
    assert.equal(w,block.weight);
    const x=evidence(games),keys=[],values=[];
    for(const [j,field] of fields.entries()){
      assert(Number.isFinite(x[field]),field);
      if(x[field]!==0){keys.push(j);values.push(x[field]*(w||1));}
    }
    block.rows.push({target,keys,values,x});
  }
  return [...blocks.values()];
}
const include=(name,target)=>name===target||name==='general'&&target!=='extra'||
  name==='under2000'&&target!=='high'&&target!=='extra'||
  name==='middle'&&['midLow','midHigh'].includes(target)||
  name==='expanded'&&['below','extra'].includes(target);
const divide=(a,b)=>b?a/b:null;
function point(rows,name) {
  const selected=rows.filter(r=>include(name,r.target));
  const raw=vector(),weighted=vector(),support=vector(),squares=vector();
  for(const {keys,values,x} of selected)for(let k=0;k<keys.length;k++){
    const j=keys[k],v=values[k];
    raw[j]+=x[fields[j]];weighted[j]+=v;squares[j]+=v*v;support[j]++;
  }
  const metrics={};
  for(const {name,n,d} of columns)metrics[name]={n:raw[n],d:raw[d],players:support[d],
    weightedN:weighted[n],weightedD:weighted[d],effective:divide(weighted[d]**2,squares[d]),
    rate:divide(weighted[n],weighted[d])};
  return {players:selected.length,weight:weighted[fields.indexOf('players')],metrics};
}

const gaps=['low','high','lowTwice','highTwice','unsupportedTwice','cleanConflict',
  'all.cleanerLow','all.otherHigh','all.wrong','exceptional.cleanerLow','exceptional.otherHigh'];
function interval(values,players) {
  values.sort();
  const low=values[124],high=values[4874];
  return players>=40&&Number.isFinite(values.at(-1))&&low<high?[low,high]:null;
}
function bootstrap(blocks,table) {
  const keys=Object.keys(table),leaf=[...bands,'extra'],totals=each(leaf,vector);
  const reps=5000;
  let state=377;
  const pick=len=>Math.floor((state=(Math.imul(state,1664525)+1013904223)>>>0)/2**32*len);
  const draws=each(keys,()=>columns.map(()=>new Float64Array(reps)));
  const parts=each(keys,g=>leaf.filter(k=>include(g,k)).map(k=>totals[k]));
  const combined=vector();
  for(let i=0;i<reps;i++) {
    for(const k of leaf)totals[k].fill(0);
    for(const {rows} of blocks)for(let j=0;j<rows.length;j++){
      const row=rows[pick(rows.length)],v=totals[row.target];
      for(let k=0;k<row.keys.length;k++)v[row.keys[k]]+=row.values[k];
    }
    for(const name of keys){
      combined.fill(0);
      for(const src of parts[name])for(let j=0;j<combined.length;j++)combined[j]+=src[j];
      const out=draws[name];
      for(let j=0;j<columns.length;j++){
        const {n,d}=columns[j];
        out[j][i]=combined[d]?combined[n]/combined[d]:NaN;
      }
    }
  }
  // Take paired differences before sorting any individual estimates.
  const comparisons=each(['below','lower'],g=>each(gaps,k=>{
    const a=table[g].metrics[k],b=table.middle.metrics[k];
    const vals=draws[g][position[k]].map((v,i)=>v-draws.middle[position[k]][i]);
    return {gap:a.d&&b.d?a.rate-b.rate:null,ci:interval(vals,Math.min(a.players,b.players))};
  }));
  for(const g of keys)for(const [k,m] of Object.entries(table[g].metrics))
    m.ci=interval(draws[g][position[k]],m.players);
  return comparisons;
}

export function screen(table) {
  const x=table.under2000.metrics;
  const checks={coverage:x.supported.rate===null?null:x.supported.rate>=.70-eps};
  for(const k of tails){
    const p=x[k].rate;
    checks[k]=p===null?null:p>=.03-eps&&p<=.15+eps;
  }
  for(const k of ['all','exceptional']){
    const m=x[k+'.net'];
    checks[k+'Net']=m.ci?m.ci[0]>0&&m.rate>0:null;
  }
  for(const k of ['netHigh','netLow']){
    const m=x['exceptional.'+k];
    checks[k]=m.players>=40?m.rate>0:null;
  }
  const beginner={};
  for(const g of ['below','lower'])for(const k of ['cleanerLow','otherHigh']){
    const m=table[g].metrics['all.'+k];
    beginner[g+'.'+k]=m.players>=40?m.rate<=.10+eps:null;
  }
  return {checks,beginner};
}
export function status(checks){
  const keys=Object.keys(checks);
  return {checks,failed:keys.filter(k=>checks[k]===false),unresolved:keys.filter(k=>checks[k]===null),
    pass:keys.length>0&&keys.every(k=>checks[k]===true)};
}
export function report(players,month) {
  assert(['june','july'].includes(month));
  const blocks=build(players,month),rows=blocks.flatMap(b=>b.rows);
  const table=each(groups.filter(g=>g!=='expanded'||month==='july'),g=>point(rows,g));
  const comparisons=bootstrap(blocks,table);
  const {checks,beginner}=screen(table);
  return {groups:table,comparisons,beginner,screen:status(month==='july'?{...checks,...beginner}:checks)};
}
