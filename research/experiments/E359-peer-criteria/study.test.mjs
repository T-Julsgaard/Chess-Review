import test from 'node:test';
import assert from 'node:assert/strict';
import {display} from '../E285-engine-performance/performance.mjs';
import {report as baseline} from '../E355-peer-transfer/metrics.mjs';
import {select} from '../E355-peer-transfer/contrasts.mjs';
import {cross,each,judge,plain,prepare,scores} from './pairs.mjs';
import {bridge,cell,contrast,credit,decompose,estimate,measures} from './accounting.mjs';
import {parity,report} from './metrics.mjs';

const near=(x,y)=>assert(Math.abs(x-y)<1e-10);
const metric=(n,incidents)=>({opportunities:n,incidents,severe:0,rate:incidents/n});
const game=(w,c,l,sign)=>{
  const n=20,wdl=metric(n,w),curve=metric(n,c);
  const raw={shipped:1300-sign,rms:1300+sign,tail:1300+sign,fiveSoft:1300,fresh:1300};
  const actual={rating:1300,account:1300,minimum:40,raw,shown:each(Object.keys(raw),k=>display(raw[k]))};
  const simple=each(plain,k=>k.startsWith('curve')?-c/20:-w/20);
  const both=Math.min(w,c);
  return {n,result:.5,wdl,curve,other:{n,wdl,curve},tactics:{n,adverse:l,rate:l/n},
    rating:1300,actual,fixed:actual,simple,cross:{opportunity:[0,0,0,n],
      incident:[n-w-c+both,w-both,c-both,both]}};
};
function triple(w=[0,4,2],c=[4,0,2],l=[4,0,2],s=[100,0,-100]){
  const games=w.map((v,i)=>game(v,c[i],l[i],s[i]));
  return {y:1300,games,sample:'general',chosen:select(games)};
}

test('Balanced separation, thin, imbalance and weak abstentions are distinct',()=>{
  const a=game(0,0,0,0),b=game(1,1,1,1);
  assert.deepEqual(judge(a,b,'wdl'),{dir:1,loose:1,status:'ok'});
  assert.equal(judge(b,a,'legal').dir,-1);
  assert.equal(judge(a,a,'curve').status,'tied');
  b.wdl=metric(9,1);
  assert.equal(judge(a,b,'wdl').status,'thin');
  b.wdl=metric(15,1);
  assert.deepEqual(judge(a,b,'wdl'),{dir:0,loose:1,status:'imbalance'});
  b.wdl=metric(21,1);b.n=21;
  assert.deepEqual(judge(a,b,'wdl'),{dir:0,loose:1,status:'weak'});
  assert.throws(()=>credit({pred:{q:1}},0,'q'));
});

test('Raw scale-by-aggregation scores exclude impossible improvement and handle mates',()=>{
  const root=(w,cp)=>({score:{wdl:[w,0,1000-w],cp}});
  const pairs=[...[...Array(7)].map(()=>[root(500,0)]),
    [root(500,0),root(700,20)],[root(500,0),root(200,0)],[{score:{mate:2}},{score:{mate:-2}}]];
  const moves=pairs.map((_,i)=>({loss:[.3,1][i-8]??0,quality:90,bestExpected:.5,eligible:true}));
  const q=scores(pairs,moves);
  near(q.wdlMean,-.13);near(q.wdlRms,-Math.sqrt(.109));
  near(q.curveMean,-.1);near(q.curveRms,-Math.sqrt(.1));
  assert.equal(q.qualityMean,90);assert.equal(q.qualityRms,90);
  assert.deepEqual(cross(pairs),{opportunity:[0,0,0,10],incident:[8,1,0,1]});
  moves[9].loss=0;
  assert.throws(()=>scores(pairs,moves));
});

test('Cluster intervals average players first and preserve covariance across unequal panels',()=>{
  const a=Array.from({length:80},(_,id)=>({id,x:Number(id>=40)}));
  const twice=[...a,...a.slice(0,40)];
  const f=r=>r.x;
  assert.deepEqual(estimate(twice,f),estimate(a,f));
  const x=cell(a,f),y=cell(a.slice(0,60),f);
  near(estimate(a,f).lower,.5-1.96*Math.sqrt(.25/79));
  const change=contrast([1,x],[-1,y]);
  near(change.point,1/6);
  assert(change.lower>0);
  assert.equal(contrast([1,x],[-1,x]).lower,null);
  assert.equal(estimate(a.slice(0,39),f).upper,null);
  assert.equal(estimate([],f).point,null);
});

