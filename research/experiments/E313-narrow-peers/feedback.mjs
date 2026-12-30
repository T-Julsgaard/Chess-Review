import assert from 'node:assert/strict';
import {expectedPoints,SF19_OUTCOME} from '../../../lib/public-scoring.js';
import {decode} from '../E282-rating-models/compact.mjs';
import {uci} from '../E294-decisive-mistakes/legal.mjs';
import {audit} from '../E294-decisive-mistakes/audit.mjs';

export function classify(pair,good){
  if(pair.length!==2)return null;
  const [a,b]=pair.map(x=>decode(x).score);
  const finite=[a,b].every(x=>Number.isFinite(x.cp));
  const exact=finite&&[a,b].every(x=>x.wdl?.[2]===1000&&x.wdl[0]===0&&x.wdl[1]===0);
  const excellent=finite&&100*expectedPoints(a,SF19_OUTCOME)-100*expectedPoints(b,SF19_OUTCOME)<good;
  return {finite,exact,excellent,trigger:exact&&a.cp<=-500&&a.cp-b.cp>=150};
}
export function inspect(counts,Chess,g,packed,good){
  const events={};
  for(const c of ['w','b'])events[c]=audit(Chess,g.moves,c).events;
  const index={w:0,b:0},board=new Chess();
  const inc=k=>{counts[k]=(counts[k]??0)+1};
  let affected=false;
  for(const [ply,u] of g.moves.entries()){
    const moves=board._moves(),c=board.turn(),move=moves.find(m=>uci(m)===u);
    assert(move);
    board._makeMove(move);
    if(moves.length<2)continue;
    const event=events[c][index[c]++];
    inc('decisions');
    const flags=classify(packed[ply],good);
    if(!flags)continue;
    inc('nonTop');
    if(flags.finite)inc('finite');
    if(flags.exact)inc('zero');
    if(flags.exact&&flags.excellent)inc('broad');
    if(flags.trigger)inc('trigger');
    if(!flags.trigger||!flags.excellent)continue;
    affected=true;
    inc('potential');
    if(event.adverse)inc('adverse');
    if(!move.captured&&['q','r'].includes(move.piece)){
      inc('quietHeavy');
      if(board._moves().some(reply=>reply.to===move.to&&reply.captured===move.piece))inc('exposedHeavy');
    }
  }
  for(const c of ['w','b'])assert.equal(index[c],events[c].length);
  inc('games');
  if(affected)inc('affectedGames');
}
