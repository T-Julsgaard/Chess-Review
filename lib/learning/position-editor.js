import {Chess, DEFAULT_POSITION, validateFen} from '../chess.js';

export const EMPTY = '8/8/8/8/8/8/8/8 w - - 0 1';
export const squares = Array.from({length:64}, (_,i) => 'abcdefgh'[i%8] + (8-Math.floor(i/8)));
export const colorOf = code => code === code.toUpperCase() ? 'w' : 'b';

// Keep incomplete diagrams out of chess.js and Stockfish. A draft can have
// missing kings, pawns on promotion squares or pieces of either side in check.
export class PositionEditor {
  constructor(fen = DEFAULT_POSITION) {
    const [placement,turn,rights,ep,half,full] = fen.trim().split(/\s+/);
    const cells = placement.replaceAll('/','').replace(/[1-8]/g,n=>' '.repeat(+n));
    this.pieces = new Map();
    for (const [i,sq] of squares.entries()) if (cells[i] !== ' ') this.pieces.set(sq,cells[i]);
    this.turn = turn;
    this.rights = rights.replace('-','');
    this.ep = ep;
    this.half = half;
    this.full = full;
  }
  get(sq) {
    const code = this.pieces.get(sq);
    return code && {type:code.toLowerCase(),color:colorOf(code)};
  }
  fen() {
    const rows = squares.map(s=>this.pieces.get(s)||' ').join('').match(/.{8}/g);
    const placement = rows.map(r=>r.replace(/ +/g,m=>m.length)).join('/');
    return [placement,this.turn,this.rights||'-',this.ep,this.half,this.full].join(' ');
  }
  canCastle(right) {
    const white = colorOf(right)==='w', rank = white?'1':'8';
    return this.pieces.get('e'+rank)===(white?'K':'k') &&
      this.pieces.get((right.toLowerCase()==='k'?'h':'a')+rank)===(white?'R':'r');
  }
  put(sq,code,from) {
    if (from) this.pieces.delete(from);
    if (sq && code) {
      // Placing a king relocates the existing king of that colour.
      if (code.toLowerCase()==='k') for (const [key,value] of this.pieces) {
        if (value===code) {
          from = key;
          this.pieces.delete(key);
        }
      }
      this.pieces.set(sq,code);
    } else if (sq) this.pieces.delete(sq);
    this.rights = [...this.rights].filter(r=>this.canCastle(r)).join('');
    this.ep = '-';
    this.half = '0';
    return from;
  }
  possibleEp() {
    const white = this.turn==='w';
    return [...'abcdefgh'].filter(file=>this.pieces.get(file+(white?5:4))===(white?'p':'P') &&
      !this.pieces.has(file+(white?6:3)) && !this.pieces.has(file+(white?7:2))).map(file=>file+(white?6:3));
  }
}

export function checkedPosition(value) {
  const fen = value.trim().replace(/\s+/g,' ');
  const [placement,,rights,ep,half,full] = fen.split(' ');
  const check = validateFen(fen);
  if (!check.ok) throw Error(check.error.replace(/^Invalid FEN: /,''));
  if (!/^[prnbqkPRNBQK1-8/]+$/.test(placement) || !/^(?:-|K?Q?k?q?)$/.test(rights) ||
      ![half,full].every(n=>/^\d{1,6}$/.test(n))) throw Error('Check the FEN fields and castling rights.');
  const draft = new PositionEditor(fen);
  if ([...draft.rights].some(r=>!draft.canCastle(r))) throw Error('Check the kings and rooks for castling.');
  if (ep!=='-' && (!draft.possibleEp().includes(ep) || Number(half)!==0)) throw Error('Check the en passant square and halfmove clock.');
  const chess = new Chess(fen);
  for (const color of ['w','b']) {
    const army = [...draft.pieces].filter(([,code])=>colorOf(code)===color);
    const count = type=>army.filter(([,code])=>code.toLowerCase()===type).length;
    const promotions = ['q','r','n','b'].reduce((n,t)=>n+Math.max(0,count(t)-(t==='q'?1:2)),0);
    if (army.length>16 || count('p')+promotions>8) throw Error('Too many pieces or pawns for one side.');
    const king = army.find(([,code])=>code.toLowerCase()==='k')[0];
    if (color!==draft.turn && chess.isAttacked(king,draft.turn)) throw Error('The king in check must be on the side to move.');
  }
  return draft;
}
