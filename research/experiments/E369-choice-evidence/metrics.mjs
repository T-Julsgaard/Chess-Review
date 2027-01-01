import assert from 'node:assert/strict';
import {engineExpectedPoints,expectedPoints} from '../../../lib/public-scoring.js';
import {summarize} from '../E285-engine-performance/performance.mjs';
import {classify,categories} from '../E287-decision-evidence/measure.mjs';

export const builds=['nodes18','nodes19'];
const definitions=['first90','all','ties90','small90','legacy'];
const ratio=(n,d)=>d?n/d:null;
const count=(rows,predicate)=>rows.reduce((s,x)=>s+Number(predicate(x)),0);
const sum=(rows,field)=>rows.reduce((s,x)=>s+x[field],0);
const record=(keys,fn)=>Object.fromEntries(keys.map(k=>[k,fn(k)]));
const high=(n,hits)=>n>0&&10*hits>=9*n;

export function observe(pair,outcome,ply) {
  const x=classify(pair,outcome),a=pair[0].score,b=pair.at(-1).score;
  const swing=fn=>fn(a)>=.90&&fn(b)<=.50;
  return {ply,move:pair.at(-1).bestmove,group:x.group,first:x.first,tied:x.tied,
    near:x.near,included:x.included,contested:x.contested,loss:x.loss,mateChange:x.mateChange,
    lostMate:a.mate>0&&!(b.mate>0),
    reversal:swing(engineExpectedPoints)||swing(s=>expectedPoints(s,outcome))};
}
function summary(moves) {
  const s=summarize(moves),{n,first,ties,supported}=s;
  const loss=s.worst>.10+1e-12,lostMate=moves.some(x=>x.lostMate),reversal=moves.some(x=>x.reversal);
  assert(!reversal||loss);
  const veto=loss||lostMate,ok=supported&&!veto;
  const rate=high(n,first),perfect=n>0&&n===first;
  const flags={first90:ok&&rate,all:ok&&perfect,ties90:ok&&high(n,first+ties),
    small90:ok&&high(n,count(moves,x=>x.included)),legacy:s.high};
  return {...s,flags,rate,perfect,loss,lostMate,veto,reversal};
}
export function compare(a,b,turns) {
  assert.equal(a.length,b.length);
  const n=a.length;
  assert(Number.isInteger(turns)&&turns>=n);
  const shared={all:0,first90:0,ties90:0,small90:0,legacy:0};
  let contested=0;
  const otherOnFirst=record(builds,()=>record(categories,()=>0));
  for(let i=0;i<n;i++) {
    const x=a[i],y=b[i];
    assert.equal(x.ply,y.ply);
    assert.equal(x.move,y.move);
    assert(Number.isInteger(x.ply)&&x.ply>=0&&(!i||a[i-1].ply<x.ply));
    if(x.first) otherOnFirst.nodes18[y.group]++;
    if(y.first) otherOnFirst.nodes19[x.group]++;
    if(x.contested&&y.contested) contested++;
    if(x.first&&y.first) shared.first90++;
    if((x.first||x.tied)&&(y.first||y.tied)) shared.ties90++;
    if(x.included&&y.included) shared.small90++;
    if(x.near&&y.near) shared.legacy++;
  }
  shared.all=shared.first90;
  const nodes18=summary(a),nodes19=summary(b);
  return {turns,n,forced:turns-n,contested,nodes18,nodes19,otherOnFirst,shared,
    joint:nodes18.supported&&nodes19.supported};
}

function table(games,k) {
  const left=g=>g.nodes18.flags[k],right=g=>g.nodes19.flags[k];
  const both=count(games,g=>left(g)&&right(g));
  const n18=count(games,left),n19=count(games,right),union=n18+n19-both;
  const sameRoots=count(games,g=>left(g)&&right(g)&&
    (k==='all'?g.shared[k]===g.n:high(g.n,g.shared[k])));
  return {games:games.length,n18,n19,both,only18:n18-both,only19:n19-both,union,sameRoots,
    rate18:ratio(n18,games.length),rate19:ratio(n19,games.length),
    retained18to19:ratio(both,n18),retained19to18:ratio(both,n19),
    positiveAgreement:ratio(2*both,n18+n19)};
}
function direction(games,name) {
  const other=name==='nodes18'?'nodes19':'nodes18';
  const positives=games.filter(g=>g[name].flags.first90);
  const targets=positives.map(g=>g[other]),miss=targets.filter(t=>!t.flags.first90);
  const partition={
    unsupported:count(miss,t=>!t.supported),
    rateOnly:count(miss,t=>t.supported&&!t.rate&&!t.veto),
    vetoOnly:count(miss,t=>t.supported&&t.rate&&t.veto),
    both:count(miss,t=>t.supported&&!t.rate&&t.veto)
  };
  assert.equal(Object.values(partition).reduce((a,b)=>a+b,0),miss.length);
  const otherOnFirst=record(categories,c=>positives.reduce((s,g)=>s+g.otherOnFirst[name][c],0));
  assert.equal(Object.values(otherOnFirst).reduce((a,b)=>a+b,0),sum(positives.map(g=>g[name]),'first'));
  return {positives:positives.length,unconfirmed:miss.length,partition,otherOnFirst,
    rescuedByTies:count(miss,t=>t.flags.ties90),
    additionalBySmall:count(miss,t=>!t.flags.ties90&&t.flags.small90),
    loss:count(miss,t=>t.loss),lostMate:count(miss,t=>t.lostMate),reversal:count(miss,t=>t.reversal)};
}

