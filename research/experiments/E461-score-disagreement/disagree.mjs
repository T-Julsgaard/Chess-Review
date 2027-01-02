import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {each} from '../E371-comparable-loss/loss.mjs';
import {compare} from '../E452-rating-contrasts/ratings.mjs';
import {screen,mix} from '../E460-combined-scores/blend.mjs';

const count=(rows,f)=>rows.filter(f).length;
const direction=([a,b],k)=>Math.sign(a[k].shown-b[k].shown);
const sum=(values,f)=>values.reduce((s,v)=>s+f(v),0);
const names=['all','incomplete','exceptional'];
const map=(obj,fn)=>each(Object.keys(obj),k=>fn(obj[k],k));
const main=['cal','general'];

export function bounded(a,b,cap){
  assert(Number.isFinite(a)&&Number.isFinite(b)&&cap>0);
  return Math.max(a-cap,Math.min(a+cap,mix(a,b,.5)));
}
export function cause(y,a,b){
  const half=mix(a,b,.5),r=display(y);
  assert(display(a)!==r&&display(half)===r);
  const x=a-y,z=b-y;
  const reflected=y+Math.sign(x)*Math.abs(z);
  return {type:x*z>=0?'other':display(mix(a,reflected,.5))===r?'opposed':'dependent',
    exact:Math.abs(half-y)<=1e-9,neither:display(b)!==r};
}
const match=(g,k)=>g[k].shown===display(g.y);
export function reconcile(players){
  const games=players.flatMap(p=>p.games);
  const stats=k=>{
    const yes=g=>match(g,k);
    return {match:count(games,yes),displayExact:count(games,g=>g[k].shown===g.y),
      rawExact:count(games,g=>Math.abs(g[k].raw-g.y)<=1e-9),
      withinOne:count(games,g=>Math.abs(g[k].raw-g.y)<=1),
      histories:each([0,1,2,3],n=>count(players,p=>count(p.games,yes)===n))};
  };
  const raised=games.filter(g=>match(g,'half')&&!match(g,'rms'))
    .map(g=>cause(g.y,g.rms.raw,g.candidate.raw));
  const retained=count(games,g=>match(g,'rms')&&match(g,'half'));
  const lost=count(games,g=>match(g,'rms')&&!match(g,'half'));
  const byType=each(['dependent','opposed','other'],k=>{
    const rows=raised.filter(g=>g.type===k);
    return {n:rows.length,exact:count(rows,g=>g.exact),neither:count(rows,g=>g.neither)};
  });
  const result=each(['rms','candidate','half','bounded'],stats);
  assert.equal(raised.length+retained,result.half.match);
  assert.equal(lost+retained,result.rms.match);
  return {result,retained,lost,added:raised.length,byType};
}

export function adjustment(bands,seed,boot=true){
  // Cells contain quiet count, quiet losses, flagged count, flagged losses.
  const groups=bands.map(pairs=>{
    const bins=new Map();
    const entries=pairs.map(([a,b])=>{
      const gap=a.half.shown-b.half.shown;
      if(!gap)return null;
      const key=Math.abs(gap);
      if(!bins.has(key))bins.set(key,new Int32Array(4));
      return {cell:bins.get(key),slot:a.flag||b.flag?2:0,loss:Number(gap<0)};
    });
    return {entries,cells:Array.from(bins.values())};
  });
  let state=seed;
  function once(draw){
    let weight=0,total=0,quiet=0,flagged=0,strata=0;
    for(const {entries,cells} of groups){
      for(const c of cells)c.fill(0);
      for(let i=0;i<entries.length;i++){
        if(draw)state=(Math.imul(state,1664525)+1013904223)>>>0;
        const row=entries[draw?Math.floor(state/2**32*entries.length):i];
        if(row){
          row.cell[row.slot]++;
          row.cell[row.slot+1]+=row.loss;
        }
      }
      for(const [a,b,c,d] of cells){
        if(!a||!c)continue;
        const w=a*c/(a+c);
        weight+=w;total+=w*(d/c-b/a);quiet+=a;flagged+=c;strata++;
      }
    }
    return {quiet,flagged,strata,weight,delta:weight?total/weight:null};
  }
  const point=once(false);
  let ci=null;
  if(boot&&Math.min(point.quiet,point.flagged)>=40){
    const draws=Array.from({length:5000},()=>once(true).delta);
    if(!draws.includes(null)){
      draws.sort((a,b)=>a-b);
      if(draws[124]<draws[4874])ci=[draws[124],draws[4874]];
    }
  }
  return {...point,ci};
}
export function risk(pairs){
  const flag=p=>p.some(g=>g.flag);
  return each(['flagged','quiet'],key=>{
    const rows=pairs.filter(p=>flag(p)===(key==='flagged'));
    const n=rows.length,tie=count(rows,p=>!direction(p,'half'));
    const wrong=count(rows,p=>direction(p,'half')<0);
    return {n,wrong,tie,error:n?(wrong+tie*.5)/n:null,strict:n>tie?wrong/(n-tie):null};
  });
}

