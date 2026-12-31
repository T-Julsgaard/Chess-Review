import test from 'node:test';
import assert from 'node:assert/strict';
import {report,intervention} from './metrics.mjs';
test('improve only the first worst root and preserve the original',()=>{
  const moves=Array.from({length:10},(_,i)=>({ply:2*i+1,quality:30,top:false,loss:.1,
    played:.7,bestExpected:.8,cpLoss:140}));
  const losses=moves.map(()=>.01),pairs=Array.from({length:20},()=>[{},{}]);
  assert.equal(intervention(moves,pairs,losses),null);
  losses[2]=losses[6]=.10;
  const trial=intervention(moves,pairs,losses);
  assert.equal(trial.i,2);
  assert.equal(trial.moves[2].played,.8);assert.equal(trial.moves[2].quality,100);
  assert(trial.moves[2].top&&!trial.moves[2].loss&&!trial.moves[2].cpLoss);
  assert.equal(trial.pairs[4].length,1);assert.equal(pairs[4].length,2);
  assert.equal(moves[2].loss,.1);assert.equal(trial.moves[6],moves[6]);
});
const row=(y=1500,extra=false)=>{
  const before={shipped:1000,base:1000,direct:1000,current:1000,rms:1000,fiveSoft:1000,fresh:1000,
    quality:80,percentile:.25};
  const after={...before,shipped:1001,direct:900,quality:82,percentile:.32,rms:1050};
  return {y,extra,n:15,loss:.32,before,after};
};
test('primary uses only supported natural players below 2000, strength keeps unsupported',()=>{
  const absent=row();
  absent.before.rms=absent.after.rms=null;
  const g=report([...Array.from({length:500},()=>row()),absent,row(700,true),row(2000)]);
  assert(g.pass);
  const a=g.groups.under2000;
  assert.equal(a.supported,500);assert.equal(a.response.lower,1);
  assert.equal(a.byMethod.direct.shown.down100,501);assert.equal(a.byMethod.shipped.shown.gridOnly,501);
  assert.equal(a.byMethod.shipped.raw.up,501);
  assert.equal(g.groups.general.supported,501);assert.equal(g.groups.expanded.players,1);
  assert.equal(g.groups.below.players,0);assert.equal(g.groups.long.response.lower,null);
  assert.equal(g.groups.short.players,501);assert.equal(g.groups.major.eligible,501);
});
test('ties expose flat quality, flat ranks and rounding, a hidden reversal fails',()=>{
  const list=[row(),row(),row(),row()];
  Object.assign(list[0].after,{...list[0].before});
  Object.assign(list[1].after,{rms:1000,percentile:.25});
  list[2].after.rms=1010;
  list[3].after.rms=990;
  const g=report(list);
  assert.deepEqual(g.groups.under2000.reason,{quality:1,percentile:1,numeric:0,rounding:2,changed:0});
  assert(!g.checks.raw&&g.checks.shown&&!g.pass);
});
test('one-sided support changes, nonfinite ratings and ineligible supplements fail',()=>{
  const a=row();
  a.after.rms=null;assert.throws(()=>report([a]));
  assert.throws(()=>report([row(800,true)]));
  const b=row();b.before.current=NaN;assert.throws(()=>report([b]));
  assert.equal(report([{y:800,n:17}]).pass,false);
});
