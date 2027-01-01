import assert from 'node:assert/strict';
import test from 'node:test';
import {unsafe} from '../E325-population-histories/guard.mjs';
import {evaluateCalibration as previous} from '../E345-action-values/model.mjs';
import {forecast} from '../E345-action-values/actions.mjs';
import {fold} from '../E345-action-values/thresholds.mjs';
import {path,issue,bases,zero,calibrate,crossfit,reconstruct} from './policy.mjs';
import {harm,diagnostics,concordance} from './effects.mjs';
import {evaluateCalibration,verifyControls} from './model.mjs';
import {grid} from '../E336-direction-risk/model.mjs';

const down=(a,b=0,c=0)=>[0,a,0,b,0,c];
function item(y,B,u=down(0),H=B,shipped=B) {
  const p=path(B,u);
  const win={amount:p.amount,score:p.score};
  return {role:'cal',sample:'general',y,B,H,shipped,weight:1,
    plain:win,protected:win,paths:{plain:p,protected:p}};
}
const training=n=>[700,900,1200,1600,1900,2200].flatMap(y=>
  Array.from({length:n},()=>y<1000?item(y,y+50,down(.9),y):item(y,y)));

test('prefix is nested and stops on a miss even when the last utility is large',()=>{
  const p=path(1200,down(.75,.4,.3));
  assert.equal(p.amount,-300);
  assert.equal(issue(p,'winner',zero),-300);
  assert.equal(issue(p,'marginal',zero),-150);
  assert.equal(issue(p,'marginal',zero,false),0);
  assert.deepEqual(bases.map(down=>issue(p,'marginal',{down})),[-150,-50,-50,0,0]);
  assert.equal(issue(path(1200,down(0,.3,.8)),'marginal',zero),0);
  assert.equal(issue(path(1200,[.9,0,0,0,0,0]),'marginal',zero),50);
  assert.equal(issue(p,'marginal',null),0);
  assert.equal(issue(path(1200,down(0)),'marginal',zero),0);
  assert.equal(path(80,down(.25,.5,.75)).amount,-50);
  assert.equal(issue(path(-100,[.5,0,.5,0,.5,0]),'marginal',zero),0);
  assert.throws(()=>path(1200,down(NaN)));
});

test('all trees use the original feature path independent of rating and sample',()=>{
  const rich=Object.fromEntries(Array.from({length:179},(_,i)=>['x'+i,i]));
  const input={direct:[980,1020,1000],x:{plain:{shipped:900},rich}};
  const H={constant:1000},models={
    plain:down(.5,.4,.3).map(constant=>({constant})),
    protected:down(.1,.2,.04).map(constant=>({constant}))
  };
  const {paths,...base}=reconstruct(input,H,models);
  assert.deepEqual(base,forecast(input,H,models));
  assert.deepEqual(reconstruct({...input,y:700,sample:'other',weight:5},H,models),{...base,paths});
  assert.equal(paths.plain.amount,-300);
  assert.equal(paths.protected.amount,-150);
});

test('same winner and strength can produce different smaller actions',()=>{
  const a=path(1000,down(.9,.3,.4)),b=path(1000,down(-.1,.3,.4));
  assert.equal(a.amount,b.amount);
  assert.equal(a.score,b.score);
  assert.equal(issue(a,'winner',zero),issue(b,'winner',zero));
  assert.equal(issue(a,'marginal',zero),-50);
  assert.equal(issue(b,'marginal',zero),0);
});

test('a smaller visible cut changes severity or overshoot, never the veto',()=>{
  for(const B of [1000,1009.5,1025,1050,1100,1150,1250,1300,1400]) {
    assert.equal(unsafe(B,B-50,1000),unsafe(B,B-300,1000));
  }
  const rows=[item(1000,1100,down(.9,.3,.4)),item(1000,1000,down(.9,.3,.4))];
  const d=diagnostics(rows,'protected').general.amounts[-300];
  assert.equal(d.original.veto,1);
  assert.equal(d.marginal.veto,1);
  assert.equal(d.original.raw.sampled.harmfulOvershoots,1);
  assert.equal(d.marginal.raw.sampled.harmfulOvershoots,0);
  assert.equal(d.original.raw.sampled.points,300);
  assert.equal(d.marginal.raw.sampled.points,50);
  const sample=[{base:1010,next:960,y:1000,weight:2}];
  assert.equal(harm(sample,x=>x).weighted.harmfulOvershoots,2);
  assert.equal(harm(sample,grid).weighted.further,2);
  assert.equal(harm(sample,grid).sampled.harmfulOvershoots,0);
});

test('concordance matches risk cases to identical size and winner-strength bin',()=>{
  const safe=item(900,1250,down(.6,.4,.32)),bad=item(1200,1150,down(-.1,.4,.42));
  bad.weight=2;
  const rows=[safe,bad,item(900,1250,down(.7,.5,.6)),item(1200,1150,down(.3,.4,0))];
  const d=concordance(rows,'plain','veto');
  assert.equal(d.n,4);
  assert.equal(d.pairs,1);
  assert.equal(d.weight,2);
  assert.equal(d.winner,0);
  assert.equal(d.marginal,1);
  assert.equal(concordance([bad],'protected','raw').winner,null);
});

test('a gain-only rule cannot rescue the further-cut veto',()=>{
  const rows=training(25);
  rows[0]=item(700,700,down(.9));
  const result=calibrate(rows).protected.marginal;
  assert.equal(result.minUnsafe,1);
  assert.equal(result.strict.rule,null);
  assert(result.groups.rule);
  assert.equal(result.strict.maxFraction,0);
  assert(result.groups.maxFraction>.5);
  assert.throws(()=>calibrate([{...rows[0],role:'fit'}]));
});

test('strict candidates must beat or match shipped raw and displayed errors',()=>{
  const rows=training(25);
  assert(calibrate(rows).protected.marginal.strict.rule);
  rows[50]=item(1200,1220,down(0),1220,1200);
  assert.equal(calibrate(rows).protected.marginal.strict.rule,null);
  // Raw error 25 vs 26, displayed error 26 vs 24 against the actual 1224.
  rows[50]=item(1224,1249,down(0),1249,1198);
  const result=calibrate(rows).protected.marginal;
  assert.equal(result.strict.rule,null);
  assert.equal(result.failures.middle.midLow.shownShipped,25);
  assert.equal(result.failures.middle.midLow.rawShipped,0);
  rows[50]=item(1200,1200,down(0));
  rows.pop();
  rows.splice(100,1);
  assert.equal(calibrate(rows).protected.marginal.strict.rule,null);
});

test('replay controls match, held-out observations never choose their rule',()=>{
  const rows=training(48),control=previous(rows,0);
  const old=verifyControls(rows,control,control);
  const report=evaluateCalibration(rows,old,0);
  assert.equal(report.selection,'independent follow-up');
  assert.equal(report.held.protected.methods.strict.table.generalBelow.gain.gain,50);
  assert.equal(report.held.protected.paired.strictSameHurdles.general.gain.gain,0);
  assert(Buffer.byteLength(JSON.stringify(report,null,2))<12*1024*1024);
  const altered=rows.slice();
  altered[0]=item(700,700,down(.9));
  const parts=crossfit(altered).parts;
  assert.deepEqual(parts[fold(0)],report.parts[fold(0)]);
  assert(parts.some(p=>!p.rules.protected.marginal.strict.rule));
  control.held.tables.primary.general.n++;
  assert.throws(()=>verifyControls(rows,control,control));
});
