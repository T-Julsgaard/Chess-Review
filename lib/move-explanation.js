import {Chess} from './chess.js';

const PIECES = {p:'pawn', n:'knight', b:'bishop', r:'rook', q:'queen', k:'king'};
const VALUES = {p:1, n:3, b:3, r:5, q:9, k:0};
const WEAK = new Set(['inacc', 'mistake', 'miss', 'blunder']);
const NAME = {w:'White', b:'Black'};
const RAYS = {b:[[1,1],[1,-1],[-1,1],[-1,-1]], r:[[1,0],[-1,0],[0,1],[0,-1]]};
RAYS.q = [...RAYS.b, ...RAYS.r];
const KNIGHT = [[1,2],[2,1],[2,-1],[1,-2],[-1,-2],[-2,-1],[-2,1],[-1,2]];
const CENTER = ['d4', 'e4', 'd5', 'e5'];
// The panel shows two lines of about 50 characters. A longer explanation
// drops the reason behind the better move first.
const LENGTH = 104;
const other = color => color === 'w' ? 'b' : 'w';
const capital = text => text[0].toUpperCase() + text.slice(1);
function moveLabel(move, {promotion = move.promotion} = {}) {
  if (lang) return lang.label({piece:move.piece, capture:Boolean(move.captured), to:move.to, promotion:promotion || null,
    castle:move.isKingsideCastle() ? 'kingside' : move.isQueensideCastle() ? 'queenside' : null});
  if (move.isKingsideCastle()) return 'Castle kingside';
  if (move.isQueensideCastle()) return 'Castle queenside';
  return capital(PIECES[move.piece]) + (move.captured ? ' takes ' : ' ') + move.to
    + (promotion ? ' (' + PIECES[promotion] + ')' : '');
}
// For comparing pieces on a line, the king outranks everything.
const worth = type => type === 'k' ? 100 : VALUES[type];

export function explanationPv(result) {
  const top = result?.lines?.find(line => (line.multipv ?? 1) === 1);
  // A rejected provisional line must not re-enter via the result's duplicate PV.
  if (top) return !top.bound || top.bound === 'exact' ? top.pv || null : null;
  if (result?.bound && result.bound !== 'exact') return null;
  return result?.pv || result?.bestmove || null;
}

// Only describe legal moves from this exact position. An incomplete/invalid PV
// contributes its legal prefix; it never turns into an invented tactical story.
function continuation(fen, pv) {
  const board = new Chess(fen), moves = [], uci = [], san = [];
  for (const token of String(pv || '').trim().split(/\s+/).slice(0, 8)) {
    if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(token)) break;
    try {
      const number = board.moveNumber(), color = board.turn();
      const move = board.move({from:token.slice(0,2), to:token.slice(2,4), promotion:token[4]});
      moves.push(move); uci.push(token);
      san.push((color === 'w' ? number + '. ' : moves.length === 1 ? number + '… ' : '') + move.san);
    } catch {break;}
  }
  return {board, moves, uci:uci.join(' '), san:san.join(' ')};
}
function scoreLabel(score) {
  // UCI mate 0 carries no winning-side sign. The board determines checkmate;
  // this numeric label must not guess that Black won an unsigned score.
  if (Number.isFinite(score?.mate)) return score.mate === 0 ? null
    : T('mate for ' + (score.mate > 0 ? 'White' : 'Black'), 'mateFor', {color:score.mate > 0 ? 'w' : 'b'});
  if (!Number.isFinite(score?.cp)) return null;
  return (score.cp > 0 ? '+' : '') + (score.cp / 100).toFixed(1);
}
const mateFor = score => Number.isFinite(score?.mate) && score.mate !== 0 ? (score.mate > 0 ? 'w' : 'b') : null;

// --- Voice ------------------------------------------------------------------
// The identified user's moves read "You …" and the other player's "They …",
// with "your"/"their" pieces, so the two are told apart at a glance. Without
// an identified user the colors are named. Set for one explanation at a time.
let viewer = null, seed = 0, voice = null;
const person = color => !viewer ? null : color === viewer ? 'you' : 'they';
const whose = color => !viewer ? 'the' : color === viewer ? 'your' : voice ? 'my' : 'their';
// "Black's king" for a spectator, where "the king" would not say whose.
const owner = color => viewer ? whose(color) : NAME[color] + "'s";
// Phrases are written in the base form ("develop the knight") and conjugated
// for a named color ("White develops the knight").
function third(phrase) {
  const [word, ...rest] = phrase.split(' ');
  const verb = word === 'have' ? 'has' : /(s|sh|ch|x|z|o)$/.test(word) ? word + 'es'
    : /[^aeiou]y$/.test(word) ? word.slice(0, -1) + 'ies' : word + 's';
  return [verb, ...rest].join(' ');
}
// One sentence about a move by `color`. A fact may carry its own complete line.
function say(color, fact) {
  if (lang) return fact.line || lang.say(personOf(color), fact.act(personOf(color)));
  if (typeof fact === 'string') fact = {base:fact};
  if (voice) return voice(fact.base, fact.s || third(fact.base));
  if (fact.line) return fact.line;
  const who = person(color);
  return (who === 'you' ? 'You ' + fact.base : who === 'they' ? 'They ' + fact.base : NAME[color] + ' ' + (fact.s || third(fact.base))) + '.';
}
// The same move always reads the same way, so a varied line is picked from
// the position rather than at random.
const pick = options => options[seed % options.length];
function hash(text) {
  let value = 0;
  for (let i = 0; i < text.length; i++) value = (value * 31 + text.charCodeAt(i)) >>> 0;
  return value;
}

// --- Other languages -------------------------------------------------------
// English is written out in this file. Another language passes a phrasebook
// (lib/i18n/explanations/<id>.js). Each English phrase below also names its
// message and the board facts it is made of, and the phrasebook words them in
// its own grammar. A phrasebook that cannot word a move leaves it in English.
let lang = null, brief = false;
// Who a phrase is about: 'you', 'they', or the color for a spectator.
const personOf = color => !viewer ? color : color === viewer ? 'you' : 'they';
// Whose a piece is, as the English "your", "their" or "the".
const possOf = color => !viewer ? 'the' : color === viewer ? 'your' : 'their';
// A piece as a phrasebook names it. The king and captured pieces need no square.
const ref = (piece, square = piece.square) => ({type:piece.type, color:piece.color, poss:possOf(piece.color),
  square:piece.type === 'k' ? null : square || null});
// The phrasebook's wording of message `id`. A fact has a form for each place
// it is used: `ing` after a move, `act` after a subject, `line` on its own.
function word(id, args = {}, form = 'act', person = null) {
  const entry = lang.m[id];
  const render = typeof entry === 'function' ? entry : entry?.[form];
  const text = typeof render === 'function' ? render({...args, p:person ?? args.p ?? null, k:seed}) : render;
  if (typeof text !== 'string' && !Array.isArray(text)) throw new Error(`No ${form} wording for ${id}`);
  return text;
}
// English, or the phrasebook's message in its place.
const T = (english, id, args) => lang ? word(id, args) : english;
// A fact in the phrasebook's words. Its forms are worded only when used.
function local(id, args = {}, lineWho = null) {
  return {get ing() {return word(id, args, 'ing');}, act:person => word(id, args, 'act', person),
    line:lineWho ? word(id, args, 'line', lineWho) : null};
}
// A fact about a move: the English base phrase ("give check"), or its message.
const act = (base, id, args) => lang ? local(id, args) : base;

// --- Board geometry ---------------------------------------------------------
// Everything below reads attacks on a single fixed position (chess.js
// attackers()). It never searches, so a motif is a geometric fact about the
// shown position, and the engine's score stays the judge of whether it works.

const pieceName = piece => `${whose(piece.color)} ${PIECES[piece.type]}` + (piece.type !== 'k' && piece.square ? ' on ' + piece.square : '');
const list = items => items.length < 2 ? items.join('') : items.slice(0, -1).join(', ') + ' and ' + items.at(-1);
const pieces = board => board.board().flat().filter(Boolean);
// A location only helps if it distinguishes otherwise identical candidates.
// Shorten the wording without altering the underlying tactical facts.
function identify(piece, candidates) {
  const ambiguous = candidates.some(p => p.color === piece.color && p.type === piece.type && p.square !== piece.square);
  return ambiguous ? piece : {...piece, square:null};
}
const defended = (board, square, color) => board.attackers(square, color).length > 0;
const fileOf = square => square.charCodeAt(0) - 97;
// Rank counted from the side's own back rank (1) to the far side (8).
const relative = (square, color) => color === 'w' ? +square[1] : 9 - +square[1];
const pawnOn = (board, square, color) => board.get(square)?.type === 'p' && board.get(square).color === color;
const pawnsOnFile = (board, file, color) => pieces(board).filter(piece => piece.type === 'p' && piece.color === color && piece.square[0] === file).length;

