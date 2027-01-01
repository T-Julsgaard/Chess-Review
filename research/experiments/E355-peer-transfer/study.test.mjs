import test from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../../../lib/chess.js';
import {hash} from '../E281-paired-accuracy/panel.mjs';
import {digest} from '../E282-rating-models/evidence.mjs';
import {disjoint,verifier} from './guards.mjs';
import {display} from '../E285-engine-performance/performance.mjs';
import {methods,build} from '../E350-peer-tails/tail.mjs';
import {label,balanced,select} from './contrasts.mjs';
import {report,screens} from './metrics.mjs';

const root=(w,cp=0)=>({score:{wdl:[w,0,1000-w],cp}});
const mate=m=>({score:{mate:m}});
const top=()=>[root(500)];

test('exclusion checks include the opponent, game and roster counts',()=>{
  const games=[{id:'one',players:[{id:'first'},{id:'other'}]}];
  const reserve={games:[hash('D025:two')],people:[hash('D025:third')]};
  const m={games:1,accounts:1};
  disjoint(games,reserve,m);
  assert.throws(()=>disjoint(games,reserve,{...m,accounts:2}));
  assert.throws(()=>disjoint(games,{...reserve,people:[hash('D025:other')]},m));
  assert.throws(()=>disjoint(games,{...reserve,games:[hash('D025:one')]},m));
});

test('each engine verifies exact repeated restrictions and rejects corrupt signatures',()=>{
  const g={id:'synthetic',moves:['d2d4']};
  const item=cp=>[digest(g),[[['e2e4',20,null,50,900,50],['d2d4',cp,null,50,900,50]]]];
  const a=verifier(Chess),b=verifier(Chess);
  a.inspect(g,item(15));
  a.inspect(g,item(15));
  assert.equal(a.session.repeated,2);
  assert.throws(()=>a.inspect(g,item(16)));
  b.inspect(g,item(16));
  assert.throws(()=>a.inspect({...g,id:'another'},item(15)));
  const wrong=item(15);
  wrong[1][0][1][0]='g1f3';
  assert.throws(()=>a.inspect(g,wrong));
});
function summary(n,count,opportunities=n,severe=0) {
  const x={opportunities,incidents:count,severe,rate:opportunities?count/opportunities:null};
  return {n,result:1,tactics:{n,adverse:0,rate:0},wdl:{...x},curve:{...x}};
}
function score(y,base,rms,tail=rms) {
  const raw=Object.fromEntries(methods.map(k=>[k,y+(k==='rms'?rms:k==='tail'?tail:base)]));
  const shown=Object.fromEntries(methods.map(k=>[k,display(raw[k])]));
  return {rating:y,account:display(y),minimum:100,raw,shown};
}
function example(y=1200,sample='general') {
  const games=[summary(30,0),summary(30,4),summary(30,2)];
  const chosen=select(games);
  const values=[score(y,0,250,280),score(y,0,-300),score(y,0,0)];
  for(const [i,g] of games.entries()) Object.assign(g,{actual:values[i],fixed:values[i],rating:y});
  return {sample,y,games,chosen};
}

test('opportunity and incident boundaries, noisy better search, mate and fixed curve',()=>{
  const text=[[root(99),root(0)],[root(100),root(0)],[root(400),root(100)],
    [root(500),root(600)],[mate(1),mate(-1)],[mate(-1)],[root(500,400),root(500,-400)]];
  const result=label([...text,top(),top(),top()]);
  assert.deepEqual(result.wdl,{opportunities:8,incidents:3,severe:2,rate:3/8});
  assert.equal(result.curve.incidents,2);
  assert.equal(result.curve.severe,2);
  assert.equal(label(Array.from({length:10},()=>[mate(-1)])).wdl.rate,null);
  assert.throws(()=>label(Array.from({length:10},()=>[root(-1)])));
  assert.throws(()=>label([]));
});

test('balanced selection enforces count and exposure controls and deterministic ties',()=>{
  const a=summary(20,0),b=summary(30,3),c=summary(31,10);
  assert.equal(balanced(a,b,'wdl'),true);
  assert.equal(balanced(a,c,'wdl'),false);
  assert.equal(balanced(a,summary(20,1,16),'wdl'),false);
  assert.equal(balanced(a,summary(20,1,17),'wdl'),true);
  const x=select([a,b,c]);
  assert.deepEqual(x.unbalanced,[0,2]);
  assert.deepEqual(x.main,[1,2]);
  const tied=select([a,summary(20,1),summary(20,1)]);
  assert.deepEqual(tied.main,[0,1]);
  assert.equal(tied.tail,null);
  const thin=select([a,summary(20,3,9),summary(30,1)]);
  assert.equal(thin.main,null);
  assert.equal(thin.unbalanced,null);
});

