import assert from 'node:assert/strict';
import {Chess} from '../../../lib/chess.js';
import {setup,judge} from '../E323-brilliant-evasions/panel.mjs';
import {classifier} from '../E323-brilliant-evasions/runtime.mjs';

// The previously developed controls from scripts/bench/engine-game-quality.mjs.
// They exercise both outcomes of the decisive check, outside the E323 panel.
export const controls=[
  ['offer-rook','r4r1k/6pp/7N/q7/8/1Q6/1PPP4/2K5','brilliant'],
  ['offer','5r1k/6pp/7N/q7/8/1Q6/1PPP4/2K5','best']
].map(([id,board,expected])=>({id,initial:board+' w - - 0 1',
  moves:['b3g8'],orientation:'white',expected,played:'b3g8'}));

export function makePgn({initial,moves}) {
  const chess=new Chess(initial);
  const tokens=[];
  for(const uci of moves) {
    const number=chess.fen().split(' ')[5];
    if(chess.turn()==='w') tokens.push(number+'.');
    else if(!tokens.length) tokens.push(number+'...');
    const move=chess.move({from:uci.slice(0,2),to:uci.slice(2,4),promotion:uci[4]});
    assert.equal(move.lan,uci);
    tokens.push(move.san);
  }
  return '[SetUp "1"]\n[FEN "'+initial+'"]\n\n'+tokens.join(' ')+' *';
}

export function panel() {
  const rows=[];
  const base=classifier(),candidate=classifier(true);
  for(const orientation of ['white','black']) {
    const side=[];
    for(let id=0;id<64;id++) {
      const {fen,source,evasions,played,prior,checking}=setup(id,orientation);
      const options=evasions.map(move=>judge(move,source));
      const saves=options.filter(m=>m.net>=0);
      const move=evasions.find(m=>m.lan===played);
      const current=base.boardGate(move,prior),test=candidate.boardGate(move,prior);
      assert(!current.exhausted&&!test.exhausted);
      const item={id,orientation,initial:prior,fen,moves:[checking,played],played,
        unavoidable:!saves.length,mateRisk:!!saves.length&&saves.every(m=>m.mates.length),
        board:{base:current.gate,candidate:test.gate}};
      if(item.unavoidable) assert(current.gate&&!test.gate);
      else assert.equal(current.gate,test.gate);
      side.push(item);
    }
    assert.equal(side.filter(r=>r.unavoidable).length,15);
    assert.equal(side.filter(r=>!r.unavoidable).length,49);
    assert.equal(side.filter(r=>r.board.base).length,40);
    assert.equal(side.filter(r=>r.board.candidate).length,25);
    assert.equal(side.filter(r=>r.mateRisk).length,5);
    rows.push(...side);
  }
  for(let id=0;id<64;id++) {
    for(const key of ['unavoidable','mateRisk','board']) assert.deepEqual(rows[id][key],rows[64+id][key]);
  }
  return rows;
}