const quantities={
  rate18:[1,0],rate19:[2,0],retained18to19:[3,1],retained19to18:[3,2],positiveAgreement:[4,5]
};
export function uncertainty(clusters) {
  // Resample complete focal-player histories, including all zero-event clusters.
  const values=clusters.map(gs=>{
    const {games,n18,n19,both}=table(gs,'first90');
    return [games,n18,n19,both,both*2,n18+n19];
  });
  const keys=Object.keys(quantities),samples=record(keys,()=>[]);
  let seed=369;
  const pick=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32*values.length)|0;
  for(let i=0;i<5000;i++) {
    const v=[0,0,0,0,0,0];
    for(let j=0;j<values.length;j++) {
      const row=values[pick()];
      for(let k=0;k<v.length;k++) v[k]+=row[k];
    }
    for(const key of keys) {
      const [a,b]=quantities[key];
      if(v[b]) samples[key].push(v[a]/v[b]);
    }
  }
  return record(keys,key=>{
    const [a,b]=quantities[key],p=samples[key].sort((a,b)=>a-b);
    const contributors=count(values,row=>row[b]>0);
    const events=count(values,row=>row[a]>0);
    const lo=p[124],hi=p[4874];
    return {contributors,events,defined:p.length,
      interval:contributors>=40&&p.length===5000&&lo<hi?[lo,hi]:null};
  });
}
export function aggregate(clusters,intervals=false) {
  const games=clusters.flat();
  const group=predicate=>{
    const selected=games.filter(predicate);
    return {...table(selected,'first90'),supportedBoth:count(selected,g=>g.joint),
      rawPerfect18:count(selected,g=>g.nodes18.perfect),rawPerfect19:count(selected,g=>g.nodes19.perfect)};
  };
  const perBuild=record(builds,key=>{
    const rows=games.map(g=>g[key]);
    return {first:sum(rows,'first'),contested:sum(rows,'contested'),perfect:count(rows,g=>g.perfect),
      raw90:count(rows,g=>g.rate),thinContested:count(rows,g=>g.n>=10&&g.contested<5),
      supported:count(rows,g=>g.supported),unsupported90:count(rows,g=>!g.supported&&g.rate),
      vetoed90:count(rows,g=>g.supported&&g.rate&&g.veto),
      positiveClusters:count(clusters,gs=>gs.some(g=>g[key].flags.first90))};
  });
  return {clusters:clusters.length,games:games.length,decisions:sum(games,'n'),forced:sum(games,'forced'),
    commonFirst:sum(games.map(g=>g.shared),'first90'),commonContested:sum(games,'contested'),perBuild,
    support:{both:count(games,g=>g.joint),only18:count(games,g=>g.nodes18.supported&&!g.nodes19.supported),
      only19:count(games,g=>!g.nodes18.supported&&g.nodes19.supported),
      neither:count(games,g=>!g.nodes18.supported&&!g.nodes19.supported)},
    flags:record(definitions,k=>table(games,k)),
    amongJoint:group(g=>g.joint),commonSupport:group(g=>g.n>=10&&g.contested>=5),
    byLength:{short:group(g=>g.n<10),ten:group(g=>g.n>=10&&g.n<15),
      fifteen:group(g=>g.n>=15&&g.n<25),long:group(g=>g.n>=25)},
    byForced:{many:group(g=>g.turns>0&&5*g.forced>=g.turns),few:group(g=>!g.turns||5*g.forced<g.turns)},
    from18:direction(games,'nodes18'),from19:direction(games,'nodes19'),
    ...(intervals?{uncertainty:uncertainty(clusters)}:{})};
}
export function human(players) {
  const report=(filter,intervals=false)=>aggregate(players.filter(filter).map(x=>x.games),intervals);
  return {primary:report(x=>x.general&&x.y<2000,true),general:report(x=>x.general,true),
    enrolled:report(()=>true),
    bands:{below:report(x=>x.y<800),lower:report(x=>x.y>=800&&x.y<1000),
      midLow:report(x=>x.y>=1000&&x.y<1400),midHigh:report(x=>x.y>=1400&&x.y<1800),
      upper:report(x=>x.y>=1800&&x.y<2000),high:report(x=>x.y>=2000)}};
}
