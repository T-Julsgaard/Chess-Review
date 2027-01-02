import assert from 'node:assert/strict';
import {pairIndices} from '../E324-peer-visibility/metrics.mjs';
import {each} from '../E371-comparable-loss/loss.mjs';
import {compare} from '../E452-rating-contrasts/ratings.mjs';
import {screen} from '../E460-combined-scores/blend.mjs';

const main=['cal','general'];
const bands=['below','lower','midLow','midHigh'];
const count=(a,f)=>a.filter(f).length;
const sides=['rms','peerHalf','peerCombined','before','rankHalf','rankCombined','peers','moves','direct'];
const variants={half:['rms','peerHalf'],pooled:['rms','peerCombined'],
  rankHalf:['before','rankHalf'],rankPooled:['before','rankCombined'],
  vsCurrent:['peers','rms'],strength:['moves','direct']};

export function relation(a,b){
  if(!a||!b)return !a&&!b?'neither':a?'exit':'entry';
  if(a[0]===b[0]&&a[1]===b[1])return 'aligned';
  if(a[0]===b[1]&&a[1]===b[0])return 'opposite';
  return 'different';
}
export function edit(g,flag){
  assert(flag===0||flag===1);
  if(!flag)return g;
  const t=g.tactics,adverse=t.adverse-1;
  assert(t.mate===1&&adverse>=t.realized&&adverse>=0);
  return {...g,tactics:{...t,adverse,rate:adverse/t.n}};
}
export function classify(p,flags){
  assert(flags.length===3);
  const old=pairIndices(p.games);
  assert.deepEqual(old.all,p.ids);
  const games=p.games.map((g,i)=>edit(g,flags[i]));
  const next=pairIndices(games);
  assert.deepEqual(old.mate,next.mate);
  const get=indices=>indices?.map(i=>p.games[i])??null;
  const mate=get(old.mate),prior=get(old.all),after=get(next.all);
  const common=relation(old.all,old.mate);
  const transition=relation(old.all,next.all);
  const x={sample:p.sample,band:p.band,prior,after,mate,common,transition,
    was:!!old.exceptional,now:!!next.exceptional,
    total:flags.reduce((s,v)=>s+v,0),mates:count(p.games,g=>g.tactics.mate)};
  if(!mate)return x;
  const [a,b]=old.mate;
  const difference=games[b].tactics.rate-games[a].tactics.rate;
  const status=Math.abs(difference)<=1e-12?'tie':Math.abs(difference)<.05-1e-12?
    (difference<0?'narrowOpposite':'narrowAligned'):difference<0?'opposite':'aligned';
  return {...x,status,first:flags[a],second:flags[b],earlier:games[a].tactics.adverse>0,
    final:next.all?relation(next.all,old.mate):'noSelection'};
}
function order(pairs,k){
  const direction=([a,b])=>{
    assert(Number.isFinite(a[k].shown)&&Number.isFinite(b[k].shown));
    return Math.sign(a[k].shown-b[k].shown);
  };
  const n=pairs.length,win=count(pairs,p=>direction(p)>0),tie=count(pairs,p=>!direction(p));
  return {win,tie,losses:n-win-tie,agreement:n?(win+tie*.5)/n:null};
}
export function evaluateLabels(rows,edits,past){
  assert.equal(edits.length,rows.length*3);
  const players=rows.map((p,i)=>classify(p,edits.slice(3*i,3*i+3)));
  let seed=467;
  const scores=pairs=>{
    const stats=each(sides,k=>order(pairs,k));
    const differences=each(Object.keys(variants),m=>{
      const [a,b]=variants[m],v=compare(pairs,a,b,seed++);
      assert.equal(v.missing,0);
      if(v.n)assert(Math.abs(stats[b].agreement-stats[a].agreement-v.delta)<1e-10);
      return v;
    });
    return {n:pairs.length,stats,differences};
  };
  function group(set,old){
    const transitions=each(['entry','exit','aligned','opposite','different','neither'],
      k=>count(set,t=>t.transition===k));
    const status=(key,choices,rows)=>each(choices,k=>count(rows,t=>t[key]===k));
    const common=each(['aligned','opposite'],k=>{
      const same=set.filter(t=>t.common===k);
      assert.equal(same.length,old.mate.overlap[k]);
      return {first:count(same,t=>t.first),second:count(same,t=>t.second),
        either:count(same,t=>t.first||t.second),sole:count(same,t=>t.first&&!t.earlier),
        alsoEarlier:count(same,t=>t.first&&t.earlier),earlier:count(same,t=>t.earlier),
        status:status('status',['tie','narrowOpposite','narrowAligned','opposite','aligned'],same),
        final:status('final',['noSelection','different','opposite','aligned'],same),
        ...scores(same.map(t=>t.mate))};
    });
    const check=(v,expected)=>{
      assert.equal(v.n,expected.n);
      for(const k of sides)assert.deepEqual(v.stats[k],expected.scores[k]);
      for(const k of Object.keys(variants))assert.equal(v.differences[k].delta,expected.differences[k].delta);
    };
    const control=scores(set.filter(t=>t.mate).map(t=>t.mate));
    check(control,old.mate);
    const cohorts=each(['prior','after'],key=>{
      const active=set.filter(t=>t[key]);
      const all=active.map(t=>t[key]);
      return {all:scores(all),incomplete:scores(all.filter(p=>p.some(g=>g.unsupported))),
        exceptional:scores(active.filter(t=>key==='prior'?t.was:t.now).map(t=>t[key]))};
    });
    for(const z of ['all','incomplete','exceptional'])check(cohorts.prior[z],old[z].original);
    return {players:set.length,mates:set.reduce((s,t)=>s+t.mates,0),
      edits:set.reduce((s,t)=>s+t.total,0),editedPlayers:count(set,t=>t.total),
      transitions,exceptionalGained:count(set,t=>!t.was&&t.now),exceptionalLost:count(set,t=>t.was&&!t.now),
      common,control,...cohorts};
  }
  const combined=group(players.filter(p=>main.includes(p.sample)),past.combined);
  assert.equal(combined.common.opposite.n,86);assert.equal(combined.common.aligned.n,162);
  const samples=each([...main,'supplement'],s=>each(s==='supplement'?bands.slice(0,2):bands,b=>
    group(players.filter(t=>t.sample===s&&t.band===b),past.samples[s][b])));
  const checks=each(['half','pooled','rankHalf','rankPooled'],k=>
    each(main,s=>each(['prior','after'],v=>screen(each(bands,b=>
      each(['all','incomplete','exceptional'],z=>samples[s][b][v][z].differences[k]))))));
  return {combined,samples,checks};
}
