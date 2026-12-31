// Authored synthetic setup families only. The E323 controls are generated
// from its original rules, never from prior observations.
import assert from 'node:assert/strict';
import {Chess,validateFen} from '../../../lib/chess.js';
import {setup as control,orientations,transform} from '../E323-brilliant-evasions/panel.mjs';

export {orientations};
export const arms=['current','check','credit'];
export const nConfigurations=18;

export function canonical(uci,orientation) {
  return transform(uci.slice(0,2),orientation)+transform(uci.slice(2,4),orientation)+uci.slice(4);
}

function priorBoard(units,orientation) {
  const black=orientation.startsWith('black');
  const flip=p=>p===p.toLowerCase()?p.toUpperCase():p.toLowerCase();
  const board={};
  for(const [sq,p] of Object.entries(units)) {
    board[transform(sq,orientation)]=black?flip(p):p;
  }
  const ranks=[];
  for(let i=8;i>0;i--) {
    const rank=[...'abcdefgh'].map(f=>board[f+i]||'.').join('');
    ranks.push(rank.replace(/\.+/g,s=>s.length));
  }
  const prior=ranks.join('/')+' '+(black?'w':'b')+' - - 0 1';
  assert(validateFen(prior).ok);
  return prior;
}

export function setup(id,orientation) {
  assert(Number.isInteger(id)&&id>=0&&id<nConfigurations&&orientations.includes(orientation));
  if(id>=12&&id<16) {
    const p=control(id,orientation);
    assert(!p.evasions.some(m=>m.promotion));
    return {...p,family:'control'};
  }
  const blocked=id>=16,capture=id<4||blocked;
  const piece=capture?'rq'[id%2]:'nbrq'[id%4];
  const units=capture?
    {h5:'K',d7:'P',e6:piece.toUpperCase(),g3:'k',g8:'n',e7:'p',f7:'p',h7:'p',h6:'p',
      c8:id<2||blocked?'q':'b',e8:id<2||blocked?'b':'q',...(blocked?{d8:'b'}:{})}:
    {h8:'K',d7:'P',d6:piece.toUpperCase(),g6:'k',e6:'p',a1:'r',...(id>=8?{b4:'b'}:{})};
  const prior=priorBoard(units,orientation),chess=new Chess(prior);
  const to=s=>transform(s,orientation);
  assert(!chess.isCheck());
  assert(!chess.isAttacked(to(capture?'h5':'h8'),chess.turn()));
  const checking=chess.move(canonical(capture?'f7f5':'a1a8',orientation));
  assert(!checking.captured&&chess.isCheck());
  assert.equal(chess.turn(),orientation.startsWith('black')?'b':'w');
  const source=to(capture?'e6':'d6');
  const target=capture?to('g6'):source;
  const played=canonical(capture?'e6g6':'d7d8q',orientation);
  assert.equal(chess.get(source).type,piece);
  assert.equal(chess.get(source).color,chess.turn());
  assert.equal(chess.isAttacked(source,checking.color),!capture&&id>=8);
  const evasions=chess.moves({verbose:true});
  assert(evasions.some(m=>m.lan===played));
  const promotions=evasions.filter(m=>m.promotion);
  assert.deepEqual(promotions.map(m=>m.promotion).sort(),[...'bnqr']);
  for(const m of promotions) {
    assert.equal(m.from,to('d7'));
    assert.equal(m.to,to(capture?'e8':'d8'));
    assert.equal(m.captured,capture?units.e8:undefined);
  }
  return {id,orientation,family:capture?'capture':'quiet',piece,source,target,played,
    prior,checking:checking.lan,fen:chess.fen(),evasions};
}
