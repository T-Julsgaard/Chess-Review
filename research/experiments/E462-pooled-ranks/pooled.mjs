import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {each} from '../E371-comparable-loss/loss.mjs';
import {apply,compare} from '../E452-rating-contrasts/ratings.mjs';
import {quality} from '../E454-paired-loss/fit.mjs';
import {ranks,screen,mix} from '../E460-combined-scores/blend.mjs';

const count=(rows,f)=>rows.filter(f).length;
const direction=([a,b],k,field='shown')=>Math.sign(a[k][field]-b[k][field]);
const main=['cal','general'];
const names=['all','incomplete','exceptional'];

export function combine(ref){
  const n=ref.length;
  assert(n>0&&n<=30000);
  const a=ranks(ref.map(p=>p.first)),b=ranks(ref.map(p=>p.second));
  const integer=x=>{
    const v=x*n/50;
    assert(Math.abs(Math.round(v)-v)<1e-8);
    return Math.round(v);
  };
  const average=(x,y)=>(integer(a(x))+integer(b(y)))*25/n;
  const scores=ref.map(p=>average(p.first,p.second));
  const rank=ranks(scores);
  return {scores,query(x,y){
    const value=average(x,y);
    const raw=rank(value);
    return {value,raw,shown:Math.round(raw)};
  }};
}
export function attach(rows,reference,folds,models){
  const checks=[];
  for(const [f,{b}] of models.entries()){
    const ref=reference.filter((_,i)=>folds[i]!==f);
    const {scores,query}=combine(ref.map(p=>({first:p.rms,second:quality(p.segments,b)})));
    const peers=ref.map((p,i)=>({rating:p.rating,weight:1,quality:scores[i]}));
    const jobs=[];
    for(const p of rows)if(p.pool===f)for(const g of p.games){
      const midpoint=mix(g.before.raw,g.after.raw,.5);
      const result=query(g.squares,g.learned.shown);
      assert(Math.abs(midpoint-result.value)<1e-9);
      g.rankHalf={raw:midpoint,shown:Math.round(midpoint)};
      g.rankCombined=result;
      const raw=mix(g.rms.raw,g.candidate.raw,.5);
      g.peerHalf={raw,shown:display(raw)};
      jobs.push({g,y:g.y,start:g.y,n:g.n,squares:result.value});
    }
    const verified=apply(jobs,{bandwidth:200,peers},'rms');
    for(const j of jobs){
      assert(j.rms);
      j.g.peerCombined=j.rms;
    }
    checks.push({queries:jobs.length,verified,reference:peers.length});
  }
  return checks;
}

export function repeats(players,k){
  const games=players.flatMap(p=>p.games);
  const match=g=>g[k].shown===display(g.y);
  return {match:count(games,match),
    exact:count(games,g=>g[k].shown===g.y),
    kept:count(games,g=>match(g)&&g.peerHalf.shown===display(g.y)),
    twiceOrMore:count(players,p=>count(p.games,match)>=2),
    allThree:count(players,p=>p.games.every(match))};
}
export function inspect(rows,reference,folds,models,profiles){
  const checks=attach(rows,reference,folds,models);
  assert.equal(checks.reduce((s,t)=>s+t.queries,0),29385);
  let seed=462;
  const run=(profile,base,end,half,k)=>{
    const peers=profile==='peers';
    const group=(players,prior)=>{
      const games=players.flatMap(p=>p.games);
      const all=players.map(p=>p.pair).filter(Boolean);
      const sets={all,incomplete:all.filter(p=>p.some(g=>g.unsupported)),
        exceptional:players.filter(p=>p.exceptional).map(p=>p.pair)};
      const flat=q=>count(players,p=>p.games.every(g=>g[q].shown===p.games[0][q].shown));
      assert.equal(prior.players,players.length);
      assert.equal(prior.flat,flat(half));
      if(peers)assert.equal(prior.match,repeats(players,half).match);
      return {players:players.length,changed:count(games,g=>g[k].shown!==g[half].shown),
        rounding:peers?null:count(games,g=>Math.round(g[k].value)!==g[half].shown),
        moved:count(games,g=>g[k].shown!==g[base].shown),
        flat:flat(k),oldFlat:flat(base),account:peers?each([base,half,k],q=>repeats(players,q)):null,
        ...each(names,z=>{
          const pairs=sets[z];
          const win=count(pairs,p=>direction(p,k)>0);
          const tie=count(pairs,p=>!direction(p,k));
          assert.equal(count(pairs,p=>direction(p,half)>0),prior[z].win);
          assert.equal(count(pairs,p=>!direction(p,half)),prior[z].tie);
          const reversal=count(pairs,p=>direction(p,base)>0&&direction(p,end)>0&&direction(p,k)<0);
          const flip=count(pairs,p=>direction(p,half,'raw')*direction(p,k,'raw')<0);
          const exactFlip=peers?null:count(pairs,p=>direction(p,k,'value')*direction(p,k,'raw')<0);
          if(!peers)assert.equal(exactFlip,0);
          return {win,tie,losses:pairs.length-win-tie,reversal,flip,exactFlip,
            ...compare(pairs,base,k,seed++),vsHalf:compare(pairs,half,k,seed++)};
        })};
    };
    const samples=each([...main,'supplement'],s=>each(s==='supplement'?['below','lower']:
      ['below','lower','midLow','midHigh'],b=>group(rows.filter(p=>p.sample===s&&p.band===b),
        profiles[profile].arms.half.result[s][b])));
    const gates=each(main,s=>({...screen(samples[s]),positive:(samples[s].lower.all.ci?.[0]??0)>0}));
    const cells=main.flatMap(s=>Object.values(samples[s]));
    const safe=cells.every(t=>!t.all.reversal);
    const flat=cells.reduce((s,t)=>s+t.flat-t.oldFlat,0);
    const excess=peers?cells.reduce((s,t)=>s+t.account[k].match-t.account[base].match,0):null;
    const pass=main.every(s=>Object.values(gates[s]).every(Boolean))&&safe&&flat<=0&&(!peers||excess<=0);
    return {samples,gates,safe,flat,excess,pass};
  };
  return {checks,peers:run('peers','rms','candidate','peerHalf','peerCombined'),
    percentile:run('percentile','before','after','rankHalf','rankCombined')};
}
