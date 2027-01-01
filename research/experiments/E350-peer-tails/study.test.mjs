import test from 'node:test';
import assert from 'node:assert/strict';
import {soften} from '../E313-narrow-peers/model.mjs';
import {display} from '../E285-engine-performance/performance.mjs';
import {bonus,build,methods} from './tail.mjs';
import {report,screen} from './metrics.mjs';

const fixture=(n=100,five=100)=>{
  const pool=count=>({bandwidth:200,peers:Array.from({length:count},(_,i)=>
    ({weight:1,rating:1200,quality:i}))});
  return {models:{five:pool(five)},calibration:{context:{sf19:{model:pool(100)}}},
    reference:Array.from({length:n},(_,i)=>({rating:1200,fresh:i,rms:i,worst:i,blend:i}))};
};
const moves=(n=40,quality=95,bestExpected=.5)=>Array.from({length:n},()=>
  ({eligible:true,quality,loss:1-quality/100,bestExpected,played:.45}));

test('positive expansion is monotone, continuously limited and ignores the display',()=>{
  for(const [p,m,n] of [[.8,40,100],[.1,40,100],[.99,20,100],[.99,40,20]]) {
    assert.equal(bonus(p,m,n),0);
  }
  assert(Math.abs(bonus(.9,30,60)-6.25)<1e-10);
  assert.throws(()=>bonus(.9,50,19));
  let last;
  for(let i=1;i<10000;i++) {
    const p=i/10000;
    const raw=soften(1279,1279+400*Math.log10(p/(1-p)));
    const lift=bonus(p,40,100);
    assert(lift>=0&&lift<=50);
    if(last) {
      const slope=1+(lift-last.lift)/(raw-last.raw);
      assert(slope>=1&&slope<=1.691);
    }
    last={raw,lift};
  }
});

test('common E330 eligibility, exact public parity and opportunity taper',()=>{
  const forecast=build(fixture());
  assert.equal(forecast(moves(9),1200,true),null);
  assert.equal(forecast(moves(40,100,0),1200,true),null);
  assert.equal(build(fixture(19))(moves(),1200,true),null);
  assert.equal(build(fixture(100,19))(moves(),1200,true),null);
  for(const rows of [moves(19),moves(20),moves(40,10),moves(40,95,.025)]) {
    const s=forecast(rows,1200,true);
    assert.equal(s.raw.rms,s.raw.tail);
  }
  const score=forecast(moves(40),1200,true);
  assert(score.raw.tail-score.raw.rms>40);
  const mid=forecast(moves(30),1200,true);
  assert(Math.abs(2*(mid.raw.tail-mid.raw.rms)-(score.raw.tail-score.raw.rms))<1e-10);
  const tied=forecast(moves(40,49.5),1200,true);
  assert.equal(tied.shown.tail,tied.account);
  assert.throws(()=>forecast(moves(),NaN));
});

function score(rating,base,lift=0) {
  const raw=Object.fromEntries(methods.map(k=>[k,rating+base+(k==='tail'?lift:0)]));
  const shown=Object.fromEntries(methods.map(k=>[k,display(raw[k])]));
  return {raw,shown,minimum:100,rating,account:display(rating)};
}
function triple(y,weight,a,b) {
  function row(n,adverse,s) {
    return {n,tactics:{n,adverse,rate:adverse/n},actual:s,fixed:s,result:1};
  }
  return {y,weight,games:[row(40,0,a),row(30,4,b),row(15,1,score(y,0))]};
}

