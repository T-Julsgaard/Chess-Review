import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {pairIndices} from '../E324-peer-visibility/metrics.mjs';
import {each} from '../E371-comparable-loss/loss.mjs';
import {compare} from '../E452-rating-contrasts/ratings.mjs';

const methods=['rms','candidate'];
const controls=['before','after','moves','direct'];
const count=(rows,f)=>rows.filter(f).length;
const shown=v=>({shown:v});
export function relative(v,y){
  assert(Number.isFinite(v?.raw)&&Number.isFinite(y)&&y>0&&v.shown===display(v.raw));
  assert(v.percentile>0&&v.percentile<1);
  return {signed:shown(50*Math.round((v.raw-y)/50)||0),
    separate:shown(v.shown-display(y)),difference:shown(v.raw-y),
    rank:shown(Math.max(1,Math.min(99,Math.round(100*v.percentile))))};
}
export function link(rows,histories){
  assert.equal(rows.length,histories.length);
  for(const [i,p] of rows.entries()){
    const src=histories[i],v=src.games.map(g=>g.legacy);
    assert.equal(p.games.length,3);
    assert.equal(p.games[0].y,src.y);
    assert.equal(p.sample,src.sample?(src.sample==='general'?'general':'supplement'):'cal');
    assert.equal(p.pool,p.sample==='general'?src.fold:5);
    assert.deepEqual(pairIndices(v).all??null,p.ids);
    for(const [j,g] of p.games.entries()){
      assert.equal(g.start,src.y);assert.equal(g.unsupported,v[j].raw===null);
      assert.deepEqual(g.tactics,v[j].tactics);
      assert([0,.5,1].includes(v[j].result));
      g.result=v[j].result;g.index=j;
      for(const m of methods)for(const [k,value] of Object.entries(relative(g[m],g.y)))g[m+k]=value;
    }
  }
}

export function earlier([a,b]){
  assert(a.index!==b.index);
  return a.index<b.index?a:b;
}
const results=['loss','draw','win'];
export function movement(players){
  const pairs=players.flatMap(p=>[[p.games[0],p.games[1]],[p.games[1],p.games[2]]]);
  return each(results,k=>{
    const d=pairs.filter(([a])=>results[a.result*2]===k).map(([a,b])=>b.y-a.y);
    return {n:d.length,up:count(d,x=>x>0),down:count(d,x=>x<0),same:count(d,x=>x===0),
      sum:d.reduce((s,x)=>s+x,0),large:count(d,x=>Math.abs(x)>=25)};
  });
}
const order=([a,b],k)=>Math.sign(a[k].shown-b[k].shown);
export function scores(pairs,k){
  const d=pairs.map(p=>order(p,k));
  assert(d.every(Number.isFinite));
  const n=d.length,wins=count(d,x=>x>0),ties=count(d,x=>x===0);
  return {wins,ties,losses:n-wins-ties,agreement:n?(wins+.5*ties)/n:null};
}
export function method(pairs,k,full){
  const relative=k+'signed',ties=pairs.filter(p=>order(p,k)===0);
  const x={absolute:scores(pairs,k),signed:scores(pairs,relative),
    resolved:scores(ties,relative),gain:count(pairs,p=>order(p,k)!==1&&order(p,relative)===1),
    loss:count(pairs,p=>order(p,k)===1&&order(p,relative)!==1),
    reverse:count(pairs,p=>order(p,k)===1&&order(p,relative)===-1)};
  if(full)for(const key of ['separate','difference','rank'])x[key]=scores(pairs,k+key);
  return x;
}
function displays(players,k){
  const games=players.flatMap(p=>p.games);
  const equal=field=>count(players,p=>p.games.every(g=>g[field].shown===p.games[0][field].shown));
  return {games:games.length,zero:count(games,g=>g[k+'signed'].shown===0),
    bucket:count(games,g=>g[k+'separate'].shown===0),
    mismatch:count(games,g=>g[k+'signed'].shown!==g[k+'separate'].shown),
    hidden:count(games,g=>g[k+'signed'].shown===0&&g[k+'separate'].shown!==0),
    revealed:count(games,g=>g[k+'separate'].shown===0&&g[k+'signed'].shown!==0),
    flat:equal(k),flatSigned:equal(k+'signed'),flatRank:equal(k+'rank')};
}
export function effects(rows){
  let seed=456;
  function summary(pairs,full=true){
    const summary={n:pairs.length,...each(methods,k=>method(pairs,k,full))};
    if(full){
      summary.controls=each(controls,k=>scores(pairs,k));
      summary.change=each(methods,k=>compare(pairs,k,k+'signed',seed++));
      for(const k of methods)for(const j of ['gain','loss'])assert.equal(summary.change[k][j],summary[k][j]);
      summary.vsAbsolute=compare(pairs,'rms','candidatesigned',seed++);
      summary.vsSigned=compare(pairs,'rmssigned','candidatesigned',seed++);
    }
    return summary;
  }
  function group(players){
    const pairs=players.map(p=>p.pair).filter(Boolean);
    const sub=f=>summary(pairs.filter(f),false);
    const outcome=each(results,k=>sub(p=>results[earlier(p).result*2]===k));
    const direction=each(['equal','cleaner','worse'],k=>sub(([a,b])=>
      (a.y===b.y?'equal':a.y>b.y?'cleaner':'worse')===k));
    for(const obj of [outcome,direction])assert.equal(Object.values(obj).reduce((s,v)=>s+v.n,0),pairs.length);
    return {players:players.length,displays:each(methods,k=>displays(players,k)),movement:movement(players),
      all:summary(pairs),incomplete:summary(pairs.filter(p=>p.some(g=>g.unsupported))),
      exceptional:summary(players.filter(p=>p.exceptional).map(p=>p.pair)),
      same:summary(pairs.filter(([a,b])=>a.result===b.result)),
      large:summary(pairs.filter(([a,b])=>Math.abs(a.y-b.y)>=25)),
      cleanerFirst:sub(p=>earlier(p)===p[0]),worseFirst:sub(p=>earlier(p)===p[1]),outcome,direction};
  }
  const samples=each(['cal','general','supplement'],k=>each(
    k==='supplement'?['below','lower']:['below','lower','midLow','midHigh'],
    b=>group(rows.filter(r=>r.sample===k&&r.band===b))));
  const screen=each(methods,k=>each(['cal','general'],s=>{
    const g=samples[s],lower=g.lower.all.change[k];
    const nonnegative=r=>r.n>0&&r.change[k].delta>=0&&!r.change[k].missing;
    return {positive:!!lower.ci&&lower.ci[0]>0,below:nonnegative(g.below.all),
      incomplete:nonnegative(g.lower.incomplete),
      middle:['midLow','midHigh'].every(b=>['all','incomplete','exceptional'].every(z=>nonnegative(g[b][z])))};
  }));
  return {samples,screen};
}