export function investigate(rows,profiles){
  const pool=each([...main,'supplement'],s=>each(s==='supplement'?['below','lower']:
    ['below','lower','midLow','midHigh'],b=>rows.filter(p=>p.sample===s&&p.band===b)));
  const games=rows.flatMap(p=>p.games);
  let seed=461;
  function run(profile,base,end,cap,round){
    const peers=profile==='peers';
    for(const g of games){
      const a=g[base].raw,b=g[end].raw;
      g.flag=Math.abs(a-b)>=2*cap;
      const half=mix(a,b,.5),raw=bounded(a,b,cap);
      g.half={raw:half,shown:round(half)};
      g.bounded={raw,shown:round(raw)};
      if(!g.flag)assert.deepEqual(g.half,g.bounded);
    }
    const group=(players,prior)=>{
      const all=players.map(p=>p.pair).filter(Boolean);
      const sets={all,incomplete:all.filter(p=>p.some(g=>g.unsupported)),
        exceptional:players.filter(p=>p.exceptional).map(p=>p.pair)};
      const sample=players.flatMap(p=>p.games);
      const flat=k=>count(players,p=>p.games.every(g=>g[k].shown===p.games[0][k].shown));
      const result={players:players.length,flagged:count(sample,g=>g.flag),
        changed:count(sample,g=>g.bounded.shown!==g.half.shown),
        flat:flat('bounded'),oldFlat:flat(base),account:peers?reconcile(players):null,
        ...each(names,z=>{
          const pairs=sets[z];
          const tally=k=>{
            const win=count(pairs,p=>direction(p,k)>0),tie=count(pairs,p=>!direction(p,k));
            return {win,tie,losses:pairs.length-win-tie};
          };
          const half=tally('half');
          for(const [k,v] of Object.entries(half))assert.equal(v,prior[z][k]);
          const reversal=count(pairs,p=>direction(p,base)>0&&direction(p,end)>0&&direction(p,'bounded')<0);
          return {...tally('bounded'),half,risk:risk(pairs),reversal,
            ...compare(pairs,base,'bounded',seed++),vsHalf:compare(pairs,'half','bounded',seed++)};
        })};
      assert.equal(prior.players,players.length);
      assert.equal(prior.flat,flat('half'));assert.equal(prior.oldFlat,result.oldFlat);
      if(peers)assert.equal(prior.match,result.account.result.half.match);
      return result;
    };
    const prior=profiles[profile].arms.half.result;
    const samples=map(pool,(bands,s)=>map(bands,(players,b)=>group(players,prior[s][b])));
    const adjusted=map(pool,(bands,s)=>{
      const sets=Object.values(bands).map(players=>players.map(p=>p.pair).filter(Boolean));
      return {...adjustment(sets,seed++,s!=='supplement'),raw:risk(sets.flat())};
    });
    const signal=main.every(s=>(adjusted[s].ci?.[0]??0)>0);
    const checks=each(main,k=>({...screen(samples[k]),positive:(samples[k].lower.all.ci?.[0]??0)>0}));
    const cells=main.flatMap(k=>Object.values(samples[k]));
    const safe=cells.every(t=>!t.all.reversal);
    const flat=sum(cells,t=>t.flat-t.oldFlat);
    const excess=peers?sum(cells,t=>t.account.result.bounded.match-t.account.result.rms.match):null;
    const pass=main.every(k=>Object.values(checks[k]).every(Boolean))&&safe&&flat<=0&&(!peers||excess<=0);
    return {samples,adjusted,signal,checks,safe,flat,excess,pass};
  }
  return {peers:run('peers','rms','candidate',50,display),
    percentile:run('percentile','before','after',5,Math.round)};
}
