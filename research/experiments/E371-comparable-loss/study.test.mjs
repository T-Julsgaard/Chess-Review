import assert from 'node:assert/strict';
import test from 'node:test';
import {each,scales,comparable,measure,index,point,percentile,flag,score,evaluate} from './loss.mjs';
import {group,gates,tables,intervals} from './metrics.mjs';

const p=(w,cp=0)=>({score:{cp,wdl:[w,0,1000-w]}});
const mate=n=>({score:{mate:n}});
const standard=[p(500)];
function sample(n=10,change={}) {
  const roots=Array.from({length:n},(_,i)=>({legal:20,ply:i*2}));
  const pairs=roots.map((_,i)=>change[i]??standard);
  return measure(roots,pairs);
}
const item=(v,extra={})=>({o:10,c:1,l:Math.log(20),v,...extra});
const train=(v,n=200)=>index(Array.from({length:3*n},()=>each(scales,()=>item(v))));

test('opportunity, contest and nonforced counts are independent',()=>{
  assert.equal(sample(9).wdl.point,null);
  assert(!sample(10,{0:[p(99)]}).wdl.point);
  const x=sample(11,{0:[p(99)],1:[p(100),p(0)]});
  assert.equal(x.wdl.point.o,10);
  assert.equal(x.curve.point.o,11);
  assert(Math.abs(x.wdl.point.v-.01)<1e-12);
  assert.equal(x.wdl.point.c,1);
  const one=sample(10,Object.fromEntries(Array.from({length:6},(_,i)=>[i,[p(950)]])));
  assert.equal(one.wdl.point,null);
  assert(one.curve.point);
  assert.throws(()=>measure([{ply:1,legal:1}],[standard]));
  assert.throws(()=>measure([{ply:1,legal:2},{ply:1,legal:2}],[standard,standard]));
});
test('unwinnable padding does not dilute losses, two scales cannot silently replace one another',()=>{
  const base=sample(10,{0:[p(500),p(400,-50)]});
  const padded=sample(12,{0:[p(500),p(400,-50)],10:[mate(-2)],11:[mate(-1)]});
  for(const key of scales){
    assert.equal(base[key].point.o,padded[key].point.o);
    assert.equal(base[key].point.v,padded[key].point.v);
  }
  const sparse=sample(10,{0:[mate(-1)]});
  assert.equal(score(sparse,train(.1)).flags.matched,null);
  const disagreement=sample(10,{0:[p(500),p(250)]});
  const flags=score(disagreement,train(.02)).flags;
  assert.deepEqual(flags,{matched:0,unmatched:0,wdl:-1,curve:1});
});
test('preserve both vetoes and report independently, with no delay penalty on winning mates',()=>{
  const source=train(.15);
  for(const pair of [[p(500),p(200)],[p(500),p(500,-500)],[mate(3),p(1000,2000)]]) {
    const x=sample(10,{0:pair});
    assert(x.veto);assert.equal(score(x,source).flags.matched,0);
    assert(score(x,source).vetoed);
  }
  const keep=sample(10,{0:[mate(2),mate(4)]});
  assert(!keep.veto);
  assert.equal(score(keep,source).flags.matched,1);
  assert.equal(flag([.1,.01],true),-1);
  assert.equal(flag([.9,.99],false),1);
  assert.equal(flag([null,.99],false),null);
});
test('reference gives each distinct player equal mass after matching, even with repeated games',()=>{
  const x=item(.2),a=item(.3),b=item(.1),far=item(.1,{o:16});
  const rows=Array.from({length:200},(_,i)=>i<100?[a,far,far]:[b,b,b]);
  const out=percentile(x,rows);
  assert.equal(out.accounts,200);
  assert.equal(out.matched,.5);
  assert(Math.abs(out.unmatched-1/6)<1e-12);
  rows[0]=[far,far,far];
  assert.equal(percentile(x,rows).matched,null);
  assert.notEqual(percentile(x,rows).unmatched,null);
  assert.equal(percentile(x,Array(200).fill([x])).matched,.5);
  assert.equal(percentile(x,Array(199).fill([a,a,a])).unmatched,null);
  assert.throws(()=>index([point(sample())]));
  const ref=index([point(sample()),point(sample(9)),point(sample())]);
  assert.equal(ref.wdl.length,1);assert.equal(ref.wdl[0].length,2);
});
test('all match criteria are inclusive at their boundaries',()=>{
  const x=item(.1),y=item(.2,{o:15,c:.85,l:x.l+.5});
  assert(comparable(x,y)&&comparable(y,x));
  for(const d of [{o:16},{c:.849},{l:x.l+.501}])assert(!comparable(x,{...y,...d}));
});
test('no account or result enters scores; overlap is on exact opportunities',()=>{
  const a=sample(11,{0:[p(99)]}),b=sample(11,{10:[p(99)]});
  const r={nodes18:train(.15),nodes19:train(.15)};
  const x=evaluate(a,b,r);
  assert.deepEqual(x,evaluate({...a,rating:150,result:1},{...b,rating:2499,result:0},r));
  assert.deepEqual(x.overlap.wdl,{both:9,union:11});
  assert.deepEqual(x.overlap.curve,{both:11,union:11});
});

