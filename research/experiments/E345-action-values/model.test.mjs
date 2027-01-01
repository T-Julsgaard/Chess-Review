import test from 'node:test';
import assert from 'node:assert/strict';
import {best,masses,target,forecast,shifts,objectives,each} from './actions.mjs';
import {apply,crossfit,fold,search,thresholds} from './thresholds.mjs';
import {evaluateCalibration,impact,displayAudit} from './model.mjs';

const close=(a,b)=>assert(Math.abs(a-b)<1e-8);
const levels=[700,900,1200,1550,1900,2100];
const row=(y,B=y,amount=0,score=0,H=y)=>({
  role:'cal',sample:'general',y,B,H,shipped:B,weight:y<1000?1:y<1400?2:y<1800?3:4,
  plain:{amount,score},protected:{amount,score}
});
const good=()=>levels.map(y=>y<1000?row(y,y+200,-150,35):row(y));
const copies=(make,n=40)=>Array.from({length:n},make).flat();

test('action utility separates overshoot from further cuts and includes grid ties',()=>{
  assert.equal(target(1200,1100,-150,'plain'),1/3);
  assert.equal(target(1200,1200,-150,'protected'),-3);
  assert.equal(target(1210,1200,-50,'protected'),-2.2);
  assert.equal(target(1100,1050,-150,'protected'),-2/3);
  assert.equal(target(1200,1200,150,'protected'),-2);
  assert.equal(target(1000,1000,50,'protected'),-2);
  assert.equal(target(1800,1800,50,'protected'),-1);
  assert.equal(target(950,950,-50,'protected'),-2);
  assert.equal(target(900,600,-300,'protected'),1);
  assert.throws(()=>target(900,600,-75,'plain'));
});

test('best action uses gain in points, not normalized utility, and honors boundaries and ties',()=>{
  assert.deepEqual(best(1200,[0,0,-1,-1,-1,-1]),{amount:0,score:0});
  assert.deepEqual(best(1200,[.75,.75,.25,.25,0,0]),{amount:50,score:37.5});
  assert.deepEqual(best(1200,[.9,0,0,.4,0,0]),{amount:-150,score:60});
  assert.deepEqual(best(80,[0,.2,0,1,0,1]),{amount:-50,score:10});
  assert.deepEqual(best(4990,[1,0,1,0,1,0]),{amount:0,score:0});
  assert.throws(()=>best(1100,[1,1,1,1,NaN,1]));
});

test('group costs allocate exactly the declared mass and never use calibration or test roles',()=>{
  const fit=levels.map(y=>({y,role:'fit',sample:'general',weight:1}));
  fit.push({...fit[0],sample:'below'},{...fit[1],sample:'lower'});
  const w=masses(fit);
  close(w[0],.8);close(w[7],.3);close(w[4],1.1);close(w[5],.5);
  close(w.reduce((s,v)=>s+v,0),6);
  for(const patch of [{role:'test'},{role:'cal'},{sample:'lower'},{weight:2}]){
    assert.throws(()=>masses([{...fit[0],...patch},...fit.slice(1)]));
  }
  assert.throws(()=>masses(fit.filter(r=>r.y!==1550)));
});

test('simulated regressors cannot query the target, role or sampling fields',()=>{
  const game={direct:[1000,1200,1100],x:{plain:{shipped:1200},
    rich:each(Array.from({length:179},(_,i)=>'k'+i),()=>0)}};
  const trees=each(objectives,()=>shifts.map(a=>({constant:a===-150 ? .7 : 0})));
  const predict=row=>forecast(row,{constant:800},trees);
  const a=predict(game);
  assert.equal(a.B,1100);assert.equal(a.H,800);assert.equal(a.protected.amount,-150);
  assert.deepEqual(a,predict({...game,y:2000,player:'other',opponent:1900,
    role:'test',gameY:[2000,2010,2000],sample:'below',result:1,weight:0}));
});

test('abstain at a failing direction, keep exact ties together, and never retry another action',()=>{
  const rows=good();
  rows.push(row(1200,1200,-150,15));
  const {strict,groups}=search(rows,'protected');
  assert.equal(strict.rule.down,20);
  assert.equal(strict.rule.up,null);
  assert.deepEqual(strict.rule,groups.rule);
  assert.equal(apply(1200,{amount:-150,score:20},strict.rule),1050);
  assert.equal(apply(1200,{amount:-150,score:19},strict.rule),1200);
  assert.equal(apply(1200,{amount:300,score:350},strict.rule),1200);
  assert.equal(apply(1200,{amount:-150,score:300},null),1200);
  rows.at(-1).protected.score=35;
  const blocked=search(rows,'protected');
  assert.equal(blocked.strict.rule,null);
  assert.equal(blocked.groups.rule,null);
  assert.equal(blocked.minCuts,null);
});

test('separate a binding further-cut veto from group protection and beginner retention',()=>{
  const rows=good();
  rows.push(row(1200,1200,-50,35),row(1200,1050,150,20));
  const {strict,groups,minCuts}=search(rows,'plain');
  assert.equal(strict.feasible,0);
  assert.equal(strict.maxFraction,0);
  assert.equal(groups.maxFraction,.75);
  assert.equal(groups.rule.cuts,1);
  assert.equal(minCuts,1);
  rows[0].H=700;
  rows[0].B=1100;
  const blocked=search(rows,'plain');
  assert.equal(blocked.groups.feasible,0);
  assert.equal(blocked.groups.maxFraction,.375);
});

