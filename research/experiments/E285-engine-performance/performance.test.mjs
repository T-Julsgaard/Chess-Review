import test from 'node:test';
import assert from 'node:assert/strict';
import {choice,summarize,describe,display,card,route,intervention} from './performance.mjs';
import {cluster,decision} from './metrics.mjs';
import {cases,verifyLine} from './lines.mjs';
import {Chess} from '../../../lib/chess.js';

const outcome={slopePerPawn:.2};
const best={bestmove:'a2a3',score:{cp:0,wdl:[200,600,200]}};
const alt=(cp,wdl=best.score.wdl)=>({bestmove:'h2h3',score:{cp,wdl}});
const top=choice([best],outcome);
test('separate literal first choices, ties, losses and mate distances',()=>{
  const tie=choice([best,alt(0)],outcome);
  assert(top.first&&!tie.first&&tie.tied&&tie.near);
  assert(choice([best,alt(-1,[180,600,220])],outcome).near);
  assert(!choice([best,alt(-1,[179,600,221])],outcome).near);
  assert(!choice([best,alt(-100)],outcome).near);
  const x=choice([{bestmove:'a2a3',score:{mate:1}},{bestmove:'h2h3',score:{mate:2}}],outcome);
  assert(x.mateChange&&!x.tied&&!x.first);
  assert.throws(()=>choice([best,alt(1,[1,2,3])],outcome));
  assert.throws(()=>card([{eligible:false}],[],outcome));
});
test('thin support, severe outliers and exact threshold boundary',()=>{
  const a=Array(9).fill(top);
  assert(!summarize(a).high);
  assert(!summarize(Array(12).fill({...top,contested:false})).high);
  const b={...top,first:false,near:false,loss:.10};
  assert(summarize([...a,b]).high);
  assert(!summarize([...a,{...b,loss:.101}]).high);
  assert(!summarize([...a,b,b]).high);
  assert.match(describe(summarize([...a,b])),/9 of 10/);
  assert(!/Elo|rating|cheat/i.test(describe(summarize([...a,b]))));
  assert.match(describe(summarize([])),/No nonforced/);
});
test('use shipped rounding including clamp and null behavior',()=>{
  assert.deepEqual([null,NaN,-1,1524,1525,5090].map(display),[null,null,0,1500,1550,5000]);
});
test('fixed-node observations cannot masquerade as depth support',()=>{
  const peers=Array.from({length:25},()=>({rating:1700,quality:90,weight:1}));
  const model={featureNames:['topRate'],center:[0],scale:[1],coefficients:[1500,100]};
  const calibration={movesOnly:{sf18:{model},sf19:{model}},context:{model:{bandwidth:200,peers},
    sf19:{model:{bandwidth:200,peers}}}};
  const rows=Array.from({length:10},(_,i)=>({ply:2*i+1,eligible:true,legalChoices:20,top:false,loss:0,bestExpected:.5}));
  assert.equal(route(rows,'sf18',1700,calibration).method,'requiresDepth');
  assert.equal(route(rows,'sf18',null,calibration).value,1500);
  const x=intervention(rows,rows.map(()=>({loss:.11,wdl:0})),'sf19',1700,calibration);
  assert.equal(x.before.value,x.after.value);
  assert.equal(x.after.moves,1510);assert(x.wdlFlat);
  assert(rows.every(r=>!r.top));
});
test('paired bootstrap and engineering gates cannot silently drop lines',()=>{
  const rows=[0,1,2,3].map(i=>({id:i>>1,card:{high:i%2===1}}));
  assert.deepEqual(cluster(rows),{games:2,lower:.5,upper:.5});
  const self={decisions:720,first:720,allFirst:24},cross={high:18,exactHigh:12};
  assert.deepEqual(decision(self,cross,{sides:500,high:25}),[]);
  assert.equal(decision({...self,allFirst:23},{...cross,high:17},{sides:500,high:26}).length,4);
});
test('the prescribed opening alone cannot pass legal line checks',()=>{
  assert.equal(cases.length,24);
  assert.throws(()=>verifyLine(Chess,{moves:['e2e4'],rows:[[{bestmove:'e2e4'}]]},0,true));
});