function game(left,right,plain=left) {
  function one(f) {
    return {flags:{matched:f,unmatched:plain,wdl:f,curve:f},thin:f===null,severe:false,lostMate:false,
      vetoed:false,ranks:each(scales,()=>({accounts:300}))};
  }
  return {nodes18:one(left),nodes19:one(right),overlap:each(scales,()=>({both:10,union:12}))};
}
const player=(games,selected={all:[0,1]})=>({games,selected});
test('support, shared positives and opposite tails include unconfirmed comparisons',()=>{
  const r=tables([[game(1,1),game(1,null),game(1,-1)],[game(0,0),game(-1,-1),game(-1,-1)]]).matched;
  assert.equal(r.flags.high.from.nodes18.players,1);
  assert.equal(r.flags.high.from.nodes18.retained,1/3);
  assert.equal(r.flags.high.agreement,.5);
  assert.equal(r.flags.high.from.nodes18.missing,1);
  assert.equal(r.flags.high.from.nodes18.opposite,1);
  assert.equal(r.flags.high.overlap.wdl.ten,1);
  assert.equal(r.joint,5);assert.equal(r.flips,1);
  assert.equal(tables([]).matched.flags.high.agreement,null);
});
test('pair signs and denominators retain unavailable paired decisions',()=>{
  const r=group([player([game(1,-1,0),game(-1,1,0),game(0,0)]),
    player([game(1,null,0),game(null,-1,0),game(0,0)])],false);
  const a=r.contrasts.nodes18.all,b=r.contrasts.nodes19.all;
  assert.equal(a.matched.net,.75);assert.equal(a.delta.net,.75);
  assert.equal(b.matched.net,-.25);assert.equal(b.matched.missing,1);
  assert.equal(b.delta.wrongRate,.5);
  assert.equal(b.delta.cleanerLowRate,.5);
  assert.equal(b.delta.otherHighRate,.5);
  assert.equal(r.contrasts.nodes18.same.matched.net,null);
});
test('paired bootstrap resamples players and suppresses sparse or degenerate intervals',()=>{
  const rows=Array.from({length:60},(_,i)=>player(Array(3).fill(game(i<30?1:0,i<30?1:0))));
  const a=intervals(rows);
  assert.deepEqual(a,intervals(rows));
  const [lo,hi]=a['nodes18.matched.high'].ci;
  assert(lo<.4&&hi>.6);
  assert.equal(a['nodes18.matched.highRetention'].contributors,30);
  assert.equal(a['nodes18.matched.highRetention'].ci,null);
  assert.equal(a['nodes18.coverageGain'].ci,null);
  assert.equal(a['low.matched.agreement'].defined,0);
  assert.equal(a['nodes19.all.netGain'].ci,null);
});
test('screen requires useful matching, agreement, support, net, and under-800 safeguards',()=>{
  const p={matched:{flips:0,byBuild:{},flags:{}},contrasts:{},coverageGain:{},intervals:{},agreementGain:{}};
  for(const b of ['nodes18','nodes19']){
    p.matched.byBuild[b]={coverage:.7};p.coverageGain[b]=-.1;
    p.contrasts[b]={all:{matched:{net:.1,n:40},delta:{net:.03,wrongRate:.03,cleanerLowRate:0,otherHighRate:0}}};
    p.intervals[b+'.all.matched.net']={ci:[.01,.2]};
  }
  for(const k of ['low','high']){
    p.matched.flags[k]={agreement:.70,from:{nodes18:{rate:.03,players:40},nodes19:{rate:.15,players:40}}};
    p.intervals[k+'.matched.agreement']={ci:[.61,.80]};p.agreementGain[k]=.02;
  }
  const bands={below:structuredClone(p)};
  assert(gates(p,bands).pass);
  p.contrasts.nodes19.all.delta.net=.029;
  assert(!gates(p,bands).pass);
  p.agreementGain.high=.04;p.agreementGain.low=.03;
  assert(gates(p,bands).pass);
  bands.below.contrasts.nodes18.all.delta.cleanerLowRate=.04;
  assert(!gates(p,bands).pass);
  bands.below.contrasts.nodes18.all.matched.n=39;
  const r=gates(p,bands);assert(!r.pass&&r.unresolved.includes('nodes18.below.cleanerLowRate'));
});
