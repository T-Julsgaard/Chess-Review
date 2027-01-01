import assert from 'node:assert/strict';
import test from 'node:test';
import {observe,compare,aggregate,human,uncertainty} from './metrics.mjs';

const p=(cp=0,w=500)=>({cp,wdl:[w,0,1000-w]});
function at(ply,kind='first') {
  const cases={first:[p()],tie:[p(),p()],small:[p(),p(-1,480)],
    costly:[p(),p(0,399)],boundary:[p(),p(0,400)],swing:[p(900,900),p(0,500)],
    lostMate:[{mate:3},p(900,999)],delay:[{mate:3},{mate:4}],
    bigGap:[p(1000,999),p(899,998)],thin:[p(900,950)]};
  const scores=cases[kind];
  return observe(scores.map((score,i)=>({score,bestmove:i===scores.length-1?'e2e4':'d2d4'})),
    {slopePerPawn:1},2*ply);
}
const line=(changes={},n=10)=>Array.from({length:n},(_,i)=>at(i,changes[i]));
const pair=(a={},b={},n=10,forced=0)=>compare(line(a,n),line(b,n),n+forced);
const thin={0:'thin',1:'thin',2:'thin',3:'thin',4:'thin',5:'thin'};
test('literal top rate, exact tie and conservative alternative are separate',()=>{
  const s=pair({0:'tie',1:'small'},{0:'small',1:'small'});
  assert(!s.nodes18.flags.first90&&s.nodes18.flags.ties90&&!s.nodes19.flags.ties90);
  assert(s.nodes18.flags.small90&&s.nodes19.flags.small90);
  assert.equal(at(0,'small').group,'small');
  assert.equal(at(0,'bigGap').group,'uncertain');
  const g=pair({0:'bigGap',1:'bigGap'}).nodes18;
  assert(g.flags.legacy&&!g.flags.small90);
});
test('both clear 90% on different roots, with integer cutoffs',()=>{
  const g=pair({0:'tie'},{9:'tie'});
  assert.equal(g.shared.first90,8);
  const a=aggregate([[g]]);
  assert.equal(a.flags.first90.both,1);
  assert.equal(a.flags.first90.sameRoots,0);
  assert.equal(a.flags.ties90.sameRoots,1);
  assert.equal(a.from18.otherOnFirst.tie,1);
  assert.equal(a.from18.otherOnFirst.first,8);
  assert.equal(a.flags.all.retained18to19,null);
  assert(!pair({0:'small',1:'small'},{},19).nodes18.flags.first90);
  assert(pair({0:'small',1:'small'},{},20).nodes18.flags.first90);
});
test('cost, reversal and mate loss are separate, changed mate length alone is allowed',()=>{
  assert(pair({0:'boundary'}).nodes18.flags.first90);
  assert(!pair({0:'costly'}).nodes18.flags.first90);
  const loss=pair({0:'lostMate'}).nodes18;
  assert(!loss.loss&&loss.lostMate&&loss.flags.legacy&&!loss.flags.first90);
  assert(pair({0:'delay'}).nodes18.flags.first90);
  const m=pair({0:'swing'}).nodes18;
  assert(m.reversal&&m.loss&&!m.flags.first90);
});
test('turn, ply and move mismatch fail rather than pairing a different game',()=>{
  assert.throws(()=>compare(line(),line({},11),11));
  assert.throws(()=>compare(line(),line(),9));
  const other=line();
  other[0].ply=1;
  assert.throws(()=>compare(line(),other,10));
  other[0].ply=0;other[1].move='g1f3';
  assert.throws(()=>compare(line(),other,10));
});
test('short, forced, missing and jointly contested support remain visible',()=>{
  const no=pair({}, {},0),short=pair({}, {},9,6),many=pair({}, {},12,3);
  assert(!no.nodes18.perfect&&short.nodes18.perfect&&!short.nodes18.flags.all);
  const opposed=pair({0:'thin',1:'thin',2:'thin',3:'thin',4:'thin'},
    {5:'thin',6:'thin',7:'thin',8:'thin',9:'thin'});
  assert(opposed.joint&&opposed.contested===0);
  const out=aggregate([[short,many,no],[pair({},thin),opposed]]);
  assert.equal(out.byLength.short.games,2);
  assert.equal(out.byForced.many.games,2);
  assert.equal(out.support.only18,1);
  assert.equal(out.commonSupport.games,1);
  assert.equal(out.from18.partition.unsupported,1);
  assert.equal(out.flags.first90.retained18to19,2/3);
  assert.equal(out.amongJoint.retained18to19,1);
  assert.equal(out.perBuild.nodes18.positiveClusters,2);
});
test('loss accounting partitions misses in source direction and rescue counts are disjoint',()=>{
  const a=aggregate([[pair({},thin),pair({},{0:'tie',1:'tie'}),pair({},{0:'small',1:'small'})],
    [pair({},{0:'lostMate'}),pair({},{0:'swing',1:'small'}),pair()]]);
  assert.deepEqual(a.from18.partition,{unsupported:1,rateOnly:2,vetoOnly:1,both:1});
  assert.equal(a.from18.rescuedByTies,1);
  assert.equal(a.from18.additionalBySmall,1);
  assert.equal(a.from18.loss,1);assert.equal(a.from18.reversal,1);assert.equal(a.from18.lostMate,1);
  assert.equal(a.flags.first90.positiveAgreement,2/7);
  assert.equal(a.flags.first90.retained19to18,1);
});
test('whole-player uncertainty handles empty, rare and degenerate cases',()=>{
  const one=pair(),two=pair({},{0:'costly'});
  const data=Array.from({length:40},(_,i)=>Array(3).fill(i<20?one:two));
  const a=uncertainty(data);
  assert.deepEqual(a,uncertainty(data));
  assert.equal(a.retained19to18.contributors,20);
  assert.equal(a.retained19to18.interval,null);
  assert.equal(a.rate18.interval,null);
  assert.equal(uncertainty(data.slice(1)).retained18to19.interval,null);
  const [lo,hi]=a.retained18to19.interval;
  assert(lo<.40&&hi>.60);
  assert.equal(uncertainty([]).positiveAgreement.defined,0);
});
test('enrollment bands and general draw are distinct',()=>{
  const data=[799,800,1000,1400,1800,2000].map((y,i)=>({y,general:i!==1,games:Array(3).fill(pair())}));
  const r=human(data);
  assert.equal(r.general.clusters,5);assert.equal(r.primary.games,12);
  for(const band of Object.values(r.bands)) assert.equal(band.games,3);
});
