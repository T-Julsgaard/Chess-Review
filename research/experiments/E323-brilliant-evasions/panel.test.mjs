// Standalone controls, disjoint from the registered panel.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../../../lib/chess.js';
import {exchange,immediateMates,judge,transform,orientations} from './panel.mjs';
import {classifier} from './runtime.mjs';

test('file and color maps are distinct involutions',()=>{
  assert.deepEqual(orientations.map(o=>transform('d2',o)),['d2','e2','d7','e7']);
  for(const o of orientations) for(const f of 'abcdefgh') for(let r=1;r<=8;r++) {
    assert.equal(transform(transform(f+r,o),o),f+r);
  }
});

test('same-square net includes local recapture and an optional stop',()=>{
  const free=new Chess('r3k3/8/8/8/8/8/8/R3K3 b - - 0 1');
  assert.deepEqual(exchange(free,'a1','w'),{net:-5,line:['a8a1'],leaves:2});
  const guarded=new Chess('r3k3/8/8/8/8/8/8/RR2K3 b - - 0 1');
  assert.equal(exchange(guarded,'a1','w').net,0);
  const queen=new Chess('r3k3/8/8/8/8/8/8/QR2K3 b - - 0 1');
  assert.equal(exchange(queen,'a1','w',3).net,-1);
});

test('promotion gains are included for all capture options',()=>{
  const pawn=new Chess('4k3/8/8/8/8/8/p7/1R2K3 b - - 0 1');
  const proof=exchange(pawn,'b1','w');
  assert.equal(proof.net,-13);
  assert.deepEqual(proof.line,['a2b1q']);
  assert.equal(proof.leaves,5);
});

test('the oracle follows the moving piece and credits its own capture',()=>{
  const chess=new Chess('r3k3/8/8/8/8/8/n7/R3K3 w - - 0 1');
  const take=chess.move({from:'a1',to:'a2'});
  const proof=judge(take,'a1');
  assert.equal(proof.credit,3);
  assert.equal(proof.net,-2);
  assert.deepEqual(proof.line,['a8a2']);
  for(const candidate of [false,true]) {
    const model=classifier(candidate);
    assert.equal(model.boardGate(take,undefined).gate,true);
  }
});

test('checkmate is identified from the legal successor board',()=>{
  const chess=new Chess('1r6/8/8/8/8/8/2k5/K7 b - - 0 1');
  assert.deepEqual(immediateMates(chess),['b8a8']);
});

test('a genuine local save in check survives both gates',()=>{
  const fen='4r2k/8/8/8/8/8/8/R3K3 w - - 0 1';
  const chess=new Chess(fen);
  assert(chess.isCheck());
  const alternatives=chess.moves({verbose:true});
  assert(alternatives.some(m=>judge(m,'a1').net>=0));
  const baseline=classifier().local(fen,'a1'),candidate=classifier(true).local(fen,'a1');
  assert(baseline.save&&candidate.save);
  assert.equal(baseline.nodes,0);
  assert(candidate.nodes>0&&!candidate.exhausted);
});
