import test from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../../../lib/chess.js';
import {warning,scan,align} from './panel.mjs';
import {coverage,describe,paired,stops} from './warnings.mjs';

const draw={cp:0,wdl:[0,1000,0]},lost={cp:-800,wdl:[0,0,1000]};
const weights={outcome:{slopePerPawn:.5},choice:{temperature:2}};
const cp=u=>[u,0,null,0,1000,0];
function play(reply,alternative='e2e4'){
  const line=['f2f3','e7e5','g2g4',...reply];
  const packed=[[cp('f2f3')],null,[cp(alternative),['g2g4',null,-1]],...reply.map(()=>null)];
  return scan(Chess,line,'w',packed,weights);
}
test('immediate warning needs a same-position escape and distinguishes delaying mate',()=>{
  const a=warning(draw,{mate:-1}),b=warning({mate:-3},{mate:-1});
  assert(a.immediate&&a.forced&&a.drop&&!a.delayed);
  assert(b.immediate&&b.delayed&&!b.forced&&!b.drop);
  assert(!warning({mate:-1},{mate:-1}).immediate);
  assert(!warning({mate:1},{mate:3}).miss);
  assert(warning({mate:1},draw).miss);
});
test('decisive WDL change uses exact boundaries, independent of mate and curve',()=>{
  const a={cp:0,wdl:[350,0,650]},b={cp:0,wdl:[100,0,900]};
  const w=warning(a,b);
  assert(w.drop&&!w.immediate);assert.equal(w.curveBest,w.curvePlayed);
  assert(!warning(a,{cp:0,wdl:[101,0,899]}).drop);
  assert(!warning({cp:0,wdl:[349,0,651]},b).drop);
  assert(!warning(lost,lost).drop);
});
test('warning does not depend on the actual reply, and verifies both legal moves',()=>{
  const a=play(['d8h4']);
  assert.deepEqual(a,play(['d7d5']));assert.deepEqual(a,play([]));
  assert.equal(a.events.length,2);assert(a.events[1].immediate);
  assert.throws(()=>play([],'a1a8'));
  assert.throws(()=>play([],'g2g4'));
});
test('mate observations align by decision and ply, never only by game',()=>{
  const {roots,events}=play(['d8h4']);
  const e={decision:2,ply:2,reply:'mated',offered:'large',bestMateOne:false,playedMatedOne:true};
  assert.throws(()=>align(roots,events,[{...e,decision:1}]));
  assert.throws(()=>align(roots,events,[]));
  align(roots,events,[e]);assert(events[1].taken);assert(events[1].offered);
  assert.equal(coverage([{events,risk:{offered:1,realized:0},indexed:true}]).caught,1);
});
test('a different move cannot claim to have spotted the realized loss',()=>{
  const drop=warning(draw,lost),other=warning(draw,draw);
  const mk=events=>({indexed:true,risk:{realized:1,adverse:1,offered:0},events});
  const first=mk([{...drop,realized:true},other]),second=mk([drop,{...other,realized:true}]);
  const a=describe([first,second]);
  assert.equal(a.materialBoth,1);assert.equal(a.materialElsewhere,1);
  assert.equal(a.onlyDrop,2);assert.equal(a.materialDrop,1);
  assert.throws(()=>describe([{...first,indexed:false}]));
});
test('legal outcomes have no influence on either warning rule',()=>{
  const v=warning(draw,draw);
  for(const stop of Object.values(stops)){
    assert.equal(stop(v),stop({...v,realized:true,offered:true,taken:true,missed:true}));
  }
});
test('widest pair and exceptional membership follow corrected tactical facts alone',()=>{
  const games=[0,3,1].map(n=>({risk:{adverse:n,n:20,rate:n/20}}));
  const [p]=paired([{games}]);
  assert.deepEqual(p.pair,[games[0],games[1]]);assert(p.exceptional);
});
