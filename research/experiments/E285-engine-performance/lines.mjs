import assert from 'node:assert/strict';
import {verifyLegal} from '../E282-rating-models/compact.mjs';

export const study='research/experiments/E285-engine-performance';
export const names=['nodes19','nodes18'];
export const cases=[
  ...'e2e4 d2d4 c2c4 g1f3 b1c3 g2g3 b2b3 f2f4 e2e3 d2d3 a2a3 h2h3'.split(' ').map(move=>({ply:0,color:'b',move})),
  ...'e7e5 c7c5 e7e6 c7c6 d7d5 g8f6 d7d6 g7g6 b8c6 b7b6 a7a6 h7h6'.split(' ').map(move=>({ply:1,color:'w',move}))
];
export function verifyLine(Chess,{moves,rows},index,source){
  const board=new Chess(),rule=cases[index];
  assert.equal(moves.length,rows.length);
  assert(moves.length<=60);
  assert.equal(moves[rule.ply],rule.move);
  for(const [j,pair] of rows.entries()){
    assert(!board.isGameOver());
    if(source&&j!==rule.ply)assert.equal(pair[0].bestmove,moves[j]);
    verifyLegal(board,pair,moves[j]);
  }
  assert(moves.length===60||board.isGameOver());
}
