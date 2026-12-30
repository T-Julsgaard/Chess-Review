import test from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../../../lib/chess.js';
import {loss,fixture,matrix} from './cases.mjs';
import {display,displayed} from './checks.mjs';

test('loss has sufficient choices, short checkmate does not',()=>{
  for(const short of [false,true]){
    const a=loss(short),board=new Chess();
    let decisions=0;
    for(const m of a){
      if(board.turn()==='w'&&board.moves().length>1)decisions++;
      board.move(m);
    }
    assert.equal(decisions>=10,!short);
    assert.equal(board.isCheckmate(),short);
  }
});
test('bot conversion discards ratings and preserves player orientation',()=>{
  for(const side of ['w','b']){
    const sheet=fixture(loss(),side,'sheet',true),rated=fixture(loss(),side,700,true);
    assert(!sheet.includes('Elo'));
    assert(rated.includes((side==='w'?'White':'Black')+'Elo "700"'));
  }
});
test('14 fresh jobs per build, including alternate source and depth',()=>{
  const sources={};
  for(const build of ['nodes19','nodes18'])for(const side of ['b','w'])sources[build+side]=loss();
  for(const k of ['sf19lite','nnue']){
    const cases=matrix(k,sources);
    assert.equal(new Set(cases.map(c=>c.name)).size,14);
    assert.equal(cases.filter(c=>c.depth===16).length,1);
    assert.notEqual(cases[0].source,cases.find(c=>c.name==='cross').source);
  }
});
test('distinguish unavailable, invalid and rounded',()=>{
  assert.equal(display(null),displayed({text:'—'}));
  assert(Number.isNaN(displayed({text:'···'})));
  assert.equal(display(1524),displayed({text:'≈ 1500 elo'}));
  assert.equal(display(1525),displayed({text:'≈ 1550'}));
});