// Safe: nothing attacks it, or it is defended and no attacker is worth less.
function safe(board, square) {
  const piece = board.get(square), attackers = board.attackers(square, other(piece.color));
  if (!attackers.length) return true;
  if (!defended(board, square, piece.color)) return false;
  return attackers.every(from => {const type = board.get(from).type; return type === 'k' || VALUES[type] >= VALUES[piece.type];});
}
// attackers() counts pinned pieces too (correct for king safety). A non-king
// target is only a threat if moving onto its square keeps our king covered.
function canThreaten(board, from, to) {
  const piece = board.get(from), king = kingSquare(board, piece.color);
  if (piece.type === 'k' || board.get(to)?.type === 'k') return true;
  const df = fileOf(king) - fileOf(from), dr = king[1] - from[1];
  if (df && dr && Math.abs(df) !== Math.abs(dr)) return true;
  const probe = new Chess(board.fen());
  probe.remove(from);
  probe.put(piece, to);
  return !probe.isAttacked(king, other(piece.color));
}
// Enemy pieces the piece on `from` attacks that are worth attacking: the king,
// anything worth more than the attacker, or an undefended piece (not a pawn).
function targets(board, from) {
  const mover = board.get(from), enemy = other(mover.color);
  return pieces(board).filter(piece => piece.color === enemy
    && board.attackers(piece.square, mover.color).includes(from)
    && (piece.type === 'k' || VALUES[piece.type] > VALUES[mover.type]
      || (piece.type !== 'p' && !defended(board, piece.square, enemy)))
    && canThreaten(board, from, piece.square))
    .sort((a, b) => (b.type === 'k') - (a.type === 'k') || VALUES[b.type] - VALUES[a.type]);
}
// Post-game prompts can hint at the motif without revealing the engine move.
export function reviewTactic(fen, uci, playedSan) {
  if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) return null;
  try {
    const board = new Chess(fen);
    const move = board.move({from:uci.slice(0,2),to:uci.slice(2,4),promotion:uci[4]});
    const motif = reviewMotif(board,move);
    if (!motif || !playedSan) return motif;
    // Two different moves can execute the same idea. Don't tell a player
    // they missed a fork if they actually played one.
    board.undo();
    const played = board.move(playedSan);
    if ((motif === 'queen' && played.captured === 'q') || (motif === 'rook' && played.captured === 'r')) return null;
    const actual = reviewMotif(board,played);
    if (actual === motif || (actual === 'knight' && motif === 'fork')) return null;
    return motif;
  } catch {return null;}
}
function reviewMotif(board, move) {
  if (!safe(board,move.to)) return null;
  if (move.captured === 'q' && move.piece !== 'q') return 'queen';
  if (move.captured === 'r' && ['n','b','p'].includes(move.piece)) return 'rook';
  if (move.piece === 'k') return null;
  const hit = targets(board,move.to);
  if (hit.length >= 2) return move.piece === 'n' ? 'knight' : 'fork';
  if (hit.length === 1 && hit[0].type !== 'k' && trapped(board,hit[0].square)) return 'trap';
  return lineTactic(board,move.to)?.kind || null;
}
// Pin or skewer by the slider on `from`: the first two pieces along one of its
// lines are both enemy pieces, and the one behind is worth winning.
function lineTactic(board, from) {
  const slider = board.get(from), rays = RAYS[slider.type], enemy = other(slider.color);
  if (!rays) return null;
  for (const [df, dr] of rays) {
    const hits = [];
    for (let f = fileOf(from) + df, r = +from[1] - 1 + dr; f >= 0 && f < 8 && r >= 0 && r < 8 && hits.length < 2; f += df, r += dr) {
      const square = 'abcdefgh'[f] + (r + 1), piece = board.get(square);
      if (piece) hits.push({...piece, square});
    }
    if (hits.length < 2 || hits.some(piece => piece.color !== enemy)) continue;
    const [front, back] = hits;
    if (!canThreaten(board, from, front.square)) continue;
    const winnable = back.type !== 'p' && (VALUES[back.type] > VALUES[slider.type] || !defended(board, back.square, enemy));
    if (worth(front.type) > worth(back.type)) {
      if (winnable) return {kind:'skewer', front, back};
    } else if (front.type !== 'p' && (back.type === 'k' || (worth(back.type) > worth(front.type) && winnable))) {
      return {kind:'pin', front, back};
    }
  }
  return null;
}
function kingSquare(board, color) {
  return pieces(board).find(piece => piece.type === 'k' && piece.color === color)?.square;
}
// Squares a piece attacks or could move to: a cheap measure of how active it is.
function reach(board, square) {
  const piece = board.get(square), f0 = fileOf(square), r0 = +square[1] - 1;
  const inside = (f, r) => f >= 0 && f < 8 && r >= 0 && r < 8;
  if (piece?.type === 'n') return KNIGHT.filter(([df, dr]) => inside(f0 + df, r0 + dr)).length;
  let count = 0;
  for (const [df, dr] of RAYS[piece?.type] || []) {
    for (let f = f0 + df, r = r0 + dr; inside(f, r); f += df, r += dr) {
      count++;
      if (board.get('abcdefgh'[f] + (r + 1))) break;
    }
  }
  return count;
}
// An attacked piece is trapped when it is not safe where it stands and every
// square it can reach is unsafe too. Only that piece's own moves are tried,
// with the side that owns it to move.
function trapped(board, square) {
  const piece = board.get(square);
  if (!piece || piece.type === 'p' || piece.type === 'k' || board.turn() !== piece.color || safe(board, square)) return false;
  return board.moves({square, verbose:true}).every(move => {
    if (move.captured && VALUES[move.captured] >= VALUES[piece.type]) return false;
    board.move(move.lan);
    const escaped = safe(board, move.to);
    board.undo();
    return !escaped;
  });
}
// A line piece of the mover that now attacks a target it did not attack
// before: the move stepped out of its way.
function discovered(board, move) {
  if (move.isKingsideCastle() || move.isQueensideCastle()) return null;
  const before = new Chess(move.before);
  for (const piece of pieces(board)) {
    if (piece.color !== move.color || !RAYS[piece.type] || piece.square === move.to) continue;
    const target = targets(board, piece.square).find(target => target.type !== 'k'
      && !before.attackers(target.square, move.color).includes(piece.square));
    if (target) return {by:piece, target};
  }
  return null;
}
// The square `color` could give checkmate on if it moved again: one move
// generation in the position with the turn handed back.
function mateSquare(board, color) {
  if (board.inCheck()) return null;
  const fields = board.fen().split(' ');
  fields[1] = color; fields[3] = '-';
  try {
    const san = new Chess(fields.join(' ')).moves().find(move => move.endsWith('#'));
    return san ? /([a-h][1-8])(=[QRBN])?#$/.exec(san)?.[1] || null : null;
  } catch {return null;}
}
// A passed pawn has no enemy pawn ahead of it on its own or a neighboring file.
function passed(board, square, color) {
  return !pieces(board).some(piece => piece.color !== color && piece.type === 'p'
    && Math.abs(fileOf(piece.square) - fileOf(square)) <= 1 && relative(piece.square, color) > relative(square, color));
}
// The two squares a pawn on `square` attacks.
function pawnAttacks(square, color) {
  const rank = +square[1] + (color === 'w' ? 1 : -1), file = fileOf(square);
  if (rank < 1 || rank > 8) return [];
  return [file - 1, file + 1].filter(f => f >= 0 && f < 8).map(f => 'abcdefgh'[f] + rank);
}
// After a capture on `square`, every way to take back is a pawn capture that
// leaves two pawns on one file.
function forcesDoubled(board, square) {
  const replies = capturesOn(board, square), color = board.turn();
  return replies.length > 0 && replies.every(reply => {
    if (reply.piece !== 'p') return false;
    board.move(reply.lan);
    const doubled = pawnsOnFile(board, reply.to[0], color) >= 2;
    board.undo();
    return doubled;
  });
}
// The wing a move just cleared for castling, while the right still stands.
function castleCleared(before, after, side) {
  const rights = before.fen().split(' ')[2], rank = side === 'w' ? '1' : '8';
  for (const [flag, files, wing] of [['k', 'fg', 'kingside'], ['q', 'bcd', 'queenside']]) {
    if (!rights.includes(side === 'w' ? flag.toUpperCase() : flag)) continue;
    const clear = board => [...files].every(file => !board.get(file + rank));
    if (clear(after) && !clear(before)) return wing;
  }
  return null;
}
// The moved piece newly attacks an enemy piece that guards something the
// mover already attacks, as Bb5 against the knight on c6 that guards e5.
function pressure(before, after, move) {
  const side = move.color, enemy = other(side);
  for (const guard of pieces(after)) {
    if (guard.color !== enemy || 'kp'.includes(guard.type) || !after.attackers(guard.square, side).includes(move.to)
      || before.attackers(guard.square, side).includes(move.from) || !canThreaten(after, move.to, guard.square)) continue;
    const ward = pieces(after).find(piece => piece.color === enemy && piece.square !== guard.square && piece.type !== 'k'
      && after.attackers(piece.square, enemy).includes(guard.square)
      && after.attackers(piece.square, side).some(square => square !== move.to));
    if (ward) return {guard, ward};
  }
  return null;
}

