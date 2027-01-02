import assert from 'node:assert/strict';
import {engineExpectedPoints,expectedPoints} from '../../../lib/public-scoring.js';
import {decode} from '../E282-rating-models/compact.mjs';
import {qualities} from '../E330-peer-quality/quality.mjs';
import {each} from '../E371-comparable-loss/loss.mjs';
import {losses} from '../E441-severe-recovery/severe.mjs';
import {select} from '../E448-early-feedback/feedback.mjs';
import {compare} from '../E452-rating-contrasts/ratings.mjs';

const eps=1e-12;
const count=(rows,f)=>rows.filter(f).length;
const points=s=>[engineExpectedPoints(s),expectedPoints(s,{slopePerPawn:.5})];
export function windowAfter(trace,i,events){
  assert(trace.length===events.length&&i>=0&&i<trace.length);
  const lost=trace[i].played.every(v=>v<=.1+eps);
  const later=trace.slice(i+1);
  const first=lost?later.find(t=>t.best.every(v=>v>=.25-eps)):null;
  const retained=!!first&&first.played.every(v=>v>=.25-eps);
  const decisions=later.map((t,j)=>({...t,event:events[i+j+1]}))
    .filter(t=>t.best.every(v=>v>=.1-eps&&v<.95)).slice(0,10);
  let steady=null,adverse=null;
  if(decisions.length===10){
    steady=decisions.every(t=>t.best.every((v,k)=>v-t.played[k]<.1-eps));
    adverse=count(decisions,t=>t.event.adverse);
  }
  return {lost,returned:!!first,retained,available:decisions.length,steady,adverse};
}
export function isolatedQuality(moves,i){
  assert(i>=0&&i<moves.length);
  const result=qualities(moves.map((v,j)=>j===i?{...v,quality:100}:v));
  return result.rms;
}
export function describe(moves,obs,profile,prior,legal){
  const pairs=moves.map(m=>obs[m.ply-1].map(decode));
  assert.deepEqual(losses(pairs),profile);
  const i=select(profile.all);
  if(prior)assert.equal(i,prior.i);
  if(i<0)return null;
  const trace=pairs.map(p=>({best:points(p[0].score),played:points(p.at(-1).score)}));
  const events=legal(),v=events[i];
  const confirmed=!!(v.realized||v.offeredMate||v.missedMate);
  if(prior)assert.equal(confirmed,prior.confirmed);
  return {i,loss:profile.all[i],isolated:count(profile.all,x=>x>=.30-eps)===1,
    confirmed,perfect:isolatedQuality(moves,i),...windowAfter(trace,i,events)};
}
export function credit(g,perfect){
  assert(g.rms&&perfect&&perfect.shown>=g.rms.shown&&perfect.raw>=g.rms.raw);
  if(!g.early)assert.deepEqual(perfect,g.rms);
  g.perfect=perfect;
  g.selective=g.early?.isolated&&g.early.steady?perfect:g.rms;
}
export function postCheck(players){
  const outcomes=[];
  for(const p of players){
    const games=p.games.map(g=>g.early);
    for(const [a,b] of [[0,1],[0,2],[1,2]]){
      const x=games[a],y=games[b];
      if(x?.steady==null||y?.steady==null||x.steady===y.steady)continue;
      outcomes.push(Math.sign((y.adverse-x.adverse)*(x.steady?1:-1)));
      break;
    }
  }
  return {n:outcomes.length,win:count(outcomes,x=>x===1),tie:count(outcomes,x=>x===0),loss:count(outcomes,x=>x===-1)};
}
export function continuation(games){
  const rows=games.filter(g=>g.early),complete=rows.filter(g=>g.early.steady!==null);
  const detail=pool=>({n:pool.length,adverse:pool.reduce((a,g)=>a+g.early.adverse,0),
    clean:count(pool,g=>!g.early.adverse),isolated:count(pool,g=>g.early.isolated)});
  return {games:games.length,n:rows.length,unsupported:count(rows,g=>g.unsupported),
    isolated:count(rows,g=>g.early.isolated),confirmed:count(rows,g=>g.early.confirmed),
    lost:count(rows,g=>g.early.lost),returned:count(rows,g=>g.early.returned),
    retained:count(rows,g=>g.early.retained),lostComplete:count(complete,g=>g.early.lost),
    complete:complete.length,steady:detail(complete.filter(g=>g.early.steady)),
    unsteady:detail(complete.filter(g=>!g.early.steady)),
    raised:count(rows,g=>g.perfect.shown>g.rms.shown),
    raisedSelective:count(rows,g=>g.selective.shown>g.rms.shown)};
}
const win=([a,b],k)=>a[k].shown>b[k].shown;
const lost=(p,a,b)=>win(p,a)&&!win(p,b);
const half=([a,b],k)=>(1+Math.sign(a[k].shown-b[k].shown))/2;
export function contrasts(pairs){
  const n=pairs.length;
  const pl=p=>lost(p,'peers','rms'),ml=p=>lost(p,'moves','direct');
  const pg=p=>lost(p,'rms','peers'),mg=p=>lost(p,'direct','moves');
  const rate=k=>n?pairs.reduce((s,p)=>s+half(p,k),0)/n:null;
  return {n,order:each(['peers','rms','moves','direct','perfect','selective'],rate),
    pl:count(pairs,pl),pg:count(pairs,pg),ml:count(pairs,ml),mg:count(pairs,mg),
    bothLost:count(pairs,p=>pl(p)&&ml(p)),bothGained:count(pairs,p=>pg(p)&&mg(p)),
    undoPeerLoss:count(pairs,p=>pl(p)&&win(p,'perfect')),
    erasePeerGain:count(pairs,p=>pg(p)&&!win(p,'perfect'))};
}
export function split(pairs){
  const only=(p,j)=>p[j].early&&!p[1-j].early;
  const incomplete=p=>p.some(g=>g.unsupported);
  const out={all:pairs,incomplete:pairs.filter(incomplete),supported:pairs.filter(p=>!incomplete(p)),
    neither:pairs.filter(p=>p.every(g=>!g.early)),both:pairs.filter(p=>p.every(g=>g.early))};
  for(const [i,k] of ['clean','worse'].entries()){
    const rows=pairs.filter(p=>only(p,i));
    out[k]=rows;
    for(const [key,f] of Object.entries({
      Isolated:e=>e.isolated,Steady:e=>e.steady,Complete:e=>e.steady!==null,
      IsolatedSteady:e=>e.isolated&&e.steady,Lost:e=>e.lost,Returned:e=>e.returned,Confirmed:e=>e.confirmed
    }))out[k+key]=rows.filter(p=>f(p[i].early));
  }
  assert.equal(out.clean.length+out.worse.length+out.neither.length+out.both.length,pairs.length);
  return out;
}
export function analyze(rows){
  let seed=453;
  const group=players=>{
    const pool=players.filter(p=>p.pair).map(p=>p.pair);
    const cells=split(pool);
    const tables=each(Object.keys(cells),k=>{
      const r=cells[k];
      return {...contrasts(r),perfect:compare(r,'rms','perfect',seed++),
        selective:compare(r,'rms','selective',seed++)};
    });
    return {continuation:continuation(players.flatMap(p=>p.games)),post:postCheck(players),tables};
  };
  const samples=each(['cal','general','supplement'],k=>each(
    k==='supplement'?['below','lower']:['below','lower','midLow','midHigh'],
    b=>group(rows.filter(r=>r.sample===k&&r.band===b))));
  const screen=each(['cal','general'],k=>{
    const g=samples[k],v=g.lower.tables.all.selective;
    return {positive:!!v.ci&&v.ci[0]>0,protection:['midLow','midHigh'].every(b=>
      ['all','incomplete'].every(z=>{
        const w=g[b].tables[z].selective;
        return w.n>0&&w.delta>=0&&!w.newMissing&&!w.toLoss;
      }))};
  });
  return {samples,screen};
}
