// An isolated search over handmade edge-king arrangements. Generate no
// tablebase or saved data. Only two attacking moves are considered.
import {Chess,SQUARES} from '../../lib/chess.js';

function after(board,move,fn) {
  board._makeMove(move);
  try {return fn();}
  finally {board._undoMove();}
}
const square = x=>SQUARES[(x>>4)*8+x%8];
const uci = move=>square(move.from)+square(move.to);
const distance = (a,b)=>Math.max(Math.abs(a.charCodeAt(0)-b.charCodeAt(0)),Math.abs(+a[1]-b[1]));
const wins = b=>b._moves().filter(m=>after(b,m,()=>b.isCheckmate()));
function root(k,K,q) {
  const ranks = SQUARES.map(s=>s===k?'k':s===K?'K':s===q?'Q':'1').join('').match(/.{8}/g);
  const board = new Chess(ranks.join('/').replace(/1+/g,m=>m.length)+' w - - 0 1');
  return board.isAttacked(k,'w') || board.isCheck() ? null : board;
}

function compose(board) {
  const safe = [], exposed = [];
  for (const move of board._moves().filter(m=>m.piece==='q')) {
    after(board,move,()=>{
      const replies = board._moves();
      const draw = replies.find(r=>r.captured==='q');
      const choices = [];
      for (const reply of replies.filter(r=>!r.captured)) {
        const mates = after(board,reply,()=>wins(board).filter(x=>x.piece==='q').map(x=>square(x.to)));
        if (!mates.length) return;
        choices.push({reply:uci(reply),mates});
      }
      if (!choices.length) return;
      (draw?exposed:safe).push({move:uci(move),draw:draw?uci(draw):'',choices});
    });
  }
  for (const best of safe) for (const risk of exposed) {
    for (const a of best.choices) for (const b of risk.choices) {
      if (a.reply!==b.reply) continue;
      const target = a.mates.find(x=>b.mates.includes(x));
      if (target) return {
        fen:board.fen(), immediate:wins(board).map(uci), draw:risk.draw,
        safe:[best.move,a.reply,best.move.slice(2)+target],
        exposed:[risk.move,b.reply,risk.move.slice(2)+target],
      };
    }
  }
}

export function exercises() {
  const rows = [];
  for (const k of ['a1','b1','c1','d1']) {
    for (const K of SQUARES.filter(x=>distance(k,x)===2)) {
      for (const q of SQUARES) {
        if ([k,K].includes(q)) continue;
        const board = root(k,K,q);
        if (!board) continue;
        const row = compose(board);
        if (row) rows.push(row);
      }
    }
  }
  return rows;
}
