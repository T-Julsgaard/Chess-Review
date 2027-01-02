import test from 'node:test';
import assert from 'node:assert/strict';
import {match} from '../E439-peer-transition/transition.mjs';
import {contrast,paired,decision} from './volume.mjs';

const rows=[{id:0,side:0,keep:false,x:.01},{id:1,side:1,keep:true,x:.02}];
test('fixed selector improves by one useful flag at identical volume',()=>{
  assert.deepEqual(contrast(rows,[1,1]),{n:1,fixed:1,control:0,swaps:1,delta:1});
});
test('ties receive fractional shares regardless of order',()=>{
  const tie=rows.map(r=>({...r,x:.01}));
  const r=contrast(tie,[2,1]);
  assert.equal(r.control,1/3);assert.equal(r.swaps,2/3);
  assert.deepEqual(contrast(tie.reverse(),[2,1]),r);
});
test('empty samples have no rate and unchanged flags give no advantage',()=>{
  assert.equal(contrast(rows,[1,0]).delta,null);
  assert.equal(paired([],4,444).ci,null);
  const a=paired(rows.map(r=>({...r,keep:true})),2,444);
  assert.equal(a.delta,0);assert.equal(a.ci,null);
});
test('bootstrap multiplicities match explicit expansion with paired flags',()=>{
  const a=[...rows,{id:0,side:1,keep:true,x:.02},{id:2,side:0,keep:true,x:.03}];
  for(let i=0;i<64;i++){
    const w=[i%4,(i>>2)%4,i>>4];
    const expanded=a.flatMap(r=>Array(w[r.id]).fill(r));
    const n=expanded.filter(r=>r.keep).length;
    const c=match(expanded.map(r=>r.x),n);
    const r=contrast(a,w);
    assert.equal(r.n,n);
    assert(Math.abs(r.control-c.reduce((v,s,j)=>v+s*expanded[j].side,0))<1e-10);
    assert(Math.abs(r.swaps-c.reduce((v,s,j)=>v+s*Number(!expanded[j].keep),0))<1e-10);
  }
});
test('players are resampled with their entire histories, including unflagged players',()=>{
  const a=paired(rows.map(r=>({...r,id:0})),2,444);
  assert.equal(a.players,1);
  assert(a.valid<5000&&a.valid>0);
  assert.deepEqual(paired(rows.map(r=>({...r,id:0})),2,444),a);
});
test('consistent beginner estimates cannot mask intermediate loss or uncertain ordering',()=>{
  const sample=()=>({lower:{all:{players:60,keptPlayers:23,ci:[.01,.03],delta:.02}},
    midLow:{all:{delta:0}},midHigh:{all:{delta:0}}});
  const cal=sample(),general=sample();
  assert(decision({cal,general}).advance);
  cal.midLow.all.delta=-.01;assert(!decision({cal,general}).advance);
  cal.midLow.all.delta=0;general.lower.all.ci=null;
  assert(!decision({cal,general}).advance);
});