const breakdown=data=>decompose(data.map(prepare),'wdl','curve',measures(['actual']));
test('Identical games with opposing judgments produce criterion change alone',()=>{
  const {overlap,values}=breakdown([triple()]);
  assert.equal(overlap.strict.opposite,1);
  const d=values.actual_rmsMinus_shipped;
  assert.equal(d.selection.point,0);
  assert.equal(d.criterion.point,-2);
  assert.equal(d.native.point,-2);
  assert.equal(d.opposite.point,-2);
  assert.equal(values.actual_fiveSoft.left.point,.5);
});

test('Peer credit bridges recover displayed margins after account changes, ties and rounding',()=>{
  const pred={wdlMean:-1,wdlRms:0,curveMean:1,curveRms:1,qualityMean:1,qualityRms:0,
    fixedRaw_rms:1,fixedRaw_shipped:-1,fixedRaw_fresh:1,fixedRaw_fiveSoft:-1,
    raw_rms:1,raw_shipped:1,raw_fiveSoft:0,actual_rms:0,actual_shipped:1,actual_fiveSoft:0};
  const {shipped,fiveSoft}=bridge({pred},1);
  assert.deepEqual(shipped,{scale:.75,aggregation:.25,quality:-.5,mapping:.5,account:-1,
    rounding:-.5,total:-.5});
  assert.deepEqual(fiveSoft,{aggregation:-.5,mapping:.5,reference:1,account:-.5,
    rounding:-.5,total:0});
  assert.equal(bridge({pred},-1).shipped.total,.5);
});

test('Pair selection changes with direction held fixed, preserving both crossed cells',()=>{
  // Both criteria agree game zero is better in both native pairs.
  // The other two games swap ranks and the predictor picks game two.
  const p=triple([0,5,3],[0,2,4],[0,2,4],[0,-100,100]);
  const d=breakdown([p]);
  assert.equal(d.overlap.strict.differentGames,1);
  assert.equal(d.values.actual_rms.criterion.point,0);
  assert.equal(d.values.actual_rms.selection.point,-1);
  assert.equal(d.values.actual_rms.native.point,-1);
});

test('Unsupported native pairs cannot be replaced and cross-abstention cannot be imputed',()=>{
  const missing=triple([0,5,3],[0,2,4]);
  missing.games[1].fixed=null;
  const noCross=triple([0,5,0],[0,0,5]);
  const {overlap,values}=breakdown([missing,noCross]);
  assert.equal(overlap.left,1);assert.equal(overlap.right,2);
  assert.equal(overlap.supported.players,1);
  assert.equal(overlap.strict.players,0);
  assert.equal(values.actual_rms.criterion.point,null);
  const other=breakdown([missing,noCross,triple()]);
  assert.equal(other.overlap.strict.players,1);
  const d=other.values.actual_rms;
  near(d.playerMix.point+d.restriction.point+d.selection.point+d.criterion.point,d.native.point);
  const bad=triple();bad.chosen.main=[1,0];
  assert.throws(()=>prepare(bad,0));
});

test('Complete diagnostic reproduces E355, counts all pairs, unanimous and split judgments',()=>{
  const a=triple(),b=triple([0,4,2],[0,4,2],[0,4,2]);
  const c=triple([0,4,2],[0,4,2],[0,0,0]);
  const data=[a,b,c];
  const {groups}=report(data);
  parity(groups,baseline(data).groups);
  const g=groups.under2000,d=g.diagnostic;
  assert.equal(g.decisions.wdl.notChosen.used.pairs,6);
  assert.equal(g.decisions.wdl.native.used.pairs,3);
  assert.equal(g.decisions.wdl.all.used.players,3);
  assert.equal(d.sf18.agrees.match.Mean.point,0);
  assert.equal(d.sf18.opposes.match.Mean.point,1);
  assert.equal(d.votes.groups.onlyWdl.used.pairs,3);
  assert.equal(d.votes.groups.unanimous.used.pairs,3);
  assert.equal(d.legalOnJoint.tied.pairs,3);
  assert.equal(d.transfer.wdl.agreement.point,1);
  assert.equal(groups.below.differences.wdlCurve.values.actual_rms.native.point,null);
  assert(!JSON.stringify(groups).includes('undefined'));
});
