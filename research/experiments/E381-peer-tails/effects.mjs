import assert from 'node:assert/strict';
import {each,scales} from '../E371-comparable-loss/loss.mjs';
import {pairIndices} from '../E324-peer-visibility/metrics.mjs';
import {evidence as counts,band,status} from '../E377-broad-tails/metrics.mjs';
import {cuts,bins,methods} from './peers.mjs';

const bands=['below','lower','midLow','midHigh','upper','high'];
const groups=['general','under2000',...bands,'middle','expanded'];
const contrast=['all','exceptional'],events=['cleanerHigh','otherLow','cleanerLow','otherHigh'];
const rates=['supported','high','low','highTwice','lowTwice','unsupportedTwice'];
const pairs=['net','netHigh','netLow','missing',...events];

export function asGame(g,method){
  return method==='legacy'?g.legacy:{...g.legacy,...g[method]};
}
export function asPlayers(players,method) {
  return players.map(p=>({...p,games:p.games.map(g=>asGame(g,method))}));
}
export function evidence(games) {
  const values=each(methods,m=>counts(games.map(g=>asGame(g,m))));
  const selected=pairIndices(games.map(g=>g.legacy));
  const x={games:3,players:1};
  const use=(f)=> {
    for(const k of methods)x[k+'.'+f]=values[k][f];
    for(const k of ['legacy','broad'])x['vs.'+k+'.'+f]=values.peer[f]-values[k][f];
  };
  for(const k of rates)use(k);
  for(const k of contrast) {
    const ids=selected[k];
    x[k]=Number(!!ids);
    for(const f of pairs)use(k+'.'+f);
    for(const f of events) {
      const field=k+'.'+f;
      const a=values.legacy[field],b=values.peer[field];
      const id=ids?.[f.startsWith('cleaner')?0:1];
      x['kept.'+field]=a*b;
      x['new.'+field]=(1-a)*b;
      x['missing.'+field]=Number(a===1&&games[id].peer.raw===null);
      x['withdrawn.'+field]=a*(1-b)-x['missing.'+field];
    }
  }
  for(const [i,cut] of cuts.entries())for(const local of [false,true]) {
    const list=games.map(g=>g.edges[i]).filter(g=>!local||g.local);
    const key='edge'+cut+(local?'.local':'');
    x[key]=list.length;
    x[key+'.change']=list.filter(g=>g.left!==g.right).length;
    x[key+'.flip']=list.filter(g=>g.left*g.right===-1).length;
    x[key+'.support']=list.filter(g=>(g.left===null)!==(g.right===null)).length;
  }
  x.fixedChange=games.filter(g=>g.peer.raw!==g.fixed.raw).length;
  x.fixedFlip=games.filter(g=>g.peer.raw*g.fixed.raw===-1).length;
  return x;
}

const specs=[];
function add(n,d,bootstrap=false){specs.push({name:n,n,d,bootstrap});}
for(const k of [...methods,'vs.legacy','vs.broad']){
  const paired=k.startsWith('vs.');
  for(const f of rates)add(k+'.'+f,f.endsWith('Twice')?'players':'games',paired);
  for(const c of contrast)for(const f of pairs)add(k+'.'+c+'.'+f,c,paired);
}
for(const c of contrast)for(const f of events) {
  const key=c+'.'+f;
  add('kept.'+key,'legacy.'+key,true);
  for(const m of ['new','withdrawn','missing'])add(m+'.'+key,c);
}
for(const cut of cuts)for(const k of ['edge'+cut,'edge'+cut+'.local'])
  for(const f of ['change','flip','support'])add(k+'.'+f,k);
add('fixedChange','games');add('fixedFlip','games');
const fields=[...new Set(specs.flatMap(s=>[s.n,s.d]))];
const columns=specs.map(({name,n,d,bootstrap})=>({name,bootstrap,n:fields.indexOf(n),d:fields.indexOf(d)}));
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

function interval(values,players) {
  values.sort();
  const low=values[124],high=values[4874];
  return players>=40&&Number.isFinite(values.at(-1))&&low<high?[low,high]:null;
}
function bootstrap(blocks,table) {
  const keys=Object.keys(table),leaf=[...bands,'extra'],totals=each(leaf,vector);
  const reps=5000;
  let state=381;
  const pick=len=>Math.floor((state=(Math.imul(state,1664525)+1013904223)>>>0)/2**32*len);
  const draws=each(keys,()=>columns.map(s=>s.bootstrap?new Float64Array(reps):null));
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
        if(!out[j])continue;
        const {n,d}=columns[j];
        out[j][i]=combined[d]?combined[n]/combined[d]:NaN;
      }
    }
  }
  for(const g of keys)for(const [i,s] of columns.entries())if(s.bootstrap){
    const m=table[g].metrics[s.name];
    m.ci=interval(draws[g][i],m.players);
  }
}
export function compare(players,month) {
  assert(['june','july'].includes(month));
  const blocks=build(players,month),rows=blocks.flatMap(b=>b.rows);
  const table=each(groups.filter(g=>g!=='expanded'||month==='july'),g=>point(rows,g));
  bootstrap(blocks,table);
  return table;
}
export function screen(primary,table,support,month) {
  const checks={...primary.screen.checks};
  for(const cell of bins)for(const scale of scales)
    checks[cell+'.'+scale]=support[cell][scale].accounts>=200;
  if(month==='july'){
    for(const name of ['under2000','below','lower','midLow','midHigh']){
      const m=table[name].metrics;
      const atLeast=(k,t)=>m[k].players<40?null:m[k].rate>=t-1e-12;
      checks[name+'.support']=atLeast('vs.legacy.supported',-.03);
      if(name==='under2000'){
        for(const k of ['cleanerHigh','otherLow'])checks['retained.'+k]=atLeast('kept.all.'+k,.9);
      }
      if(name==='midLow'||name==='midHigh'){
        checks[name+'.main']=atLeast('vs.legacy.all.net',-.02);
        const low=m['vs.legacy.lowTwice'];
        checks[name+'.repeated']=low.players<40?null:low.rate<=.02+1e-12;
      }
    }
  }
  return status(checks);
}
