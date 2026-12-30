import assert from 'node:assert/strict';
import test from 'node:test';
import {bounded,component,evaluate} from './loss.mjs';
test('centipawn floor, cap, mates, perspective and clipping',()=>{
  const cost=(a,b)=>component({cp:a},{cp:b});
  assert.equal(cost(0,-20),0);assert.equal(cost(-30,-190),.5);
  assert.equal(cost(600,300),1);assert.equal(cost(-500,-900),1);
  assert.equal(cost(1500,800),0);assert.equal(cost(-1000,-1400),0);
  assert.equal(cost(0,300),0);
  assert.equal(component({mate:1},{mate:12}),0);
  assert.equal(component({mate:-6},{mate:-1}),0);
  assert.equal(component({mate:1},{mate:-1}),1);
  assert.throws(()=>bounded({mate:0}));assert.throws(()=>bounded({}));
});
test('synthetic top actions stay perfect, flat WDL losses still register',()=>{
  const top=['e2e4',800,null,1000,0,0],alt=['d2d4',400,null,1000,0,0];
  const roots=[{ply:0,legal:20},{ply:1,legal:20}];
  const curve={slopePerPawn:2};
  const a=evaluate([[top],[top]],roots,curve);
  assert(a.candidate===0&&a.quality===0&&a.counts.exact===2);
  const b=evaluate([[top],[top,alt]],roots,curve);
  assert(b.candidate<-.24&&b.candidate>-.26);
  assert.equal(b.counts.flatLopsided,1);
  assert.equal(b.counts.exact,1);
});
