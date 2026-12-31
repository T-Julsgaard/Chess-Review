import assert from 'node:assert/strict';
import {isDeepStrictEqual} from 'node:util';
import {Chess} from '../../../lib/chess.js';
import {decode,verifyLegal} from '../E282-rating-models/compact.mjs';
import {quality,category} from '../E327-brilliant-offers/metrics.mjs';

// Selection has no access to the dictionary, verification, local oracle,
// players' ratings, game results or labels. Changes take precedence over
// controls even if both arms still pass the ordinary screen.
export function select(records) {
  const targets=[],seen=new Set();
  for(const record of records) {
    const {index,ply,check,key,comparison,offer,other}=record;
    assert(Number.isSafeInteger(index)&&index>=0&&Number.isSafeInteger(ply)&&ply>=1);
    const id=index+'/'+ply;
    assert(!seen.has(id),'Duplicate E332 game and ply');
    seen.add(id);
    assert(typeof check==='boolean'&&typeof record.top==='boolean'&&typeof record.exhausted==='boolean');
    for(const [piece,result] of [[offer,key],[other,comparison]]) {
      if(piece===null) assert.equal(result,null);
      else {
        assert(piece&&/^[nbrq]$/.test(piece.type)&&/^[a-h][1-8]$/.test(piece.square));
        assert(['ordinary','decisive','near','refund','otherWin','outside'].includes(result));
      }
    }
    const changed=!isDeepStrictEqual(offer,other)||key!==comparison;
    assert(!changed||check,'Change outside check');
    if(!check||(!changed&&key!=='ordinary')) continue;
    assert(ply>=2);
    const kind=!changed?'control':!offer?'added':!other?'removed':
      isDeepStrictEqual(offer,other)?'category':'replacement';
    targets.push({record,kind});
  }
  return targets;
}

export const band=y=>['below','lower','midLow','midHigh','upper','high']
  [[800,1000,1400,1800,2000].filter(cut=>y>=cut).length];

// Reconstruct the actual move and preceding board. Do not copy any game
// result, rating, identity, clock or opponent evaluation into the review.
export function bindTarget(selected,g,packed,first) {
  const r=selected.record;
  assert(g.role==='test'&&first.role==='test'&&first.focal===g.focal);
  assert(first.sample===g.sample&&first.weight===g.weight);
  assert(g.sample==='general'?g.weight>=1:g.sample==='below'&&g.weight===0);
  const focal=game=>game.players.find(p=>p.id===game.focal);
  const y=focal(first).rating;
  assert(y>0&&y<2500);
  assert(r.ply<=g.moves.length&&packed.length===g.moves.length);
  const moves=g.moves.slice(0,r.ply),chess=new Chess(),initial=chess.fen();
  let prior;
  for(const move of moves.slice(0,-1)) {
    prior=chess.fen();
    const actual=chess.move({from:move.slice(0,2),to:move.slice(2,4),promotion:move[4]});
    assert.equal(actual.lan,move);
  }
  assert.equal(chess.turn(),focal(g).color);
  assert(chess.isCheck()&&chess.moves().length>1);
  const before=chess.fen(),played=moves.at(-1),pair=packed[r.ply-1].map(decode);
  verifyLegal(chess,pair,played);
  const actual=pair.at(-1).score,{bestmove,score}=pair[0],top=bestmove===played;
  assert.equal(r.top,top);
  const q=quality(score,actual,2);
  assert.equal(category(q,top,score,actual,r.offer),r.key);
  assert.equal(category(q,top,score,actual,r.other),r.comparison);
  return {...selected,initial,moves,prior,before,after:chess.fen(),played,
    band:band(y),supplement:g.weight===0,
    compact:{bestmove,score,playedScore:actual,lines:[],calibration:{build:'sf19lite'}}};
}