test('count both directions and sensitivity cutoffs independently with weights',()=>{
  const a=triple(1200,2,score(1200,268,16),score(1200,-300));
  const b=triple(1500,1,score(1500,-400),score(1500,300,5));
  const {primary,groups}=report([a,b]);
  const g=groups.under2000.exceptional;
  assert.equal(primary.decision,'unresolved');
  assert.equal(g.delta.rms.gap.lower,null);
  assert.equal(g.actual.tail.reversed,1/3);
  assert.equal(g.actual.tail.cuts[300].cleanHigh.rate,2/3);
  assert.equal(g.actual.tail.cuts[300].wrongHigh.rate,1/3);
  assert.equal(g.actual.tail.cuts[300].otherLow.rate,2/3);
  assert.equal(g.actual.tail.cuts[300].wrongLow.rate,1/3);
  assert.equal(g.actual.rms.cuts[300].cleanHigh.n,0);
  assert.equal(g.actual.rms.cuts[200].cleanHigh.n,1);
  assert.equal(g.actual.tail.cuts[400].otherLow.n,0);
  assert.equal(g.actual.tail.cuts[400].wrongLow.n,1);
  assert.equal(g.delta.rms.gap.point,9);
  assert.equal(groups.general.games.short.actual.methods.tail.same.rate,1);
  assert.equal(groups.general.games.short.actual.rawChanged.n,0);
});

test('unsupported selected pairs are retained in the denominator with no substitution',()=>{
  const p=triple(1200,1,score(1200,0),score(1200,-300));
  p.games[1].fixed=null;
  const {groups}=report([p]);
  const g=groups.general;
  assert.equal(g.all.eligible.n,1);
  assert.equal(g.all.supported.n,0);
  assert.deepEqual(g.all.unavailable,{actual:0,fixed:1});
  assert.equal(g.flat.actual.tail.rate,null);
  assert.equal(g.games.all.supported.n,2);
  assert.equal(g.games.all.actual.unavailable,0);
  assert.equal(g.games.all.fixed.unavailable,1);
  assert.equal(g.all.actual.tail.credit,null);
});

test('flat histories, band boundaries and short evidence remain visible',()=>{
  const data=[799,800,1000,1400,1800,2000].map(y=>triple(y,1,score(y,0),score(y,0)));
  const {groups}=report(data);
  for(const band of ['below','lower','midLow','midHigh','upper','high']) {
    assert.equal(groups[band].players.n,1);
  }
  assert.equal(groups.under2000.complete.n,5);
  assert.equal(groups.general.flat.fixed.rms.rate,1);
  assert.equal(groups.under2000.all.actual.tail.credit,.5);
  data[0].games[2].result=null;
  assert.throws(()=>report(data));
});

test('account changes, short-game and negative invariance',()=>{
  const p=triple(1200,1,score(1200,0),score(1200,-300));
  p.games[1].actual=score(1300,-300);
  p.games[1].result=0;
  const {groups:{under2000:g}}=report([p]);
  assert.equal(g.all.actual.tail.gap,200);
  assert.equal(g.all.actual.tail.centered,300);
  assert.equal(g.all.fixed.tail.gap,300);
  assert.equal(g.same.eligible.n,0);
  p.games[2].actual=score(1200,250,10);
  assert.throws(()=>report([p]));
  p.games[2].actual=p.games[2].fixed;
  p.games[1].actual=score(1300,-300,15);
  assert.throws(()=>report([p]));
});

test('fail closed on thin data, unhelpful gains or extra flags',()=>{
  const data=[1200,1200,1500,1500].map(y=>triple(y,1,score(y,250,30),score(y,-300)));
  const {groups}=report(data);
  assert.equal(groups.under2000.exceptional.delta.rms.netHigh.lower,1);
  assert.equal(screen(groups).decision,'unresolved');
  // Exercise decision logic independently of the size and spread estimates.
  for(const group of Object.values(groups)) {
    for(const key of ['all','same','exceptional']) group[key].supported={n:500,effective:350};
    for(const bin of Object.values(group.games)) {
      bin.supported.n=100;
      for(const mode of ['actual','fixed']) {
        const {rms,tail}=bin[mode].methods;
        tail.cuts[300].high.rate=rms.cuts[300].high.rate;
      }
    }
  }
  assert.equal(screen(groups).decision,'independent follow-up');
  groups.under2000.exceptional.fixed.tail.cuts[300].wrongHigh.rate=.006;
  assert.equal(screen(groups).decision,'failed screen');
  groups.under2000.exceptional.fixed.tail.cuts[300].wrongHigh.rate=0;
  groups.midHigh.all.actual.tail.gap=1;
  assert.equal(screen(groups).decision,'failed screen');
  groups.midHigh.all.support=.94;
  assert.equal(screen(groups).decision,'unresolved');
});
