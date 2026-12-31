// Deliberately small diagrams. No retrograde database or imported positions.
// Use chess.js internal moves to avoid formatting SAN on all rejected positions.
import {Chess,SQUARES} from '../../lib/chess.js';

const distance = (a,b)=>Math.max(Math.abs(a.charCodeAt(0)-b.charCodeAt(0)),Math.abs(a[1]-b[1]));
const edge = ['a8','b8','c8','d8'];
const zone = [...edge,'b7','c7','d7'];

function position(pieces) {
  const ranks = SQUARES.map(s=>pieces[s]||'1').join('').match(/.{8}/g);
  return new Chess(ranks.join('/').replace(/1+/g,m=>m.length)+' b - - 0 1');
}
function after(b,m,test) {
  b._makeMove(m);
  try {return test();}
  finally {b._undoMove();}
}
function mateNow(b) {
  return b._moves().some(m=>after(b,m,()=>b.isCheckmate()));
}
function mateInTwo(b) {
  return b._moves().some(m=>after(b,m,()=>{
    const replies = b._moves();
    return replies.length>0 && replies.every(r=>!r.captured && after(b,r,()=>mateNow(b)));
  }));
}

function* withMinor(piece,group) {
  const adjacent=group!=='unique';
  const double=group==='equivalent';
  for (const k of adjacent?zone:edge) {
    if (group==='partial' && k!=='b8') continue;
    for (const r of SQUARES) {
      if (group==='partial' && r!=='a7') continue;
      if (adjacent ? distance(k,r)!==1 : r===k || (r[0]!==k[0] && r[1]!==k[1])) continue;
      for (const K of SQUARES) {
        if (group==='partial' && K!=='c6') continue;
        if (adjacent ? distance(k,K)<2 || distance(k,K)>3 || distance(r,K)<2 : distance(k,K)!==2 || K===r) continue;
        for (const n of SQUARES) {
          if ([k,r,K].includes(n)) continue;
          const dx=Math.abs(n.charCodeAt(0)-r.charCodeAt(0)),dy=Math.abs(n[1]-r[1]);
          if (group!=='partial' && (piece==='n'?dx*dy!==2:dx!==dy)) continue;
          const board = position({[k]:'k',[K]:'K',[r]:'R',[n]:piece});
          if (board.isAttacked(K,'b') || (!adjacent && !board.isCheck())) continue;
          const moves = board._moves();
          if (moves.filter(m=>m.captured==='r').length!==(double?2:1)) continue;
          const others = moves.filter(m=>!m.captured);
          if (!others.length) continue;
          const immediate = others.filter(m=>after(board,m,()=>mateNow(board))).length;
          if (!immediate || (group==='unique' && immediate!==others.length) ||
              (group==='partial' && immediate===others.length)) continue;
          yield {fen:board.fen(),piece,group};
        }
      }
    }
  }
}

function* withoutMinor() {
  for (const k of zone) for (const K of SQUARES.filter(x=>distance(k,x)===2)) {
    for (const r of SQUARES) {
      if ([k,K].includes(r)) continue;
      const board=position({[k]:'k',[K]:'K',[r]:'R'});
      const moves=board._moves();
      if (moves.length<2 || moves.some(m=>m.captured)) continue;
      const later=moves.filter(m=>!after(board,m,()=>mateNow(board)));
      if (later.length>0 && later.length<moves.length && later.every(m=>after(board,m,()=>mateInTwo(board)))) {
        yield {fen:board.fen(),piece:null,group:'lost'};
      }
    }
  }
}

export function exercises() {
  const rows=[];
  for (const piece of ['n','b']) {
    rows.push(...withMinor(piece,'equivalent'),...withMinor(piece,'unique'));
    // Keep at most twelve mixed controls per minor in deterministic square order.
    let remaining=12;
    for (const row of withMinor(piece,'partial')) {
      rows.push(row);
      if (--remaining===0) break;
    }
  }
  rows.push(...withoutMinor());
  return rows;
}
