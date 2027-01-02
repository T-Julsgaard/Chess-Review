import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {each} from '../E371-comparable-loss/loss.mjs';
import {compare} from '../E452-rating-contrasts/ratings.mjs';
import {quality} from '../E454-paired-loss/fit.mjs';

export function ranks(values){
  const n=values.length;
  assert(n&&values.every(Number.isFinite));
  const sorted=values.slice().sort((x,y)=>x-y);
  return x=>{
    assert(Number.isFinite(x));
    const find=include=>{
      let a=0,b=n;
      while(a<b){
        const i=(a+b)>>>1;
        if(sorted[i]<x||(include&&sorted[i]===x))a=i+1;
        else b=i;
      }
      return a;
    };
    return 50*(find(false)+find(true))/n;
  };
}
export function smooth(y){
  assert(Number.isFinite(y));
  const x=Math.min(1,Math.max(0,(y-800)/200));
  return x*x*(3-2*x);
}
export function mix(x,y,w){
  assert(Number.isFinite(x)&&Number.isFinite(y)&&w>=0&&w<=1);
  return w===0?x:w===1?y:(1-w)*x+w*y;
}
const count=(rows,f)=>rows.filter(f).length;
const sign=([a,b],k)=>Math.sign(a[k].shown-b[k].shown);
const names=['all','incomplete','exceptional'];
function groups(rows){
  return each(['cal','general','supplement'],k=>each(
    k==='supplement'?['below','lower']:['below','lower','midLow','midHigh'],b=>{
      const players=rows.filter(p=>p.sample===k&&p.band===b);
      const all=players.map(p=>p.pair).filter(Boolean);
      return {players,all,incomplete:all.filter(p=>p.some(g=>g.unsupported)),
        exceptional:players.filter(p=>p.exceptional).map(p=>p.pair)};
    }));
}
export function screen(g){
  const ok=r=>r.n>0&&r.delta>=0;
  return {lower:ok(g.lower.all)&&g.lower.all.delta>0,
    below:ok(g.below.all),incomplete:ok(g.lower.incomplete),
    middle:['midLow','midHigh'].every(b=>names.every(z=>ok(g[b][z])))};
}
const pass=g=>Object.values(g).every(Boolean);
const map=(obj,fn)=>each(Object.keys(obj),k=>fn(obj[k]));
const main=['cal','general'];
export function audit(rows,reference,folds,models){
  assert(folds.every((f,i)=>f===folds[i-i%3]));
  const games=rows.flatMap(p=>p.games),samples=groups(rows);
  for(const [f,{b}] of models.entries()){
    const ref=reference.filter((_,i)=>folds[i]!==f);
    const before=ranks(ref.map(p=>p.rms)),after=ranks(ref.map(p=>quality(p.segments,b)));
    for(const p of rows)if(p.pool===f)for(const g of p.games){
      g.before.raw=before(g.squares);
      g.after.raw=after(g.learned.shown);
    }
  }
  let seed=460;
  const test=(base,end,round,peer)=>{
    const set=w=>{
      for(const g of games){
        const raw=mix(g[base].raw,g[end].raw,w===null?smooth(g.y):w);
        g.mixture={raw,shown:round(raw)};
        if(w===0||w===1)assert.equal(g.mixture.shown,g[w?end:base].shown);
      }
    };
    const tally=pairs=>{
      const win=count(pairs,p=>sign(p,'mixture')>0);
      const tie=count(pairs,p=>!sign(p,'mixture'));
      const both=pairs.filter(p=>sign(p,base)>0&&sign(p,end)>0);
      return {win,tie,losses:pairs.length-win-tie,both:both.length,
        lostTie:count(both,p=>!sign(p,'mixture')),reversal:count(both,p=>sign(p,'mixture')<0),
        ...compare(pairs,base,'mixture',seed++)};
    };
    const report=w=>{
      set(w);
      const result=map(samples,g=>map(g,t=>{
        const pool=t.players.flatMap(p=>p.games);
        const flat=k=>count(t.players,p=>p.games.every(v=>v[k].shown===p.games[0][k].shown));
        return {players:t.players.length,flat:flat('mixture'),oldFlat:flat(base),
          match:peer?count(pool,v=>v.mixture.shown===display(v.y)):null,
          large:peer?count(pool,v=>Math.abs(v.mixture.shown-v[base].shown)>=300):null,
          ...each(names,z=>tally(t[z]))};
      }));
      const checks=each(main,k=>({...screen(result[k]),positive:(result[k].lower.all.ci?.[0]??0)>0}));
      const cells=main.flatMap(k=>Object.values(result[k]));
      const safe=cells.every(t=>!t.all.reversal);
      const flat=cells.reduce((s,t)=>s+t.flat-t.oldFlat,0);
      return {result,checks,safe,flat,pass:main.every(k=>pass(checks[k]))&&safe&&flat<=0};
    };
    const arms={control:report(0),full:report(1),half:report(.5)};
    if(peer)arms.smooth=report(null);
    const grid={general:0,cal:0,both:0};
    for(let i=1;i<=100;i++){
      set(i/100);
      const hits=main.map(k=>{
        const delta=map(samples[k],t=>each(names,z=>{
          const pairs=t[z];
          const total=pairs.reduce((s,p)=>s+sign(p,'mixture')-sign(p,base),0);
          return {n:pairs.length,delta:pairs.length?total/(2*pairs.length):null};
        }));
        if(i===50||i===100)for(const [b,r] of Object.entries(delta))for(const z of names){
          assert.equal(r[z].delta,arms[i===50?'half':'full'].result[k][b][z].delta);
        }
        const ok=pass(screen(delta));
        if(ok)grid[k]++;
        return ok;
      });
      if(hits.every(Boolean))grid.both++;
    }
    return {arms,grid};
  };
  return {peers:test('rms','candidate',display,true),percentile:test('before','after',Math.round,false)};
}