test('weighted search agrees with exhaustive individual scoring on the grid',()=>{
  const rows=copies(good,6);
  for(let i=0;i<rows.length;i++){
    const r=rows[i];
    if(r.y<1000)continue;
    const d=i%4<2?-50:50;
    rows[i]=row(r.y,r.y+(i%5===0?0:-d),d,i%5===0?15:10+(i*7)%105);
  }
  const actual=search(rows,'plain');
  for(const name of ['groups','strict']){
    const solutions=[];
    for(const down of thresholds)for(const up of thresholds){
      const pairs=rows.map(({y,weight,B,plain})=>{
        const next=apply(B,plain,{up,down});
        return {y,g:weight*(Math.abs(B-y)-Math.abs(next-y)),cut:next<B&&B<=y,change:next!==B};
      });
      const sum=f=>pairs.reduce((s,r)=>s+(f(r)?r.g:0),0);
      if(name==='strict'&&pairs.some(p=>p.cut))continue;
      if(levels.slice(2,5).some(y=>sum(p=>p.y===y)<0))continue;
      if(levels.slice(0,2).some(y=>sum(p=>p.y===y)<600))continue;
      const under=sum(p=>p.y<2000),total=sum(()=>true);
      if(total<0||under<0)continue;
      solutions.push({under,total,count:pairs.filter(p=>p.change).length});
    }
    const optimum=solutions.sort((a,b)=>b.under-a.under||b.total-a.total||a.count-b.count)[0];
    assert(solutions.length>0);
    assert.equal(actual[name].feasible,solutions.length);
    for(const k of ['total','under','count'])assert.equal(actual[name].rule[k],optimum[k]);
  }
});

test('held fold outcomes never influence its own thresholds or predictions',()=>{
  const rows=copies(good),before=crossfit(rows);
  const f=fold(0),revised=rows.map((r,i)=>fold(i)===f?{...r,y:r.B}:r);
  const after=crossfit(revised);
  assert.deepEqual(before.parts[f],after.parts[f]);
  assert(before.parts.some((p,i)=>i!==f&&after.parts[i].rules.protected.strict.rule===null));
  for(let i=0;i<rows.length;i++)if(fold(i)===f)assert.deepEqual(before.values[i],after.values[i]);
  for(const patch of [{role:'fit'},{role:'test'},{sample:'below'},{weight:0}]){
    assert.throws(()=>search([{...rows[0],...patch},...rows.slice(1)],'plain'));
  }
  assert.throws(()=>search(rows.filter(r=>r.y!==1200),'plain'));
});

test('apparent safety cannot override a held-out failure',()=>{
  const rows=copies(good);
  const clear=evaluateCalibration(rows,16);
  assert.equal(clear.selection,'primary');
  assert.equal(clear.optimism.primary.general.gain,0);
  rows.push(row(1200,1200,-50,10));
  const check=evaluateCalibration(rows,16);
  assert(check.apparent.checks.primary.pass);
  assert.equal(check.held.effects.primary.unsafeCount,1);
  assert(check.optimism.primary.general.gain>0);
  assert.equal(check.selection,'B');
  assert.equal(check.optimism.primary.general.rawFurther,-1);
});

test('harm counts are paired, weighted once and allow no actions',()=>{
  const p=impact([{base:1210,next:1160,y:1200,weight:3},{base:1200,next:1050,y:1250,weight:2}]);
  assert.equal(p.weightedUnsafe,5);
  assert.equal(p.unsafeCount,2);
  assert.equal(p.severity.raw.cases,2);
  assert.equal(p.severity.shown.cases,5);
  assert.equal(p.severity.shown.total,450);
  assert.equal(p.perCut,1);
  assert.equal(impact([{base:1200,next:1200,y:1200,weight:1}]).perCut,null);
});

test('display error uses the raw target and identical middle-band players on both baselines',()=>{
  const rows=[row(999),row(1000),row(1399),row(1400),row(1799),row(1800)];
  const point=(B,shipped,a)=>({
    B,shipped,H:B,...each(['plain','protected','plainGroups','plainStrict','groups','primary'],()=>B+a)
  });
  const values=[point(999,999,0),point(1075,1030,-50),point(1390,1320,0),
    point(1390,1400,50),point(1770,1740,50),point(1800,1800,0)];
  const d=displayAudit(rows,values);
  const low=d.midLow.primary,high=d.midHigh.primary;
  assert.equal(low.all.n,2);assert.equal(low.all.weighted,4);
  assert.equal(low.all.next,25.5);
  assert.equal(low.actions[-50].gainB,50);
  assert.equal(low.actions[-50].gainShipped,0);
  assert.equal(low.actions[0].next,1);
  assert.equal(low.actions[0].gainShipped,98);
  assert.equal(low.actions[50].noWorseB,null);
  assert.equal(low.actions[50].gainShipped,null);
  assert.equal(high.actions[50].n,2);
  assert.equal(high.actions[50].weighted,6);
  assert.equal(high.all.noWorseB,false);
  assert.equal(high.all.noWorseShipped,false);
  const scored=evaluateCalibration(copies(good),0).held;
  for(const name of ['midLow','midHigh'])for(const [key,{all}] of Object.entries(scored.display[name])){
    assert.equal(all.next,scored.tables[key][name].next.shownMae);
    assert.equal(all.shipped,scored.tables.shipped[name].next.shownMae);
  }
});