test('SF18 choices can conflict with legal-only selection and equal results are a subset',()=>{
  const games=[summary(20,0),summary(20,3,20,1),summary(20,2)];
  games[0].tactics={n:20,adverse:4,rate:.2};
  games[1].result=0;
  games[0].curve=games[1].curve;
  const x=select(games);
  assert.deepEqual(x.main,[0,1]);
  assert.deepEqual(x.opposes,x.main);
  assert.deepEqual(x.tail,x.main);
  assert.deepEqual(x.severe,x.main);
  assert.equal(x.quiet,null);
  assert.deepEqual(x.legal,[1,0]);
  assert.deepEqual(x.curve,[2,0]);
  assert.equal(x.same,null);
  const old=select(games);
  games[0].actual=null;
  games[2].fixed=score(1200,-400,50);
  assert.deepEqual(select(games),old);
});

test('frozen E350 scorer retains common support and the low tail',()=>{
  const pool=n=>({bandwidth:200,peers:Array.from({length:n},(_,i)=>({rating:1200,weight:1,quality:i}))});
  const reference=Array.from({length:100},(_,i)=>({rating:1200,fresh:i,rms:i,worst:i,blend:i}));
  const forecast=n=>build({models:{five:pool(n)},reference,calibration:{context:{sf19:{model:pool(100)}}}});
  const moves=Array.from({length:40},()=>({eligible:true,bestExpected:.5,played:.45,quality:95,loss:.05}));
  assert.equal(forecast(18)(moves,1200,true),null);
  const full=forecast(100);
  const high=full(moves,1200,true);
  assert(high.raw.tail>high.raw.rms);
  const low=full(moves.map(m=>({...m,quality:1})),1200,true);
  assert.equal(low.raw.rms,low.raw.tail);
});

test('both account modes use exactly the same pairs, with no substitute for missing support',()=>{
  const p=example(),q=example(1600),r=example(1400,'midHigh'),s=example(2000);
  q.games[1].fixed=null;
  const {groups,screens:checks}=report([p,q,r,s]);
  assert.equal(groups.under2000.main.eligible,2);
  assert.equal(groups.under2000.main.n,1);
  assert.equal(groups.under2000.main.missing.fixed,1);
  assert.equal(groups.general.main.n,2);
  assert.equal(groups.midHigh.main.n,1);
  assert.equal(groups.midHighGeneral.main.n,0);
  assert.equal(groups.all.main.n,3);
  assert.equal(checks.rms.decision,'unresolved');
  assert.equal(groups.under2000.main.delta.rmsVsPrior.credit.lower,null);
});

test('account-fixed comparisons, split tails and paired intervals',()=>{
  const a=example(),b=example(1600);
  b.games[1].actual=score(1700,0,-300);
  b.games[1].rating=1700;
  const {groups}=report([a,b]);
  const view=groups.under2000.main;
  assert.equal(view.actual.rms.gap,500);
  assert.equal(view.actual.rms.centered,550);
  assert.equal(view.fixed.rms.gap,550);
  assert.equal(view.actual.rms.cuts[300].otherLow.n,2);
  assert.equal(view.actual.tail.cuts[300].cleanHigh.n,2);
  assert.equal(view.actual.rms.cuts[300].cleanHigh.n,0);
  assert.equal(view.actual.tail.cuts[400].cleanHigh.n,0);
  assert.equal(view.actual.tail.cuts[300].wrongHigh.n,0);
  assert.equal(view.delta.tailVsRms.netHigh.lower,1);
  assert.equal(view.delta.rmsVsPrior.credit.lower,.5);
  assert.equal(groups.all.unclear.n,2);
  a.games[1].actual=score(1200,-300,-300,0);
  assert.throws(()=>report([a]));
});

test('primary and asymmetric screens stay separate and fail closed',()=>{
  const {groups}=report([example(),example(1600)]);
  const u=groups.under2000;
  for(const x of [u.main,u.same,u.quiet,u.curve,u.tail,groups.midLow.main,groups.midHigh.main]) x.n=200;
  assert.equal(screens(groups).rms.decision,'transfer signal');
  assert.equal(screens(groups).tail.decision,'secondary signal');
  groups.midHigh.main.fixed.rms.credit=0;
  assert.equal(screens(groups).rms.decision,'failed screen');
  u.tail.actual.tail.cuts[300].wrongHigh.rate=.006;
  assert.equal(screens(groups).tail.decision,'failed screen');
  u.tail.n=29;
  assert.equal(screens(groups).tail.decision,'unresolved');
  u.quiet.support=.94;
  assert.equal(screens(groups).rms.decision,'unresolved');
});