// --- Material over a line ----------------------------------------------------
// A capture alone does not say who wins material: the piece may be won back a
// move later. Material is compared only where the line settles: not in check,
// and the next move is neither a capture nor a check (or the line ends with
// nothing left to take back).
function quietPoints(moves, from) {
  const quiet = [];
  for (let i = Math.max(from, 1); i <= moves.length; i++) {
    const board = new Chess(moves[i - 1].after), next = moves[i];
    if (board.inCheck()) continue;
    // A line may end on a capture, but only once nothing can profitably take back.
    if (next ? next.captured || /[+#]/.test(next.san) : moves[i - 1].captured && unsettled(board, [moves[i - 1].to])) continue;
    quiet.push(board);
  }
  return quiet;
}
// Legal captures onto one square, generated only for the pieces attacking it.
const capturesOn = (board, square) => board.attackers(square, board.turn()).flatMap(from => board.moves({square:from, verbose:true}))
  .filter(move => move.to === square && move.captured && (!move.promotion || move.promotion === 'q'));
// Static exchange: what the side to move gains by capturing on `square` with its
// cheapest piece, each side recapturing only while that does not lose material.
function exchange(board, square) {
  const capture = capturesOn(board, square).sort((a, b) => worth(a.piece) - worth(b.piece))[0];
  if (!capture) return 0;
  board.move(capture.lan);
  const value = VALUES[capture.captured] - exchange(board, square);
  board.undo();
  return Math.max(0, value);
}
// Material is in flux while a king is in check or a piece that just captured
// can still be won back. An unrelated loose pawn elsewhere does not count.
function unsettled(board, squares) {
  if (board.inCheck()) return true;
  return [...new Set(squares)].flatMap(square => capturesOn(board, square)).some(move => {
    board.move(move.lan);
    const value = VALUES[move.captured] - exchange(board, move.to);
    board.undo();
    return value > 0;
  });
}
const count = board => pieces(board).reduce((all, piece) => {
  all[piece.color][piece.type] = (all[piece.color][piece.type] || 0) + 1; return all;
}, {w:{}, b:{}});
// What `winner` took and gave up from `fen` to where the line settles, with
// equal pieces cancelled: a knight for a knight is no material at all. The
// gain must still stand at the last settled position, so a pawn that is simply
// won back a few moves later is not reported as won.
function balance(fen, end, winner) {
  const start = count(new Chess(fen)), finish = count(end), loser = other(winner), won = [], lost = [];
  for (const type of ['q', 'r', 'b', 'n', 'p']) {
    const took = (start[loser][type] || 0) - (finish[loser][type] || 0);
    const gave = (start[winner][type] || 0) - (finish[winner][type] || 0);
    if (took < 0 || gave < 0) return null; // A promotion changes material in ways this does not name.
    const same = Math.min(took, gave);
    won.push(...Array(took - same).fill(type)); lost.push(...Array(gave - same).fill(type));
  }
  // A bishop and a knight are worth the same, so they cancel like equal pieces.
  for (const [a, b] of [['b', 'n'], ['n', 'b']]) {
    while (won.includes(a) && lost.includes(b)) { won.splice(won.indexOf(a), 1); lost.splice(lost.indexOf(b), 1); }
  }
  const sum = types => types.reduce((total, type) => total + VALUES[type], 0);
  return {won, lost, net:sum(won) - sum(lost)};
}
// The exchange a single move starts: the move, then only captures back on a
// square already fought over, answers to check, and the capture a check sets
// up (Bd5+ Kb2 Bxg2). A trade followed by a capture elsewhere is not credited
// to the trade, so "You win a pawn" means this move's own exchange won it.
function exchangeLine(moves) {
  const line = [], squares = new Set();
  for (const move of moves) {
    const checked = /[+#]/.test(line.at(-1)?.san || '');
    const cashed = move.captured && line.at(-2)?.color === move.color && /[+#]/.test(line.at(-2).san);
    if (line.length && !(move.captured && squares.has(move.to)) && !checked && !cashed) break;
    line.push(move);
    if (move.captured) squares.add(move.to);
  }
  return line;
}
function outcome(fen, moves, winner, from) {
  const quiet = quietPoints(moves, from);
  if (!quiet.length) return null;
  const first = balance(fen, quiet[0], winner), last = balance(fen, quiet.at(-1), winner);
  if (!first || !last) return null;
  // Name what changed hands where the line first settles, but count only what is still held at its end.
  return {...first, net:Math.min(first.net, last.net)};
}
const NUMBERS = ['', 'a', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
function material(types) {
  const groups = [...new Set(types)].map(type => {
    const n = types.filter(t => t === type).length;
    return n === 1 ? `a ${PIECES[type]}` : `${NUMBERS[n] || n} ${PIECES[type]}s`;
  });
  return list(groups);
}
const gain = result => material(result.won) + (result.lost.length ? ' for ' + material(result.lost) : '');

// What a single legal move does on the board: capture, fork, pin, skewer,
// trap, discovered attack, mate threat, attack and check. `ing` follows a
// move name ("Knight c2, forking the king and the rook on a1"), `base` follows
// "You"/"They" ("You fork …") and `s` follows a color ("White forks …").
// `settled` is the material outcome of the line the move starts, when known;
// it keeps "undefended" and "wins" honest when the material comes straight back.
function describe(move, previous, settled = null) {
  const board = new Chess(move.after);
  const color = move.color, enemy = other(color), parts = [];
  let capture = null, tactic = null, check = null, revealed = null;
  if (board.get(move.to).type !== 'k' && safe(board, move.to)) {
    const hit = targets(board, move.to);
    tactic = hit.length >= 2 ? {kind:'fork', targets:hit.slice(0, 2)} : lineTactic(board, move.to)
      || (hit.length === 1 && hit[0].type !== 'k' ? {kind:'attack', target:hit[0]} : null);
    if (tactic?.kind === 'attack' && trapped(board, tactic.target.square)) tactic = {kind:'trap', target:tactic.target};
  }
  // A line opened by the move still attacks even when the moved piece can be taken.
  if (!tactic || tactic.kind === 'attack') {
    const found = discovered(board, move);
    if (found) tactic = {kind:'discovered', ...found, also:tactic?.target || null};
  }
  const motif = tactic && !['attack', 'discovered'].includes(tactic.kind);
  if (move.captured) {
    const square = move.isEnPassant() ? move.to[0] + move.from[1] : move.to;
    // Taking back on the square the previous move captured on is a trade, not a loose piece.
    const recapture = Boolean(previous?.captured) && previous.to === square;
    const bare = !recapture && !move.isEnPassant() && !defended(board, square, enemy);
    capture = {square, type:move.captured, recapture,
      loose:bare && (!settled || settled.net >= VALUES[move.captured])};
  }
  // Winning material is named as what changes hands, not as the first capture.
  const winning = Boolean(settled && settled.net >= 1 && !motif && !capture?.loose);
  const regaining = Boolean(!winning && capture && !capture.recapture && !motif && settled?.regained);
  // A new threat of mate outranks a plain attack. Checked last: it costs one
  // move generation, and only when nothing more concrete was found.
  if (!winning && (!tactic || tactic.kind === 'attack') && !board.inCheck()) {
    const square = mateSquare(board, color);
    if (square && !new Chess(move.before).moves().some(san => san.endsWith('#'))) tactic = {kind:'mate', square};
  }
  if (winning) {
    // Taking back material the side was already short of is winning it back.
    const short = pieces(new Chess(move.before)).reduce((sum, man) => sum + (man.color === color ? 1 : -1) * VALUES[man.type], 0);
    const back = short < 0 && short + settled.net <= 0 ? ' back' : '';
    parts.push([`winning${back} ${gain(settled)}`, `win${back} ${gain(settled)}`, ['win', {won:settled.won, lost:settled.lost, back:Boolean(back)}]]);
    tactic = null;
  } else if (regaining) {
    parts.push([`winning back ${gain(settled.regained)}`, `win back ${gain(settled.regained)}`,
      ['win', {won:settled.regained.won, lost:settled.regained.lost, back:true}]]);
  } else if (capture) {
    // Only en passant removes a pawn somewhere other than the move's destination.
    const what = PIECES[capture.type];
    const taken = {type:capture.type, color:enemy, square:move.isEnPassant() ? capture.square : null};
    const named = pieceName(taken), args = {at:ref(taken), named:ref(taken)};
    const ownDoubled = move.piece === 'p' && pawnsOnFile(board, move.to[0], color) >= 2;
    if (capture.recapture) {
      parts.push(ownDoubled ? [`recapturing ${named} and accepting doubled pawns`, `recapture ${named}, accepting doubled pawns`, ['recapture', {...args, doubled:true}]]
        : [`recapturing ${named}`, `recapture ${named}`, ['recapture', {...args, doubled:false}]]);
    } else if (capture.loose) parts.push([`winning ${whose(enemy)} undefended ${what}`, `capture ${whose(enemy)} undefended ${what}`, ['captureLoose', args]]);
    else if (move.piece !== 'k' && VALUES[capture.type] > VALUES[move.piece]) {
      parts.push([`capturing ${named} with a ${PIECES[move.piece]}`, `capture ${named} with a ${PIECES[move.piece]}`, ['captureWith', {...args, by:move.piece}]]);
    } else if (!tactic && !board.inCheck() && forcesDoubled(board, move.to)) {
      parts.push([`capturing ${named}, so taking back doubles ${whose(enemy)} pawns`, `capture ${named}, so taking back doubles ${whose(enemy)} pawns`,
        ['captureDoubles', {...args, pawns:ref({type:'p', color:enemy}, null)}]]);
    } else parts.push([`capturing ${named}`, `capture ${named}`, ['capture', args]]);
  }
  const hit = tactic?.target;
  const target = hit && !tactic.also ? identify(hit, pieces(board)) : hit;
  if (tactic?.kind === 'fork') parts.push([`forking ${list(tactic.targets.map(pieceName))}`, `fork ${list(tactic.targets.map(pieceName))}`, ['fork', {targets:tactic.targets.map(target => ref(target))}]]);
  else if (tactic?.kind === 'pin') parts.push([`pinning ${pieceName(tactic.front)} to ${pieceName(tactic.back)}`, `pin ${pieceName(tactic.front)} to ${pieceName(tactic.back)}`, ['pin', {front:ref(tactic.front), back:ref(tactic.back)}]]);
  else if (tactic?.kind === 'skewer') {
    const text = `${pieceName(tactic.front)} and ${pieceName(tactic.back)} behind it`;
    parts.push([`skewering ${text}`, `skewer ${text}`, ['skewer', {front:ref(tactic.front), back:ref(tactic.back)}]]);
  } else if (tactic?.kind === 'trap') parts.push([`trapping ${pieceName(target)}`, `trap ${pieceName(target)}`, ['trap', {target:ref(target)}]]);
  else if (tactic?.kind === 'discovered') {
    const text = `a discovered attack on ${pieceName(target)}`;
    if (tactic.also) parts.push([`attacking ${pieceName(tactic.also)} with ${text}`, `attack ${pieceName(tactic.also)} with ${text}`, ['discoverAlso', {also:ref(tactic.also), target:ref(target)}]]);
    else parts.push([`opening ${text}`, `open ${text}`, ['discover', {target:ref(target)}]]);
  } else if (tactic?.kind === 'mate') parts.push([`threatening mate on ${tactic.square}`, `threaten mate on ${tactic.square}`, ['mateThreat', {square:tactic.square}]]);
  else if (tactic?.kind === 'attack') {
    const name = pieceName(target), checking = board.inCheck(), args = {target:ref(target)};
    // A pawn chasing a piece away, or a cheaper piece hitting a queen or rook, wins time.
    if (move.piece === 'p' && !capture && !checking) parts.push([`kicking ${name}`, `kick ${name} with a pawn`, ['kick', args]]);
    else if ('qr'.includes(tactic.target.type) && !capture && !checking) parts.push([`attacking ${name}`, `attack ${name}, gaining time`, ['attackTempo', args]]);
    else parts.push([`attacking ${name}`, `attack ${name}`, ['attack', args]]);
  }
  if (board.inCheck()) {
    const by = board.attackers(kingSquare(board, enemy), color);
    check = by.length > 1 ? 'double' : by.includes(move.to) ? 'direct' : 'discovered';
    // The piece whose line the move opened, for "the rook on e1 gives check".
    const line = by.find(square => square !== move.to);
    if (line) revealed = {...board.get(line), square:line};
  }
  const impliedCheck = winning || tactic?.kind === 'fork' && tactic.targets[0].type === 'k' || tactic?.kind === 'skewer' && tactic.front.type === 'k';
  let suffix = '', suffixKind = null;
  if (check && !impliedCheck) {
    const phrase = tactic?.kind === 'discovered' ? 'check' : {direct:'check', double:'double check', discovered:'a discovered check'}[check];
    // "with a bishop with check" reads badly; the second "with" becomes "giving".
    if (parts.length) {
      suffix = (parts.at(-1)[0].includes(' with ') || parts.at(-1)[0].includes(', ') ? ', giving ' : ' with ') + phrase;
      suffixKind = tactic?.kind === 'discovered' ? 'direct' : check;
    } else parts.push(check === 'direct' ? [`putting ${whose(enemy)} king in check`, 'give check', ['checkKing', {king:ref({type:'k', color:enemy})}]]
      : ['giving ' + phrase, 'give ' + phrase, ['giveCheck', {kind:check}]]);
  }
  // A mating move is only that.
  const mate = board.isCheckmate();
  if (mate) { parts.splice(0, parts.length, ['delivering checkmate', 'deliver checkmate', ['checkmate', {}]]); suffix = ''; suffixKind = null; }
  if (!parts.length) return null;
  // A capture that only trades material, with no motif, is not why a move works or fails.
  const trade = Boolean(capture && !capture.loose && !winning && !motif && !mate && settled && settled.net <= 0);
  const facts = {capture, tactic, check, revealed, winning, trade, piece:move.piece};
  if (lang) {
    const wording = form => person => lang.list((brief ? parts.slice(0, 1) : parts).map(([, , [id, args]]) => word(id, args, form, person)))
      + (suffixKind ? lang.check(suffixKind) : '');
    return Object.assign(facts, {get ing() {return wording('ing')();}, act:wording('act'), line:null});
  }
  return Object.assign(facts, {ing:parts.map(p => p[0]).join(' and ') + suffix, base:parts.map(p => p[1]).join(' and ') + suffix,
    s:parts.map(p => third(p[1])).join(' and ') + suffix});
}

// Why the reply hurts, in one sentence, from the punished player's side.
function consequence(info, played, before, player, mention) {
  const {tactic, capture} = info;
  const side = before.turn();
  if (tactic?.kind === 'fork') {
    const rest = tactic.targets.filter(piece => piece.type !== 'k');
    if (rest.length < tactic.targets.length) return T(`The check must be answered first, leaving ${list(rest.map(pieceName))} exposed.`, 'cForkCheck', {rest:rest.map(piece => ref(piece))});
    return T(`${player} can't move ${rest.length === 2 ? 'both pieces' : 'all of them'} at once.`, 'cFork', {p:personOf(side), n:rest.length});
  }
  if (tactic?.kind === 'pin') return tactic.back.type === 'k'
    ? T(`The pinned ${PIECES[tactic.front.type]} can't move away without exposing the king.`, 'cPinKing', {type:tactic.front.type})
    : T(`If the ${PIECES[tactic.front.type]} moves, ${pieceName(tactic.back)} behind it is exposed.`, 'cPin', {type:tactic.front.type, back:ref(tactic.back)});
  if (tactic?.kind === 'skewer') return tactic.front.type === 'k'
    ? T(`Once the king steps aside, ${pieceName(tactic.back)} can be taken.`, 'cSkewerKing', {back:ref(tactic.back)})
    : T(`If the ${PIECES[tactic.front.type]} moves away, ${pieceName(tactic.back)} behind it can be taken.`, 'cSkewer', {type:tactic.front.type, back:ref(tactic.back)});
  if (tactic?.kind === 'trap') return T(`The ${PIECES[tactic.target.type]} has no safe square left.`, 'cTrap', {type:tactic.target.type});
  if (tactic?.kind === 'discovered') return T(`Moving the ${PIECES[info.piece]} opened the line for ${pieceName(tactic.by)}.`, 'cDiscovered', {type:info.piece, by:ref(tactic.by)});
  if (capture?.loose) {
    const what = PIECES[capture.type];
    if (played?.to === capture.square) {
      const link = mention(played, 'played');
      return T(`${link} moved the ${what} to a square where nothing defended it.`, 'cLooseMoved', {link, type:capture.type});
    }
    if (played && before.get(capture.square)?.type === capture.type && defended(before, capture.square, before.turn())) {
      const link = mention(played, 'played');
      return T(`${link} left the ${what} on ${capture.square} without a defender.`, 'cLooseLeft', {link, type:capture.type, square:capture.square});
    }
    return '';
  }
  if (info.check === 'double') return T('Two pieces give check at once, so only a king move can answer it.', 'cDouble', {});
  if (info.check === 'discovered') return T(`The ${PIECES[info.piece]} moved out of the way, so ${pieceName(info.revealed)} now gives check.`, 'cRevealed', {type:info.piece, by:ref(info.revealed)});
  return '';
}
// A mating line counts only when the board confirms it ends in checkmate of
// the losing side and its length matches the reported mate distance.
function matingLine(line, winner, mate) {
  if (!line.moves.length || !line.board.isCheckmate() || line.board.turn() === winner) return null;
  const winnerMoves = line.moves.filter(move => move.color === winner).length;
  return Number.isFinite(mate) && winnerMoves !== Math.abs(mate) ? null : line.san;
}
function playedMove(beforeFen, afterFen) {
  const key = fen => fen.split(' ').slice(0, 3).join(' ');
  const board = new Chess(beforeFen), after = new Chess(afterFen), side = board.turn();
  // Read the move from the squares that changed and play only that one; the
  // full move list is the fallback for anything this does not recognize.
  const left = [], arrived = [];
  for (const square of board.board().flat().filter(Boolean).filter(piece => piece.color === side).map(piece => piece.square)) {
    const now = after.get(square);
    if (now?.color !== side || now.type !== board.get(square).type) left.push(square);
  }
  for (const piece of pieces(after)) {
    const was = board.get(piece.square);
    if (piece.color === side && (was?.color !== side || was.type !== piece.type)) arrived.push(piece.square);
  }
  const king = left.find(square => board.get(square).type === 'k');
  const start = king || (left.length === 1 ? left[0] : null);
  const end = king ? arrived.find(square => after.get(square).type === 'k') : arrived.length === 1 ? arrived[0] : null;
  if (start && end) {
    const promotion = board.get(start).type === 'p' && after.get(end).type !== 'p' ? after.get(end).type : undefined;
    try {
      const move = board.move({from:start, to:end, promotion});
      if (key(move.after) === key(afterFen)) return move;
      board.undo();
    } catch {}
  }
  // Only pieces whose squares changed can have moved, so only their moves are generated.
  const from = pieces(board).filter(piece => piece.color === side)
    .filter(piece => after.get(piece.square)?.type !== piece.type || after.get(piece.square)?.color !== side);
  return from.flatMap(piece => board.moves({square:piece.square, verbose:true}))
    .find(move => key(move.after) === key(afterFen)) || null;
}

// Selected, changed board facts inspired by E021 and the P007 teaching curation.
// No reply tree, history reconstruction or extra Stockfish search is needed.
// These describe what changed; they do not certify a strategic advantage.
// Each fact has a `base` phrase for "You …"/"They …", an `ing` clause for
// "Better was Rook d1, taking the open d-file", and sometimes its own `line`.
function quietPurpose(move) {
  const before = new Chess(move.before), after = new Chess(move.after), side = move.color, enemy = other(side);
  const own = pieces(after).filter(piece => piece.color === side), rank = side === 'w' ? '1' : '8';
  const home = side === 'w' ? '2' : '7', piece = PIECES[move.piece], to = move.to, mine = whose(side), who = person(side);
  // `strong` facts put lasting pressure on the other side, so they can also
  // say why a reply hurts; the rest only describe a move's own purpose.
  const fact = (base, ing, strong = false, line = null, [id, args] = []) => lang
    ? Object.assign(local(id, {...args, own:possOf(side)}, line ? who : null), {strong, id}) : {base, ing, strong, line, id};
  if (move.isKingsideCastle() || move.isQueensideCastle()) {
    const wing = move.isKingsideCastle() ? 'kingside' : 'queenside', king = kingSquare(after, enemy);
    const rights = after.fen().split(' ')[2], theirRights = enemy === 'w' ? /[KQA-H]/ : /[kqa-h]/;
    // Spectators read "White's king"; a phrasebook gets the color as its owner.
    const theirKing = {...ref({type:'k', color:enemy}), poss:viewer ? possOf(enemy) : 'color'};
    const castled = king && relative(king, enemy) === 1 && /[abcgh]/.test(king[0]) && !theirRights.test(rights);
    if (castled && 'gh'.includes(king[0]) === (wing === 'kingside')) {
      return fact(`castle ${wing}, on the same side as ${owner(enemy)} king: a solid choice`, `castling ${wing}`, false, null, ['castleSame', {wing, king:theirKing}]);
    }
    if (castled) return fact(`castle ${wing}, opposite ${owner(enemy)} king, so both sides can attack`, `castling ${wing}`, false, null, ['castleOpposite', {wing, king:theirKing}]);
    return fact(`castle ${wing}, bringing ${mine} king to safety`, 'bringing the king to safety', false, null, ['castleSafety', {wing}]);
  }
  // A pawn that strikes at an enemy center pawn invites the exchange, so it may stand attacked.
  const struck = move.piece === 'p' ? pawnAttacks(to, side).find(square => CENTER.includes(square)
    && pawnOn(after, square, enemy) && canThreaten(after, to, square)) : null;
  if (struck && !safe(after, to)) return fact(`challenge ${whose(enemy)} pawn on ${struck}`, `challenging the pawn on ${struck}`, false, null, ['challenge', {square:struck, poss:possOf(enemy)}]);
  if (!safe(after, to)) return null;
  // A piece that was attacked and is now safe is a retreat; say what it escaped.
  if (move.piece !== 'k' && !move.captured && !safe(before, move.from)) {
    const attackers = before.attackers(move.from, enemy).map(square => ({...before.get(square), square}))
      .sort((a, b) => worth(a.type) - worth(b.type));
    const by = attackers.length && identify(attackers[0], attackers);
    if (by) return {...fact(`save ${mine} ${piece} from ${pieceName(by)}`, `moving the ${piece} out of attack`, false, null, ['save', {type:move.piece, by:ref(by)}]), answer:true};
  }
  // Standing directly in front of an enemy passed pawn stops it.
  const step = side === 'w' ? 1 : -1, ahead = to[0] + (+to[1] + step);
  const blocked = +to[1] + step >= 1 && +to[1] + step <= 8 ? after.get(ahead) : null;
  if (move.piece !== 'p' && blocked?.type === 'p' && blocked.color === enemy && passed(after, ahead, enemy)) {
    return fact(`block ${whose(enemy)} passed pawn on ${ahead}`, `blocking the passed pawn on ${ahead}`, true, null, ['blockPassed', {square:ahead, poss:possOf(enemy)}]);
  }
  if (move.piece === 'p' && passed(after, to, side)) {
    if (relative(to, side) >= 5) {
      const close = relative(to, side) === 7;
      const line = who === 'you' ? (close ? 'Your passed pawn is one step from promotion.' : 'You push your passed pawn closer to promotion.')
        : who === 'they' ? (close ? 'Their passed pawn is one step from promotion.' : 'They push their passed pawn: keep an eye on it.') : null;
      return fact(`advance the passed pawn to ${to}${close ? ', one step from promotion' : ''}`, 'pushing the passed pawn', true, line, ['pushPassed', {square:to, close}]);
    }
    if (!passed(before, move.from, side)) return fact(`create a passed pawn on ${to}`, `creating a passed pawn on ${to}`, true, null, ['createPassed', {square:to}]);
  }
  if (move.piece === 'r') {
    const partner = own.find(rook => rook.type === 'r' && rook.square !== to && rook.square[0] === to[0]);
    if (partner && after.attackers(to, side).includes(partner.square) && move.from[0] !== to[0]) {
      return fact(`double the rooks on the ${to[0]}-file`, `doubling the rooks on the ${to[0]}-file`, true, null, ['doubleRooks', {file:to[0]}]);
    }
    if (relative(to, side) === 7 && relative(move.from, side) !== 7) {
      return fact(`put ${mine} rook on the seventh rank, a classic strong spot`, 'reaching the seventh rank', true, null, ['seventh', {}]);
    }
    if (move.from[0] !== to[0]) {
      const pawns = pieces(after).filter(pawn => pawn.type === 'p' && pawn.square[0] === to[0]);
      if (!pawns.length) return fact(`put the rook on the open ${to[0]}-file`, `taking the open ${to[0]}-file`, true, null, ['openFile', {file:to[0]}]);
      if (pawns.every(pawn => pawn.color !== side)) {
        const facing = pawns.sort((a, b) => Math.abs(a.square[1] - to[1]) - Math.abs(b.square[1] - to[1]))[0];
        return fact(`put the rook on the semi-open ${to[0]}-file, facing ${pieceName(facing)}`, `taking the semi-open ${to[0]}-file`, true, null, ['semiOpen', {file:to[0], facing:ref(facing)}]);
      }
    }
  }
  // An outpost: deep in the other half, backed by a pawn, and out of reach of every enemy pawn.
  if (move.piece === 'n' && relative(to, side) >= 4 && relative(to, side) <= 6
    && after.attackers(to, side).some(square => after.get(square).type === 'p')
    && !pieces(after).some(pawn => pawn.color === enemy && pawn.type === 'p'
      && Math.abs(fileOf(pawn.square) - fileOf(to)) === 1 && relative(pawn.square, side) > relative(to, side))) {
    return fact(`plant the knight on ${to}, where no pawn can chase it`, `settling on ${to}, where no pawn can chase it`, true, null, ['outpost', {square:to}]);
  }
  const king = kingSquare(after, side);
  if (move.piece === 'p' && move.from[1] === home && Math.abs(+to[1] - +move.from[1]) === 1) {
    // An escape square for a king boxed in on its back rank.
    const boxed = king && king[1] === rank && !'de'.includes(king[0]) && Math.abs(fileOf(king) - fileOf(move.from)) <= 1
      && [-1, 0, 1].map(df => fileOf(king) + df).filter(f => f >= 0 && f < 8)
        .every(f => before.get('abcdefgh'[f] + home)?.color === side);
    if (boxed && !after.attackers(move.from, enemy).length) {
      return {...fact(`give ${mine} king an escape square on ${move.from}`, `making an escape square for ${mine} king`, false, null, ['luft', {square:move.from}]), answer:true};
    }
    // A rook pawn that takes away a square an enemy bishop or knight was about
    // to use, as h3 against a bishop coming to g4.
    for (const square of 'ah'.includes(to[0]) ? pawnAttacks(to, side) : []) {
      if (relative(square, side) !== 4 || before.get(square)) continue;
      const guests = before.attackers(square, enemy).map(from => ({...before.get(from), square:from}))
        .filter(minor => minor.type === 'b' || minor.type === 'n');
      const guest = guests.length && identify(guests[0], guests);
      if (guest) return fact(`keep ${pieceName(guest)} off ${square}`, `keeping ${pieceName(guest)} off ${square}`, false, null, ['keepOff', {piece:ref(guest), square}]);
    }
  }
  const rooks = own.filter(rook => rook.type === 'r');
  if (rooks.length === 2 && after.attackers(rooks[0].square, side).includes(rooks[1].square)) {
    const old = pieces(before).filter(rook => rook.type === 'r' && rook.color === side);
    if (old.length === 2 && !before.attackers(old[0].square, side).includes(old[1].square)) return fact('connect the rooks so they defend each other', 'connecting the rooks', false, null, ['connect', {}]);
  }
  const newDefender = own.find(guarded => guarded.square !== to && guarded.type !== 'k'
    && before.get(guarded.square)?.color === side && !defended(before, guarded.square, side)
    && defended(before, guarded.square, enemy) && after.attackers(guarded.square, side).includes(to)
    && canThreaten(after, to, guarded.square));
  if (newDefender) {
    const what = `${PIECES[newDefender.type]} on ${newDefender.square}`;
    const line = who === 'you' ? pick([`Good job defending your ${what}.`, `You step in to defend your ${what}.`]) : null;
    return {...fact(`defend ${mine} hanging ${what}`, `defending the ${what}`, false, line, ['defend', {type:newDefender.type, square:newDefender.square}]), answer:true, defendedSquare:newDefender.square};
  }
  const bishop = move.piece === 'p' && move.from[1] === home ? own.find(friend => friend.type === 'b' && friend.square[1] === rank
    && before.attackers(move.from, side).includes(friend.square)
    && after.attackers(move.from, side).includes(friend.square)) : null;
  if (move.piece === 'p') {
    // Pawns in the center: taking space, striking at an enemy center pawn, or backing one up.
    const backer = pawnAttacks(to, enemy).find(square => pawnOn(after, square, side));
    const backs = pawnAttacks(to, side).find(square => CENTER.includes(square) && pawnOn(after, square, side) && canThreaten(after, to, square)
      && !pawnAttacks(square, enemy).some(behind => behind !== to && pawnOn(after, behind, side)));
    const center = 'de'.includes(to[0]) && relative(to, side) === 4 && before.moveNumber() <= 15;
    if (center && struck) return fact(`take space, challenging ${whose(enemy)} pawn on ${struck}`, `challenging the pawn on ${struck}`, false, null, ['centerChallenge', {square:struck, poss:possOf(enemy)}]);
    if (center && backer) return fact(`take space in the center, backed by the pawn on ${backer}`, 'taking space in the center', false, null, ['centerBacked', {square:backer}]);
    if (center) return bishop ? fact(pick([`take the center, freeing ${mine} bishop on ${bishop.square}`, `grab the center, freeing ${mine} bishop on ${bishop.square}`]), 'taking the center', false, null, ['centerBishop', {square:bishop.square}])
      : fact('take space in the center', 'taking space in the center', false, null, ['center', {}]);
    if (struck) return fact(`challenge ${whose(enemy)} pawn on ${struck}`, `challenging the pawn on ${struck}`, false, null, ['challenge', {square:struck, poss:possOf(enemy)}]);
    if (backs) return fact(`support ${mine} pawn on ${backs}`, `supporting the pawn on ${backs}`, false, null, ['support', {square:backs}]);
    if (backer && relative(to, side) >= 4 && !pawnAttacks(move.from, enemy).some(square => pawnOn(before, square, side))) {
      return fact(`build a pawn chain with the pawn on ${backer}`, 'building a pawn chain', false, null, ['chain', {square:backer}]);
    }
  }
  if (['b','n'].includes(move.piece) && move.from[1] === rank && to[1] !== rank && before.moveNumber() <= 10) {
    if (move.piece === 'b' && ['b2', 'g2', 'b7', 'g7'].includes(to)) return fact('put the bishop on the long diagonal', 'putting the bishop on the long diagonal', false, null, ['longDiagonal', {}]);
    const squeeze = pressure(before, after, move);
    if (squeeze) return fact(`develop the ${piece}, pressuring ${pieceName(squeeze.guard)}, which guards ${squeeze.ward.square}`,
      `pressuring ${pieceName(squeeze.guard)}, which guards ${squeeze.ward.square}`, false, null,
      ['developPressure', {type:move.piece, guard:ref(squeeze.guard), ward:squeeze.ward.square}]);
    // A loose pawn the developing piece now hits.
    const loose = pieces(after).find(pawn => pawn.color === enemy && pawn.type === 'p' && !defended(after, pawn.square, enemy)
      && after.attackers(pawn.square, side).includes(to) && !before.attackers(pawn.square, side).length
      && canThreaten(after, to, pawn.square));
    if (loose) return {...fact(`develop the ${piece}, attacking ${whose(enemy)} undefended pawn`, `developing with an attack on ${whose(enemy)} undefended pawn`,
      false, null, ['developAttack', {type:move.piece, target:ref(loose, null)}]), attackedPawn:loose};
    const center = CENTER.filter(square => after.attackers(square, side).includes(to) && canThreaten(after, to, square));
    const wing = castleCleared(before, after, side);
    if (center.length && wing) return fact(`develop the ${piece} toward ${list(center)}, getting ready to castle`, `developing the ${piece}`, false, null, ['developCastleCenter', {type:move.piece, squares:center}]);
    if (wing) return fact(`develop the ${piece}, preparing to castle ${wing}`, `developing the ${piece} to prepare castling`, false, null, ['developCastle', {type:move.piece, wing}]);
    return center.length ? fact(pick([`develop the ${piece}, controlling ${list(center)}`, `develop the ${piece} toward the center, eyeing ${list(center)}`]), `developing the ${piece} toward ${list(center)}`, false, null, ['developCenter', {type:move.piece, squares:center}])
      : fact(`bring the ${piece} into the game`, `developing the ${piece}`, false, null, ['develop', {type:move.piece}]);
  }
  if (move.piece !== 'p' && move.piece !== 'k') {
    const squeeze = pressure(before, after, move);
    if (squeeze) return fact(`pressure ${pieceName(squeeze.guard)}, which guards ${squeeze.ward.square}`,
      `pressuring ${pieceName(squeeze.guard)}, which guards ${squeeze.ward.square}`, false, null, ['pressure', {guard:ref(squeeze.guard), ward:squeeze.ward.square}]);
  }
  // In an endgame without queens the king belongs in the middle of the board.
  if (move.piece === 'k' && !pieces(after).some(queen => queen.type === 'q')
    && pieces(after).filter(man => !'pk'.includes(man.type)).length <= 4) {
    const center = square => Math.max(Math.abs(fileOf(square) - 3.5), Math.abs(+square[1] - 4.5));
    if (center(to) < center(move.from)) {
      const line = who === 'you' ? 'You bring your king toward the center; in the endgame it is a fighting piece.'
        : who === 'they' ? 'They activate their king: in the endgame it becomes a fighting piece.' : null;
      return fact('bring the king toward the center for the endgame', 'bringing the king toward the center', false, line, ['kingCenter', {}]);
    }
  }
  if ('nbr'.includes(move.piece) && !move.captured && reach(after, to) - reach(before, move.from) >= 3 && reach(after, to) >= 6) {
    return fact(`put the ${piece} on a more active square`, `activating the ${piece}`, false,
      viewer ? `${capital(mine)} ${piece} is now on a more active square.` : null, ['active', {type:move.piece}]);
  }
  if (bishop) return fact(`open a diagonal for ${mine} bishop on ${bishop.square}`, `opening a diagonal for the bishop on ${bishop.square}`, false, null, ['openDiagonal', {square:bishop.square}]);
  // A pawn that newly contests a central square.
  if (move.piece === 'p') {
    const square = pawnAttacks(to, side).find(target => CENTER.includes(target) && canThreaten(after, to, target)
      && !before.attackers(target, side).some(from => before.get(from).type === 'p'));
    if (square) return fact(`fight for control of ${square}`, `fighting for ${square}`, false, null, ['fight', {square}]);
  }
  return null;
}
// What a weak quiet move itself gave up, when the reply shows no tactic.
// Like quietPurpose, these are facts about the move, not a verdict.
function weakness(move) {
  const before = new Chess(move.before), after = new Chess(move.after), side = move.color;
  const rank = side === 'w' ? '1' : '8', home = side === 'w' ? '2' : '7', piece = PIECES[move.piece];
  if (move.isKingsideCastle() || move.isQueensideCastle() || move.captured) return null;
  const rights = before.fen().split(' ')[2];
  if (move.piece === 'k' && (side === 'w' ? /[KQA-H]/ : /[kqa-h]/).test(rights)) return lang ? local('noCastle') : {base:'give up the right to castle'};
  const king = kingSquare(after, side);
  if (move.piece === 'p' && move.from[1] === home && king?.[1] === rank && !'de'.includes(king[0])
    && Math.abs(fileOf(king) - fileOf(move.from)) <= 1) return lang ? local('loosen', {own:possOf(side)}) : {base:`loosen the pawns in front of ${whose(side)} king`};
  if ('bn'.includes(move.piece) && move.to[1] === rank && move.from[1] !== rank && before.moveNumber() <= 15) {
    return lang ? local('undevelop', {type:move.piece, square:move.to}) : {base:`move the ${piece} back to ${move.to}, undoing its development`};
  }
  const blocked = 'bn'.includes(move.piece) && 'de'.includes(move.to[0]) && relative(move.to, side) === 3 ? after.get(move.to[0] + home) : null;
  if (blocked?.type === 'p' && blocked.color === side) return lang ? {line:word('blocksPawn', {type:move.piece, square:move.to, pawn:move.to[0] + home, own:possOf(side)})}
    : {line:`The ${piece} on ${move.to} blocks ${whose(side)} pawn on ${move.to[0] + home}.`};
  return null;
}
// Three turns for the mover, including the two intervening opponent turns.
// A missing score breaks the streak. Never search extra positions for prose.
function heldAdvantage(earlierScores, beforeScore, side) {
  const recent = [...earlierScores.slice(-4), beforeScore];
  const sign = side === 'w' ? 1 : -1;
  return recent.length === 5 && recent.every(score =>
    mateFor(score) === side || (Number.isFinite(score?.cp) && score.cp * sign >= 100));
}
// How the evaluation moved, in words, from the mover's side: level, better or
// winning. Empty when the move kept the same band.
function swing(beforeScore, afterScore, side, withAlternative = false) {
  if (!Number.isFinite(beforeScore?.cp) || !Number.isFinite(afterScore?.cp)) return '';
  const band = cp => cp >= 300 ? 2 : cp >= 100 ? 1 : cp > -100 ? 0 : cp > -300 ? -1 : -2;
  const sign = side === 'w' ? 1 : -1, was = band(beforeScore.cp * sign), now = band(afterScore.cp * sign);
  if (now >= was) return '';
  const who = person(side), phrase = now === -2 ? 'winning' : 'better';
  const gainer = who === 'you' ? 'your opponent is' : who === 'they' ? 'you are' : NAME[other(side)] + ' is';
  const mover = who === 'you' ? 'You' : who === 'they' ? 'They' : NAME[side];
  const theirs = who === 'you' ? 'your' : who === 'they' ? 'their' : 'the';
  const p = personOf(side), to = personOf(other(side)), winning = now === -2;
  if (was >= 1 && now === 0) {
    const slip = `${mover} ${who ? 'let' : 'lets'} ${theirs} advantage slip.`;
    if (withAlternative && !lang) return pick([slip, `${capital(owner(side))} advantage is gone.`]);
    return T(`${slip} The game is level again.`, 'swingSlip', {p});
  }
  if (was >= 1 && now <= -1) return T(`This turns the game around: now ${gainer} ${phrase}.`, 'swingTurn', {to, winning});
  if (was === 0) return T(`The game was level; now ${gainer} ${phrase}.`, 'swingLevel', {to, winning});
  if (was === 2) return T(`${mover} ${who ? 'are' : 'is'} still better, but no longer winning.`, 'swingStill', {p});
  return T(`${who === 'you' ? 'Your' : who === 'they' ? 'Their' : NAME[side] + "'s"} position gets even harder.`, 'swingHarder', {p});
}

// Scores passed here are the review's White-relative scores, not raw UCI scores.
// viewerSide is the identified user, independent of the board's orientation.
// Without that identity, use color names rather than guessing who is "you".
// This function does no searches and cannot change classifications or accuracy.
// earlierFens and earlierScores precede beforeFen, oldest first. They let
// exchanges be counted from their start and distinguish a lead from a spike.
// `language` is an optional phrasebook (lib/i18n/explanations/<id>.js) for
// another language; without one, or if it fails, the text is English.
export function explainMove(input) {
  viewer = input?.viewerSide === 'w' || input?.viewerSide === 'b' ? input.viewerSide : null;
  seed = hash(String(input?.afterFen || ''));
  lang = typeof input?.language?.label === 'function' && input.language.m ? input.language : null;
  // Only ungraded moves in a coach game have a first-person speaker.
  voice = !lang && input?.category === 'played' ? input.voice : null;
  try {
    const result = explain(input);
    // A translation can run past two lines where the English does not: each move then keeps its first fact.
    if (lang && result && result.summary.length > (lang.length || LENGTH)) { brief = true; return explain(input) || result; }
    return result;
  } catch {
    if (!lang) return null;
    lang = null; brief = false;
    try {return explain(input);} catch {return null;}
  } finally {viewer = null; lang = null; voice = null; brief = false;}
}
function explain({beforeFen, afterFen, earlierFens, earlierScores = [], category, beforeScore, afterScore, beforePv, afterPv, viewerSide,
  brilliantOffer, playedScore,
  draw, workspace = text => text}) {
  const before = new Chess(beforeFen), after = new Chess(afterFen);
  const side = before.turn(), knownViewer = viewerSide === 'w' || viewerSide === 'b';
  const subject = color => !knownViewer ? NAME[color] : color === viewerSide ? 'You' : 'They';
  const possessive = color => !knownViewer ? NAME[color] + "'s" : color === viewerSide ? 'Your' : 'Their';
  const player = subject(side), mine = person(side) === 'you', theirs = person(side) === 'they';
  const reply = continuation(afterFen, afterPv), alternative = continuation(beforeFen, beforePv);
  const weak = WEAK.has(category), first = reply.moves[0], played = playedMove(beforeFen, afterFen);
  // Without history a recapture looks like a free piece, so only the reply,
  // which starts after this move, is counted.
  const known = Array.isArray(earlierFens);
  const prior = known && earlierFens.length ? playedMove(earlierFens.at(-1), beforeFen) : null;
  // Material is counted from where the current exchange began: walk back
  // through captures, checks and check answers while a capture is still
  // pending. Taking back a piece is then an even trade, and an exchange that
  // began a few moves earlier counts in full. Worked out only when needed.
  let past = null;
  const recall = () => past || (past = (() => {
    // Only the connected end of the supplied history is used.
    const calm = [...earlierFens.slice(-12), beforeFen], history = [];
    for (let k = calm.length - 1; k > 0; k--) {
      const move = k === calm.length - 1 && prior ? prior : playedMove(calm[k - 1], calm[k]);
      if (!move) { calm.splice(0, k); break; }
      history.unshift(move);
    }
    const forcing = move => Boolean(move && (move.captured || /[+#]/.test(move.san)));
    const memo = new Map();
    // Squares where the last three moves captured, while the capturer still stands there.
    const open = k => {
      if (!memo.has(k)) {
        const board = new Chess(calm[k]);
        const squares = history.slice(Math.max(0, k - 3), k)
          .filter(move => move.captured && board.get(move.to)?.color === move.color).map(move => move.to);
        memo.set(k, unsettled(board, squares));
      }
      return memo.get(k);
    };
    let begin = history.length;
    while (begin > 0 && open(begin) && (forcing(history[begin - 1]) || /[+#]/.test(history[begin - 2]?.san || ''))) begin--;
    // A gain must also stand against the calm positions just before, so a pawn
    // that is only won back is not called won or undefended.
    const checks = [begin];
    for (let k = begin - 1; k >= Math.max(0, begin - 4); k--) if (!open(k)) checks.push(k);
    return {calm, history, checks};
  })());
  const fromCalm = (line, winner, skip) => {
    if (!line.length || !known) return null;
    const {calm, history, checks} = recall();
    const results = checks.map(k => outcome(calm[k], [...history.slice(k), ...line], winner, history.length - k + skip));
    if (!results[0]) return null;
    const net = Math.min(...results.filter(Boolean).map(result => result.net));
    // Ahead of the latest calm position but not of an earlier one: material
    // that was lost a few moves ago has been won back.
    return {...results[0], net, regained:results[0].net >= 1 && net <= 0 ? results[0] : null};
  };
  // Material a move wins: counted over its own exchange, and only while it is
  // still held where the engine line ends, so a pawn won back later is not won.
  const held = (line, winner, skip) => {
    const own = fromCalm(exchangeLine(line), winner, skip);
    // The whole line only matters when the exchange itself came out ahead.
    const whole = own && (own.net >= 1 || own.regained) && line.length > exchangeLine(line).length ? fromCalm(line, winner, skip) : null;
    return own && whole ? {...own, net:Math.min(own.net, whole.net), regained:whole.regained && own.regained} : own;
  };
  // Mark only actual move mentions, never incidental square names in prose.
  // Hover stops at the mentioned move. Opening it also keeps the legal continuation.
  const references = [];
  const reference = (move, origin, pv = move.lan, label = moveLabel(move)) => ({
    text: label, san: move.san, uci: pv,
    line: origin === 'played' ? [pv, reply.uci].filter(Boolean).join(' ')
      : origin === 'reply' ? reply.uci : alternative.uci,
    origin, category: origin === 'played' ? category : 'best',
    plyOffset: origin === 'reply' ? 0 : -1,
    from: move.from, to: move.to,
  });
  const mention = (move, origin, pv, label) => {
    references.push(reference(move, origin, pv, label));
    return '' + (references.length - 1) + '';
  };
  const prose = text => {
    const parts = [], pattern = /(\d+)/g;
    let start = 0;
    for (const match of text.matchAll(pattern)) {
      if (match.index > start) parts.push({text:text.slice(start, match.index)});
      const move = references[+match[1]];
      parts.push({text:move.text, move}); start = match.index + match[0].length;
    }
    if (start < text.length) parts.push({text:text.slice(start)});
    return parts;
  };
  const previous = scoreLabel(beforeScore), current = scoreLabel(afterScore);
  const better = weak && alternative.moves.length && alternative.moves[0].san !== played?.san ? alternative : null;
  const betterInfo = better && describe(better.moves[0], prior, held(better.moves, side, 1));
  // The reply is judged from just before the played move, so a reply that only takes
  // back what the played move captured is an even trade, not the punishment.
  const replySettled = weak && first && played ? outcome(beforeFen, [played, ...reply.moves], other(side), 2) : null;
  const replyDescribed = weak && first ? describe(first, played, replySettled) : null;
  const replyInfo = replyDescribed?.trade ? null : replyDescribed;
  // The badge already names the move and its category, so the text starts
  // with the reason. When the user gains, it reads "You can reply …".
  const allows = link => theirs ? `You can reply ${link}` : `This allows ${link}`;
  // The other player's better move is theirs: "Their best was Knight f3."
  const betterLead = theirs ? 'Their best was' : 'Better was';
  const betterMove = () => mention(better.moves[0], 'alternative');
  const betterLink = better ? betterMove() : null;
  const betterLine = better ? T(`${betterLead} ${betterLink}.`, 'better', {link:betterLink, theirs}) : '';
  // When the summary is only an evaluation, the alternative also says what it does.
  const betterReason = betterInfo && !betterInfo.trade ? betterInfo : null;
  const betterQuiet = better && !betterReason ? quietPurpose(better.moves[0]) : null;
  const betterWhy = betterReason ? T(`${betterLead} ${betterLink}, ${betterReason.ing}.`, 'betterWhy', {link:betterLink, theirs, ing:lang && betterReason.ing})
    : betterQuiet ? T(`${betterLead} ${betterLink}, ${betterQuiet.ing}.`, 'betterWhy', {link:betterLink, theirs, ing:lang && betterQuiet.ing}) : betterLine;
  // The better move is shown on the board as an arrow, so the text names it
  // only when it can also say why. Without a reason the detail stays empty.
  const reasoned = betterReason || betterQuiet ? betterWhy : '';
  // Against a tactic or a mate, a reason counts only when it answers it: a
  // tactic of its own, a rescued or defended piece, or a strong positional fact.
  const answered = betterReason || betterQuiet?.answer || betterQuiet?.strong ? betterWhy : '';
  const tactical = betterReason ? betterWhy : '';
  // Blocking one mating square may still leave a different mate in one.
  const stopsMate = () => {
    if (!better || mateFor(beforeScore) === other(side)) return false;
    const board = new Chess(better.moves[0].after);
    return !board.moves().some(san => san.endsWith('#'));
  };
  const loss = Number.isFinite(beforeScore?.cp) && Number.isFinite(afterScore?.cp)
    ? (beforeScore.cp - afterScore.cp) * (side === 'w' ? 1 : -1) : null;
  const sign = side === 'w' ? 1 : -1;
  const leftAdvantage = weak && loss != null && beforeScore.cp * sign >= 100 && afterScore.cp * sign < 100;
  // Don't call +1.01 to +0.98 a lost lead, or narrate a brief evaluation spike.
  const lostLead = leftAdvantage && afterScore.cp * sign <= 50 && heldAdvantage(earlierScores, beforeScore, side);
  const beneficiary = !knownViewer ? NAME[other(side)] : theirs ? 'you' : 'your opponent';
  const lossLine = loss >= 30 ? T(`This gives ${beneficiary} a ${loss >= 200 ? 'much stronger' : 'better'} position.`, 'loss', {to:personOf(other(side)), much:loss >= 200}) : '';
  const bestReply = () => {
    if (!first) return '';
    const link = mention(first, 'reply');
    return T(`${possessive(other(side))} best reply is ${link}.`, 'bestReply', {p:personOf(other(side)), link});
  };
  // `optional` marks a detail that can go when the two lines run out.
  // `filler` is the quality line that only rates the move; `generic` reports when it is all there is.
  let focus, summary, detail = '', optional = false, filler = null, concise = '';
  const finished = after.isGameOver() || draw === 'threefold';
  // Use the actual offered piece, which can be different from the one played.
  const offer = category === 'brilliant' && brilliantOffer?.square && after.get(brilliantOffer.square);
  if (finished) {
    if (after.isCheckmate()) summary = T('Checkmate. The king has no legal escape.', 'mated', {});
    else if (after.isStalemate()) summary = T('Stalemate. No legal moves, and the king is not in check.', 'stalemate', {});
    else if (after.isInsufficientMaterial()) summary = workspace('Draw. Neither side has enough material to checkmate.');
    else if (after.isDrawByFiftyMoves()) summary = workspace('A draw can be claimed under the 50-move rule.');
    else summary = workspace('The same position has occurred three times. A draw can be claimed.');
  } else if (offer && offer.color === side && offer.type === brilliantOffer.type && 'nbrq'.includes(offer.type)) {
    const {square, type, forcedReply, stalemate} = brilliantOffer;
    const piece = PIECES[type];
    const offered = say(side, act(`offer the ${piece} on ${square}`, 'offer', {type, square, check:false}));
    // The paired score is mover-relative. Position scores are White-relative.
    const mate = playedScore ? playedScore.mate > 0 : mateFor(afterScore) === side;
    const cp = playedScore ? playedScore.cp : afterScore?.cp * sign;
    const next = forcedReply && first?.lan === forcedReply && first.to === square ? reply.moves[1] : null;
    const follow = !mate && next && describe(next, first);
    const fork = follow?.tactic?.kind === 'fork';
    concise = offered;
    if (lang) {
      const why = mate && mateFor(afterScore) === side
        ? say(side, Math.abs(afterScore.mate) === 1 ? local('mateNext') : local('mateIn', {n:Math.abs(afterScore.mate)}))
        : fork ? say(side, follow) : word('brilliant');
      summary = !brief && offered.length + 1 + why.length <= (lang.length || LENGTH) ? offered + ' ' + why : offered;
    } else if (mate) {
      summary = say(side, `sacrifice the ${piece} to force mate`);
      concise = `${capital(piece)} sacrifice for mate.`;
    } else if (stalemate) {
      summary = `Taking the ${piece} on ${square} can lead to stalemate.`;
    } else if (fork) {
      const link = mention(next, 'reply', first.lan + ' ' + next.lan, next.san);
      summary = say(side, `sacrifice the ${piece} to set up a fork with ${link}`);
      concise = `${capital(piece)} sacrifice for a fork.`;
    } else {
      const outcome = cp >= 300 ? 'a winning position' : cp >= 100 ? 'the advantage'
        : Math.abs(cp) < 100 ? 'the game level' : null;
      summary = outcome ? `${offered.slice(0, -1)} and ${knownViewer ? 'keep' : 'keeps'} ${outcome}.` : offered;
    }
  } else if (weak && first?.san.includes('#')) {
    const link = mention(first, 'reply');
    summary = T(`${allows(link)}, checkmate.`, 'allowsMate', {link, reply:theirs});
    detail = stopsMate() ? T(`${betterLead} ${betterLink}, stopping the mate.`, 'betterStopsMate', {link:betterLink, theirs}) : '';
  } else if (weak && mateFor(afterScore) && mateFor(afterScore) !== side) {
    const alreadyFacingMate = mateFor(beforeScore) && mateFor(beforeScore) !== side;
    const distance = Math.abs(afterScore.mate);
    summary = alreadyFacingMate ? T(`${player} ${knownViewer ? 'are' : 'is'} still facing a forced mate.`, 'facingMate', {p:personOf(side)})
      : theirs ? T(`You now have a forced mate in ${distance}.`, 'haveMate', {n:distance})
      : T(`This allows mate in ${distance} for ${beneficiary}.`, 'allowsMateIn', {n:distance, to:personOf(other(side))});
    // The mate distance says enough; the mating moves are not spelled out.
    detail = tactical; optional = true;
  } else if (weak && mateFor(beforeScore) === side && !Number.isFinite(afterScore?.mate)) {
    summary = say(side, act('let a forced mate slip away', 'slipMate'));
    detail = tactical; optional = true;
  } else if (category === 'miss' && betterReason) {
    // A miss is about the chance that was passed up, so lead with it.
    const link = mention(better.moves[0], 'alternative'), ing = lang && betterReason.ing;
    summary = knownViewer ? T(`${player} missed ${link}, ${betterReason.ing}.`, 'missed', {p:personOf(side), link, ing})
      : T(`This misses ${link}, ${betterReason.ing}.`, 'misses', {link, ing});
  } else if (weak && first?.promotion) {
    const link = mention(first, 'reply', first.lan, moveLabel(first, {promotion:null}));
    summary = T(`${allows(link)}, promoting to a ${PIECES[first.promotion]}.`, 'allowsPromotion', {link, reply:theirs, type:first.promotion});
    detail = answered; optional = true;
  } else if (replyInfo) {
    const info = replyInfo, link = mention(first, 'reply'), capture = info.capture;
    const lost = capture && {type:capture.type, color:side};
    const plainCheck = !capture && !info.tactic && info.check === 'direct';
    const leftAlone = capture?.loose && played && played.to !== capture.square
      && before.get(capture.square)?.type === capture.type && defended(before, capture.square, side);
    // A loose piece is the whole story when nothing else happens with the capture.
    const bare = capture?.loose && !info.tactic && !info.check;
    if (bare && played?.to === capture.square) summary = say(side, act(`hang ${pieceName(lost)} to ${link}`, 'hang', {piece:ref(lost), link}));
    else if (bare && leftAlone) summary = say(side, act(`leave ${pieceName(lost)} hanging to ${link}`, 'leaveHanging', {piece:ref(lost), link}));
    else summary = plainCheck ? T(`${allows(link)}, putting ${whose(side)} king in check.`, 'allowsCheck', {link, reply:theirs, king:ref({type:'k', color:side})})
      : T(`${allows(link)}, ${info.ing}.`, 'allows', {link, reply:theirs, ing:lang && info.ing});
    // Keep an immediate tactic first. If there's room, say what it cost.
    detail = lostLead ? swing(beforeScore, afterScore, side, true)
      : answered || (bare ? '' : consequence(info, played, before, player, mention));
    optional = lostLead || Boolean(answered);
    // Keep the playable move and the two targets even in a narrow panel.
    if (!lang) {
      const tactic = info.tactic;
      const target = piece => `${whose(piece.color)} ${PIECES[piece.type]}`;
      if (tactic?.kind === 'fork') {
        const [a, b] = tactic.targets;
        const pair = a.type === b.type ? `${target(a)}s on ${a.square} and ${b.square}` : `${target(a)} and ${PIECES[b.type]}`;
        concise = `${link} forks ${pair}.`;
      } else if (tactic?.kind === 'pin') concise = `${link} pins ${target(tactic.front)} to ${target(tactic.back)}.`;
      else if (tactic?.kind === 'skewer') concise = `${link} skewers ${target(tactic.front)} and ${PIECES[tactic.back.type]}.`;
      else if (info.check === 'double') concise = `${link} gives double check.`;
      else if (info.check === 'discovered') concise = `${link} uncovers check from ${pieceName(info.revealed)}.`;
      else if (bare) concise = `${link} wins ${target(lost)}.`;
    }
  } else if (lostLead) {
    const pawn = betterQuiet?.attackedPawn;
    detail = !lang && pawn ? `${betterLink} would attack ${whose(pawn.color)} undefended pawn.` : reasoned;
    summary = swing(beforeScore, afterScore, side, Boolean(detail));
    optional = true;
  } else if (weak && played && weakness(played)) {
    summary = say(side, weakness(played));
    detail = reasoned; optional = true;
  } else if (weak && betterReason) {
    summary = betterWhy;
  } else if (weak && first && quietPurpose(first)?.strong) {
    // What the strongest reply achieves, when the move allowed nothing sharper.
    const link = mention(first, 'reply'), ing = quietPurpose(first).ing;
    summary = T(`${allows(link)}, ${ing}.`, 'allows', {link, reply:theirs, ing});
    detail = reasoned; optional = true;
  } else if (weak && betterQuiet) {
    // Keep the turning point even if there's only room for one sentence.
    const moved = !leftAdvantage && swing(beforeScore, afterScore, side);
    summary = moved || betterWhy;
    if (moved) { detail = betterWhy; optional = true; }
  } else if (weak) {
    // Small fluctuations around equality don't warrant an evaluation verdict.
    const close = earlierScores.length >= 2 && [...earlierScores.slice(-2), beforeScore, afterScore]
      .every(score => Number.isFinite(score?.cp) && Math.abs(score.cp) <= 50);
    summary = (!leftAdvantage && !close && (swing(beforeScore, afterScore, side) || lossLine))
      || betterLine || T('A stronger move was available.', 'stronger', {});
    // The board's arrow already shows a better move that has no reason to give.
    detail = better ? '' : bestReply();
  } else {
    // Short, varied lines for moves that need no comment beyond their quality.
    const top = mine ? ["You found Stockfish's top move.", 'Exactly what Stockfish would play.', "Spot on: the engine's first choice.", "Stockfish's first choice in this position."]
      : theirs ? ["They found Stockfish's top move.", 'Exactly what Stockfish would play.', "The engine's first choice here.", "Stockfish's first choice in this position."]
      : ["Stockfish's first choice in this position.", 'Exactly what Stockfish would play.', "The engine's top move here."];
    const book = ['A well-known opening move.', 'Standard opening theory.', 'A main-line opening move.', 'Known opening theory here.'];
    summary = {
      brilliant:'A sacrifice that Stockfish rates as sound.',
      great:mine ? 'A strong reply that punishes their mistake.' : theirs ? 'A strong reply that punishes your mistake.' : 'A strong response to the previous mistake.',
      best:pick(top),
      excellent:pick(['A precise move that keeps the position on track.', 'Nearly as strong as the top engine move.', "Close to the engine's first choice."]),
      good:pick(['A playable move, with a stronger option available.', 'Playable, though there was a stronger option.']),
      book:pick(book),
    }[category] || (reply.moves.length ? 'Explore the available engine continuation.' : 'Waiting for analysis of this move.');
    if (lang) {
      const quality = lang.m[category] && word(category, {p:mine ? 'you' : theirs ? 'they' : null});
      summary = Array.isArray(quality) ? pick(quality) : quality || word(reply.moves.length ? 'explore' : 'waiting');
    }
    filler = summary;
    if (category && played) {
      const piece = PIECES[played.promotion || played.piece], moved = after.get(played.to);
      const sacrifice = category === 'brilliant' && moved.type !== 'k' && !safe(after, played.to);
      const withCheck = after.inCheck() ? ', with check' : '';
      const offered = !sacrifice ? ''
        : played.captured && VALUES[played.captured] < VALUES[moved.type]
          ? say(side, act(`give up the ${piece} for a ${PIECES[played.captured]}${withCheck}`, 'giveUp', {type:played.promotion || played.piece, captured:played.captured, check:Boolean(withCheck)}))
          : say(side, act(`offer the ${piece} on ${played.to}${withCheck}`, 'offer', {type:played.promotion || played.piece, square:played.to, check:Boolean(withCheck)}));
      // A sacrificed piece can be taken, so it has no fork or pin to describe.
      const info = sacrifice ? null : played.promotion ? (lang ? local('promote', {type:played.promotion}) : {base:`promote to a ${piece}`})
        : describe(played, prior, held([played, ...reply.moves], side, 1));
      const distance = Math.abs(afterScore?.mate);
      const mateText = mateFor(afterScore) === side ? say(side, distance === 1 ? act('force mate next move', 'mateNext')
        : act(`force mate in ${distance}`, 'mateIn', {n:distance})) : '';
      // Answering a check: the only move, a king step, or a block.
      const escape = !before.inCheck() || played.captured ? null
        : before.moves().length === 1 ? T('The only legal move.', 'onlyMove', {})
        : say(side, played.piece === 'k' ? act('step out of check', 'stepOut') : act('block the check', 'blockCheck'));
      // A plain recapture sometimes reads as just that.
      const plainRecapture = !voice && info?.capture?.recapture && !info.tactic && !info.check && !info.winning && seed % 2
        ? T(`A straightforward recapture of the ${PIECES[info.capture.type]}.`, 'plainRecapture', {type:info.capture.type}) : null;
      const quiet = !info && !escape ? quietPurpose(played) : null;
      // Coach play compares the two moves by their board facts, independently
      // of the speaker's phrasing and the selected explanation language.
      if (category === 'played') focus = {
        piece, tactic:info?.tactic?.kind, target:info?.tactic?.target?.square, mateSquare:info?.tactic?.square,
        winning:info?.winning || info?.capture?.loose,
        quiet:quiet?.id, strong:quiet?.strong, attackedPawn:quiet?.attackedPawn?.square,
        defendedSquare:quiet?.defendedSquare, escape:!!escape,
      };
      // A quiet answer to a check is that answer, not the exchange around it.
      const purpose = mateText || offered || escape || plainRecapture || (info ? say(side, info) : quiet ? say(side, quiet) : '');
      // A good or excellent move names the move Stockfish preferred; a best move
      // names what it prepares from the engine's own line. Book moves need neither.
      const preferred = category !== 'book' && alternative.moves[0] && alternative.moves[0].san !== played.san ? alternative.moves[0] : null;
      // The preferred move is named only with what it does.
      const why = preferred && (category === 'good' || category === 'excellent') && (() => {
        const fact = describe(preferred, prior, held(alternative.moves, side, 1));
        return fact && !fact.trade ? fact.ing : quietPurpose(preferred)?.ing;
      })();
      if (purpose) {
        summary = purpose;
        if (category === 'good' && why) {
          const link = mention(preferred, 'alternative');
          detail = T(`${link} was stronger, ${why}.`, 'wasStronger', {link, ing:why}); optional = true;
        }
      } else if (category === 'good' && why) {
        const link = mention(preferred, 'alternative');
        summary = T(`Solid, but ${link} was stronger, ${why}.`, 'solid', {link, ing:why});
      } else if (category === 'excellent' && why) {
        const link = mention(preferred, 'alternative');
        summary = T(`Stockfish slightly preferred ${link}, ${why}.`, 'preferred', {link, ing:why});
      } else if (category === 'best' || category === 'great' || category === 'excellent') {
        const follow = reply.moves[1];
        // Only a follow-up with force is worth announcing; a retreat or a
        // development move is not what the move prepared.
        const plan = follow && (() => {
          const fact = describe(follow, reply.moves[0]);
          if (fact?.tactic && fact.tactic.kind !== 'attack' || fact?.winning) return fact.ing;
          const purpose = quietPurpose(follow);
          return purpose?.strong ? purpose.ing : null;
        })();
        if (plan) {
          const link = mention(follow, 'reply', reply.uci.split(' ').slice(0, 2).join(' '));
          summary = say(side, act(`prepare ${link}, ${plan}`, 'prepare', {link, ing:plan}));
        }
      }
    }
  }
  // The summary always stands alone when the extra reason won't fit.
  const visible = text => text.replace(/(\d+)/g, (_, i) => references[+i].text).length;
  if (detail && optional && visible(summary) + 1 + visible(detail) > (lang?.length || LENGTH)) detail = '';
  const generic = filler !== null && summary === filler && !detail;
  // A right-to-left language keeps each sentence's direction inside the left-to-right panel.
  if (lang?.wrap) { summary = summary && lang.wrap(summary); detail = detail && lang.wrap(detail); concise = concise && lang.wrap(concise); }
  const summaryParts = prose(summary), detailParts = prose(detail);
  const shorter = [];
  if (detail) shorter.push(summaryParts);
  if (concise && visible(concise) < visible(summary)) shorter.push(prose(concise));
  return {
    summary: summaryParts.map(part => part.text).join(''), detail: detailParts.map(part => part.text).join(''),
    summaryParts, detailParts, shorter, played: played ? reference(played, 'played') : null,
    generic, ...(focus && {focus}),
    evaluation: previous && current ? `${previous} → ${current}` : null,
    reply: !finished && reply.moves.length ? {san:reply.san, uci:reply.uci, text:reply.moves.map(move => moveLabel(move)).join(' → ')} : null,
    alternative: better ? {san:better.san, uci:better.uci, move:better.moves[0].san,
      moveText:moveLabel(better.moves[0]), text:better.moves.map(move => moveLabel(move)).join(' → ')} : null,
    threat: weak && first && !finished
      && (mateFor(afterScore) !== other(side) || matingLine(reply, other(side), afterScore.mate))
      ? {san:first.san, text:moveLabel(first), uci:reply.uci.split(' ')[0]} : null,
  };
}
