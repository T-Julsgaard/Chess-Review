// Composed setup positions only. No engine output, rating or game data.
import assert from 'node:assert/strict';
import {Chess,validateFen} from '../../../lib/chess.js';

export const orientations=['white','whiteMirror','black','blackMirror'];
export function transform(square,orientation) {
  assert(orientations.includes(orientation));
  const file='abcdefgh'.indexOf(square[0]),rank=Number(square[1]);
  return 'abcdefgh'[orientation.endsWith('Mirror')?7-file:file]+
    (orientation.startsWith('black')?9-rank:rank);
}

export function setup(id,orientation) {
  assert(Number.isInteger(id) && id>=0 && id<64);
  const piece=id&1?'q':'r',slider=id&2?'q':'r';
  const units={c2:'K',b2:'P',a1:piece.toUpperCase(),c4:'k',b5:'n',d4:slider};
  if(id&4) units.e3='b';
  if(id&8) units.b4='p';
  if(id&16) units.a8='r';
  if(id&32) Object.assign(units,{b8:'r',e2:'n'});
  const black=orientation.startsWith('black');
  const to=s=>transform(s,orientation);
  const colorSwap=p=>p.toUpperCase()===p?p.toLowerCase():p.toUpperCase();
  const placement=Object.fromEntries(Object.entries(units).map(([s,p])=>[to(s),black?colorSwap(p):p]));
  const ranks=[];
  for(let i=8;i>0;i--) {
    const rank=[...'abcdefgh'].map(f=>placement[f+i]||'.').join('');
    ranks.push(rank.replace(/\.+/g,s=>s.length));
  }
  const prior=ranks.join('/')+' '+(black?'w':'b')+' - - 0 1';
  assert(validateFen(prior).ok);
  const chess=new Chess(prior);
  assert(!chess.isCheck());
  assert(!chess.isAttacked(to('c2'),chess.turn()));
  const checking=chess.move({from:to('b5'),to:to('a3')});
  assert.equal(checking.captured,undefined);
  assert(chess.isCheck());
  assert.equal(chess.turn(),black?'b':'w');
  const source=to('a1'),target=to('a3'),played=source+target;
  assert.equal(chess.get(source).type,piece);
  assert.equal(chess.get(source).color,chess.turn());
  assert(!chess.isAttacked(source,checking.color));
  const evasions=chess.moves({verbose:true});
  for(const s of [played,to('b2')+target]) {
    assert.equal(evasions.find(m=>m.lan===s)?.captured,'n');
  }
  return {id,orientation,piece,slider,source,target,played,prior,checking:checking.lan,
    fen:chess.fen(),evasions};
}

// Original mover maximizes total material credit. Its opponent minimizes it.
// Absolute payoff, explicit turn, no geometric shortcut, no production exchange
// helper or cap. Each continuation removes a piece, so this tree is finite.
const points={p:1,b:3,n:3,r:5,q:9};
const credit=m=>(m.captured?points[m.captured]:0)+(m.promotion?points[m.promotion]-1:0);
export function exchange(chess,square,owner,payoff=0) {
  const legal=chess.moves({verbose:true});
  const options=legal.filter(m=>m.to===square&&m.captured);
  const maximize=chess.turn()===owner;
  let chosen=null,leaves=0;
  if(!legal.length||legal.length>options.length) {
    chosen={net:payoff,line:[]};
    leaves++;
  }
  for(const move of options) {
    const branch=exchange(new Chess(move.after),square,owner,payoff+(maximize?1:-1)*credit(move));
    leaves+=branch.leaves;
    if(!chosen||(maximize?branch.net>chosen.net:branch.net<chosen.net)) {
      chosen={net:branch.net,line:[move.lan,...branch.line]};
    }
  }
  assert(Number.isInteger(chosen.net)&&leaves>0);
  return {...chosen,leaves};
}

export function immediateMates(chess) {
  return chess.moves({verbose:true}).filter(m=>new Chess(m.after).isCheckmate()).map(m=>m.lan);
}

export function judge(move,source) {
  const board=new Chess(move.after),square=move.from===source?move.to:source;
  assert.equal(board.get(square).color,move.color);
  const material=exchange(board,square,move.color,credit(move));
  return {move:move.lan,credit:credit(move),...material,mates:immediateMates(board)};
}
