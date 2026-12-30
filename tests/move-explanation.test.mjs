import test from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../lib/chess.js';
import {explainMove, explanationPv} from '../lib/move-explanation.js';
import {app, loadGame} from './helpers/app.mjs';
import {loadLanguage} from '../lib/i18n/index.js';

function position(pgn, played) {
  const board = new Chess(); board.loadPgn(pgn);
  const beforeFen = board.fen(); board.move(played);
  return {beforeFen, afterFen:board.fen(), category:'blunder'};
}
// The same, with the game's earlier positions as the review supplies them.
function game(pgn, played) {
  const board = new Chess(); board.loadPgn(pgn);
  const replay = new Chess(), earlierFens = [];
  for (const move of board.history()) { earlierFens.push(replay.fen()); replay.move(move); }
  return {...position(pgn, played), earlierFens};
}

test('explains an immediate mating consequence with a legal, playable alternative', () => {
  const result = explainMove({...position('1. f3 e5', 'g4'),
    beforeScore:{cp:-30}, afterScore:{mate:-1}, beforePv:'g2g3 d7d5', afterPv:'d8h4'});
  assert.equal(result.summary, 'This allows Queen h4, checkmate.');
  assert.equal(result.detail, 'Better was Pawn g3, stopping the mate.');
  assert.equal(result.threat.uci, 'd8h4');
  assert.equal(result.reply.san, '2… Qh4#');
  assert.equal(result.alternative.move, 'g3');
  assert.equal(result.evaluation, '-0.3 → mate for Black');
});

test('uses the correct perspective when Black allows mate or loses evaluation', () => {
  const mate = explainMove({...position('1. e4 f6 2. d4', 'g5'),
    beforeScore:{cp:50}, afterScore:{mate:1}, afterPv:'d1h5'});
  assert.equal(mate.summary, 'This allows Queen h5, checkmate.');
  assert.equal(mate.threat.uci, 'd1h5');
  const cp = explainMove({...position('1. e4', 'e5'), beforeScore:{cp:20}, afterScore:{cp:220}});
  assert.equal(cp.summary, 'The game was level; now White is better.');
});

test('evaluation losses and alternatives distinguish your move from your opponent’s for either color', () => {
  for (const side of ['w', 'b']) {
    const input = side === 'w' ? {...position('', 'e4'), beforePv:'a2a3'}
      : {...position('1. e4', 'e5'), beforePv:'c7c5'};
    const direction = side === 'w' ? -1 : 1, rival = side === 'w' ? 'Black' : 'White';
    // White's a3 has no purpose to name; Black's c5 fights for d4.
    const reason = side === 'w' ? 'Pawn a3.' : 'Pawn c5, fighting for d4.';
    for (const loss of [50, 250]) {
      const evidence = {...input, beforeScore:{cp:0}, afterScore:{cp:direction * loss}};
      const own = explainMove({...evidence, viewerSide:side});
      const enemy = explainMove({...evidence, viewerSide:side === 'w' ? 'b' : 'w'});
      const neutral = explainMove(evidence);
      if (loss >= 200) {
        // Crossing from level to better is said in words.
        assert.equal(own.summary, 'The game was level; now your opponent is better.');
        assert.equal(enemy.summary, 'The game was level; now you are better.');
        assert.equal(neutral.summary, `The game was level; now ${rival} is better.`);
        assert.equal(own.detail, side === 'w' ? '' : 'Better was ' + reason);
        assert.equal(enemy.detail, side === 'w' ? '' : 'Their best was ' + reason);
      } else if (side === 'w') {
        assert.equal(own.summary, 'This gives your opponent a better position.');
        assert.equal(enemy.summary, 'This gives you a better position.');
        assert.equal(neutral.summary, `This gives ${rival} a better position.`);
        // A better move with nothing to say for it is left to the board's arrow.
        assert.equal(own.detail, '');
        assert.equal(enemy.detail, '');
      } else {
        assert.equal(own.summary, 'Better was ' + reason);
        assert.equal(enemy.summary, 'Their best was ' + reason);
        assert.equal(neutral.summary, 'Better was ' + reason);
      }
      // The other player's better move is "theirs".
      assert.ok(!/Their/.test(own.summary + own.detail));
      assert.deepEqual(enemy.detailParts.filter(part=>part.move), own.detailParts.filter(part=>part.move));
      assert.deepEqual(enemy.alternative, own.alternative);
      assert.deepEqual(enemy.evaluation, own.evaluation);
      assert.doesNotMatch(neutral.summary + neutral.detail, /you|opponent|their/i);
    }
  }
});

test('reply tactics, best replies, missed chances and sound moves use the viewer’s identity', () => {
  const tactic = {...position('1. e4 e5 2. Nf3 d6 3. d4', 'Nc6'), category:'inacc', afterPv:'f1b5'};
  assert.match(explainMove({...tactic, viewerSide:'w'}).summary, /^You can reply Bishop b5, pinning/);
  assert.equal(explainMove({...tactic, viewerSide:'b'}).summary, 'This allows Bishop b5, pinning your knight on c6 to your king.');
  const quiet = {...position('1. e4', 'e5'), afterPv:'g1f3'};
  assert.equal(explainMove({...quiet, viewerSide:'w'}).detail, 'Your best reply is Knight f3.');
  assert.equal(explainMove({...quiet, viewerSide:'b'}).detail, 'Their best reply is Knight f3.');
  const miss = fromFen('r3k3/8/8/8/1n6/8/8/R3K3 b Qq - 0 1', 'Ke7',
    {category:'miss', beforePv:'b4c2', viewerSide:'w'});
  assert.equal(miss.summary, 'They missed Knight c2, forking your king and your rook on a1.');
  const fork = fromFen('r3k3/8/8/8/1n6/8/8/R3K3 b Qq - 0 1', 'Nc2+', {category:'best', viewerSide:'w'});
  assert.equal(fork.summary, 'They fork your king and your rook on a1.');
});

test('forced mate explanations identify who benefits and address the correct player', () => {
  const evidence = {...position('1. f3 e5', 'g4'), beforeScore:{cp:0}, afterScore:{mate:-3}};
  assert.equal(explainMove({...evidence, viewerSide:'w'}).summary, 'This allows mate in 3 for your opponent.');
  assert.equal(explainMove({...evidence, viewerSide:'b'}).summary, 'You now have a forced mate in 3.');
  const continuing = {...evidence, beforeScore:{mate:-4}};
  assert.equal(explainMove({...continuing, viewerSide:'w'}).summary, 'You are still facing a forced mate.');
  assert.equal(explainMove({...continuing, viewerSide:'b'}).summary, 'They are still facing a forced mate.');
});

test('rendered explanations follow the known player independently of board orientation and review mode', t => {
  const a = app(t), S = loadGame(a, '1. e4 e5');
  a.call('computeDerived');
  S.idx=2; S.classif[2]='inacc'; S.evals[1]={cp:0}; S.evals[2]={cp:50};
  S.bests[1]={pv:'c7c5'}; S.bests[2]=null;
  S.settings.coachEngineReplies=true;
  S.playerKnown=true; S.meSide='w';
  for (const mode of ['normal', 'dopamine']) {
    S.settings.reviewMode=mode;
    for (const flipped of [false, true]) {
      S.flipped=flipped;
      const body=a.call('renderMoveComment');
      // The heading names only the move; the explanation below says whose it was.
      assert.equal(body.querySelector('.ip-assessment').textContent, 'e5 is an inaccuracy.');
      assert.equal(body.querySelector('.ip-text').textContent, 'Their best was Pawn c5, fighting for d4.');
      assert.match(body.textContent, /Their best was Pawn c5/);
    }
  }
  S.meSide='b';
  const own=a.call('renderMoveComment');
  assert.equal(own.querySelector('.ip-assessment').textContent, 'e5 is an inaccuracy.');
  assert.equal(own.querySelector('.ip-text').textContent, 'Better was Pawn c5, fighting for d4.');
  S.playerKnown=false;
  const spectator=a.call('renderMoveComment');
  assert.equal(spectator.querySelector('.ip-assessment').textContent, 'e5 is an inaccuracy.');
  assert.equal(spectator.querySelector('.ip-text').textContent, 'Better was Pawn c5, fighting for d4.');
});

test('the starting hint is typed in the interface language when stepping back to it', async t => {
  const a = app(t), S = loadGame(a, '1. e4 e5');
  a.call('computeDerived');
  await loadLanguage('da');
  a.call('applyUiLanguage', 'da');
  t.after(() => a.call('applyUiLanguage', 'en'));
  for (const replies of [false, true]) {
    S.settings.coachEngineReplies = replies;
    S.idx = 1; a.call('renderMoveComment');
    S.idx = 0;
    // Typing starts synchronously: its first characters must already be Danish ("Brug …").
    assert.match(a.call('renderMoveComment').querySelector('.ip-text').textContent, /^Br/);
  }
});

test('describes en passant at the captured pawn’s square and does not call an even trade a material win', () => {
  const ep = explainMove({...position('1. e4 a6 2. e5', 'd5'), afterPv:'e5d6'});
  assert.match(ep.summary, /pawn on d5/);
  // Taking back the pawn is an even trade, so it is not offered as the punishment.
  const trade = explainMove({...position('1. e4 d5', 'exd5'), afterPv:'d8d5 b1c3 d5d8'});
  assert.equal(trade.summary, 'A stronger move was available.');
  assert.doesNotMatch(trade.summary + trade.detail, /win|undefended|capturing/);
});

test('rejects illegal PV moves and invalid positions without inventing tactics', () => {
  const result = explainMove({...position('1. e4', 'e5'),
    beforeScore:{cp:20}, afterScore:{cp:70}, afterPv:'a1a8 d8h4'});
  assert.equal(result.reply, null);
  assert.doesNotMatch(result.summary + result.detail, /captures|checkmate|rook|queen/);
  assert.equal(explainMove({beforeFen:'invalid',afterFen:'invalid'}), null);
});

test('missing analysis does not claim that a continuation is displayed', () => {
  const result = explainMove({...position('1. e4', 'e5'), category:null});
  assert.equal(result.summary, 'Waiting for analysis of this move.');
  assert.equal(result.reply, null);
});

test('explains a checking reply without inventing a forced mate', () => {
  const result = explainMove({...position('1. f3 e5', 'e3'), afterPv:'d8h4'});
  assert.equal(result.summary, 'This allows Queen h4, putting the king in check.');
  assert.doesNotMatch(result.summary + result.detail, /mate|wins/);
});

test('describes promotion and underpromotion without promising the new piece survives', () => {
  const before=new Chess('4k3/8/8/8/8/8/p7/4K2R w - - 0 1'), beforeFen=before.fen();
  before.move('Rh2');
  const inputs={beforeFen,afterFen:before.fen(),category:'blunder'};
  assert.equal(explainMove({...inputs,afterPv:'a2a1q'}).summary, 'This allows Pawn a1, promoting to a queen.');
  const knight = explainMove({...inputs,afterPv:'a2a1n'});
  assert.equal(knight.summary, 'This allows Pawn a1, promoting to a knight.');
  assert.equal(knight.summaryParts.find(part => part.move).move.uci, 'a2a1n');
  assert.equal(knight.reply.text, 'Pawn a1 (knight)');
});

function fromFen(fen, played, extra) {
  const board = new Chess(fen), beforeFen = board.fen(); board.move(played);
  return explainMove({beforeFen, afterFen:board.fen(), ...extra});
}

test('omit obvious piece locations but keep control squares and distinguish promoted queens', () => {
  const view = {category:'best', viewerSide:'w'};
  const capture = fromFen('4k3/p7/8/8/8/4b3/5P2/4K3 b - - 0 1', 'Bxf2+', view);
  assert.equal(capture.summary, 'They capture your pawn with check.');
  assert.equal(capture.played.text, 'Bishop takes f2');
  const attack = fromFen('4k3/8/8/8/8/7q/4N3/4K3 w - - 0 1', 'Nf4', view);
  assert.equal(attack.summary, 'You attack their queen, gaining time.');
  const twoQueens = fromFen('4k3/8/8/8/8/7q/q3N3/4K3 w - - 0 1', 'Nf4', view);
  assert.equal(twoQueens.summary, 'You attack their queen on h3, gaining time.');
  assert.equal(explainMove({...position('', 'Nf3'), ...view}).summary, 'You develop the knight, controlling d4 and e5.');
});

test('a pinned pawn cannot fork two rooks even when another piece protects it', () => {
  const pinned = fromFen('4r1k1/8/8/8/3r1r2/8/3BP3/4K3 b - - 0 1', 'Kh8',
    {category:'mistake', afterPv:'e2e3'});
  assert.doesNotMatch(pinned.summary + pinned.detail, /fork|both pieces|control of/);
  const free = fromFen('r5k1/8/8/8/3r1r2/8/3BP3/4K3 b - - 0 1', 'Kh8',
    {category:'mistake', afterPv:'e2e3'});
  assert.match(free.summary, /forking the rook on d4 and the rook on f4/);
});

test('an alternative that still allows a different immediate mate is not a defense', () => {
  const fen = 'r2r3k/8/8/8/2B5/8/5PPP/6K1 w - - 0 1';
  const result = fromFen(fen, 'Be6', {category:'blunder', beforePv:'c4d5', afterPv:'d8d1'});
  assert.match(result.summary, /checkmate/);
  assert.equal(result.detail, '', 'Bd5 blocks Rd1 but Ra1 still mates');
});

test('draws explain the result instead of praising material or offering a reply', () => {
  const bare = fromFen('4k3/8/8/8/8/8/4n3/4K3 w - - 0 1', 'Kxe2', {category:'best', afterPv:'e8f7'});
  assert.match(bare.summary, /Neither side has enough material/);
  assert.equal(bare.reply, null);
  const fifty = fromFen('r5k1/8/8/8/8/8/8/1R3RK1 w - - 99 55', 'Rb2', {category:'mistake', afterPv:'a8a2'});
  assert.match(fifty.summary, /50-move rule/);
  assert.equal(fifty.threat, null);
});

test('a passed pawn advances toward the last rank without promoting early', () => {
  const push = fromFen('6k1/8/8/8/4P3/8/8/6K1 w - - 0 1', 'e5', {category:'best'});
  assert.equal(push.summary, 'White advances the passed pawn to e5.');
});

test('names forks allowed by the reply, including pawn forks and forks with check', () => {
  const knight = fromFen('r3k3/8/8/8/1n6/8/7P/R3K3 w Qq - 0 1', 'h3',
    {category:'blunder', beforeScore:{cp:0}, afterScore:{cp:-500}, afterPv:'b4c2 e1d2 c2a1'});
  assert.equal(knight.summary, 'This allows Knight c2, forking the king and the rook on a1.');
  assert.equal(knight.detail, 'The check must be answered first, leaving the rook on a1 exposed.');
  const pawn = fromFen('4k3/8/8/2n1b3/8/8/3P4/3QK3 b - - 0 1', 'Kd7', {category:'mistake', afterPv:'d2d4'});
  assert.equal(pawn.summary, 'This allows Pawn d4, forking the knight on c5 and the bishop on e5.');
  assert.equal(pawn.detail, "Black can't move both pieces at once.");
});

test('a forking piece that can simply be taken is not called a fork', () => {
  // After Ra2 the rook guards c2, so Nc2+ is only a check.
  const result = fromFen('r3k3/8/8/8/1n6/8/8/R3K3 w Qq - 0 1', 'Ra2', {category:'blunder', afterPv:'b4c2'});
  assert.equal(result.summary, 'This allows Knight c2, putting the king in check.');
});

test('names absolute and relative pins and skewers', () => {
  const pin = explainMove({...position('1. e4 e5 2. Nf3 d6 3. d4', 'Nc6'), category:'inacc', afterPv:'f1b5'});
  assert.equal(pin.summary, 'This allows Bishop b5, pinning the knight on c6 to the king.');
  assert.equal(pin.detail, "The pinned knight can't move away without exposing the king.");
  const relative = explainMove({...position('1. d4 d5 2. c4 e6 3. Nc3', 'Nf6'), category:'inacc', afterPv:'c1g5'});
  assert.equal(relative.summary, 'This allows Bishop g5, pinning the knight on f6 to the queen on d8.');
  const skewer = fromFen('K7/8/8/4k3/7r/8/8/R7 b - - 0 1', 'Ke4', {category:'blunder', afterPv:'a1a4 e4e5 a4h4'});
  assert.equal(skewer.summary, 'This allows Rook a4, skewering the king and the rook on h4 behind it.');
  assert.match(skewer.detail, /^Once the king steps aside, the rook on h4 can be taken\./);
});

test('explains loose pieces, removed defenders and captures with a cheaper piece', () => {
  const removed = fromFen('4k3/8/4n3/8/3b4/8/8/3RK3 b - - 0 1', 'Nc5', {category:'blunder', afterPv:'d1d4'});
  // The move that took the last defender away is named as the cause.
  assert.equal(removed.summary, 'Black leaves the bishop hanging to Rook takes d4.');
  assert.equal(removed.detail, '');
  const moved = explainMove({...position('1. e4 e5 2. Nf3 Nc6 3. Bc4', 'Nd4'), afterPv:'f3d4'});
  // Taking back with the e-pawn leaves two pawns on the d-file.
  assert.equal(moved.summary, 'This allows Knight takes d4, capturing the knight, so taking back doubles the pawns.');
  const cheap = explainMove({...position('1. e4 e5 2. Nf3', 'Nc6'), afterPv:'f3e5'});
  assert.match(cheap.summary, /Knight takes e5, capturing the pawn/);
  const pawnTakes = fromFen('4k3/8/8/3n4/4P3/8/8/4K3 b - - 0 1', 'Ke7', {category:'blunder', afterPv:'e4d5'});
  assert.equal(pawnTakes.summary, 'This allows Pawn takes d5, winning the undefended knight.');
  assert.equal(pawnTakes.detail, '');
  // A piece moved to an unguarded square hangs.
  const hung = fromFen('4k3/8/8/4p3/8/5N2/8/4K3 w - - 0 1', 'Nd4', {category:'blunder', viewerSide:'w', afterPv:'e5d4'});
  assert.equal(hung.summary, 'You hang your knight to Pawn takes d4.');
  const theirs = fromFen('4k3/8/8/4p3/8/5N2/8/4K3 w - - 0 1', 'Nd4', {category:'blunder', viewerSide:'b', afterPv:'e5d4'});
  assert.equal(theirs.summary, 'They hang their knight to Pawn takes d4.');
});

test('a capture that also checks mentions both, and discovered and double checks are named', () => {
  const both = explainMove({...position('1. e4 e5 2. Nf3 d6 3. Bc4', 'Be7'), afterPv:'c4f7'});
  assert.equal(both.summary, 'This allows Bishop takes f7, capturing the pawn with check.');
  // Taken back at once, the same capture only loses a bishop, so it is not the punishment.
  const sacrifice = explainMove({...position('1. e4 e5 2. Nf3 d6 3. Bc4', 'Be7'), afterPv:'c4f7 e8f7 b1c3'});
  assert.doesNotMatch(sacrifice.summary, /Bishop takes f7/);
  const discovered = fromFen('r3k3/8/8/8/4N3/8/8/4R1K1 b - - 0 1', 'Ra7', {category:'blunder', afterPv:'e4c5'});
  assert.equal(discovered.summary, 'This allows Knight c5, giving a discovered check.');
  assert.equal(discovered.detail, 'The knight moved out of the way, so the rook on e1 now gives check.');
  const double = fromFen('r3k3/8/8/8/4N3/8/8/4R1K1 b - - 0 1', 'Ra7', {category:'blunder', afterPv:'e4f6'});
  assert.equal(double.summary, 'This allows Knight f6, giving double check.');
});

test('a forced mate names its distance without spelling out the mating moves', () => {
  const inputs = {category:'blunder', beforeScore:{cp:-200}, afterScore:{mate:-2}};
  const shown = fromFen('k2q4/pp6/8/8/8/8/4RPPP/R5K1 w - - 0 1', 'Ra3', {...inputs, afterPv:'d8d1 e2e1 d1e1'});
  assert.equal(shown.summary, 'This allows mate in 2 for Black.');
  assert.equal(shown.detail, '');
  assert.equal(shown.threat.text, 'Queen d1');
  const short = fromFen('k2q4/pp6/8/8/8/8/4RPPP/R5K1 w - - 0 1', 'Ra3', {...inputs, afterPv:'d8d1 e2e1'});
  assert.equal(short.summary, 'This allows mate in 2 for Black.');
  assert.equal(short.detail, '');
  assert.equal(short.threat, null);
  const wrongLength = fromFen('k2q4/pp6/8/8/8/8/4RPPP/R5K1 w - - 0 1', 'Ra3', {...inputs, afterScore:{mate:-3}, afterPv:'d8d1 e2e1 d1e1'});
  assert.equal(wrongLength.summary, 'This allows mate in 3 for Black.');
  assert.equal(wrongLength.detail, '');
  assert.equal(wrongLength.threat, null);
  const lost = fromFen('6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1', 'h3', {category:'blunder', beforeScore:{mate:1}, afterScore:{cp:300}, beforePv:'e1e8'});
  assert.equal(lost.detail, 'Better was Rook e8, delivering checkmate.');
});

test('a miss leads with the tactic that was available, and weak moves name a better tactic', () => {
  const miss = fromFen('r3k3/8/8/8/1n6/8/8/R3K3 b Qq - 0 1', 'Ke7',
    {category:'miss', beforeScore:{cp:-500}, afterScore:{cp:0}, beforePv:'b4c2 e1d2 c2a1'});
  assert.equal(miss.summary, 'This misses Knight c2, forking the king and the rook on a1.');
  assert.equal(miss.detail, '');
  const better = explainMove({...game('1. e4 e5 2. Nf3 Nc6 3. Nxe5', 'a6'),
    beforeScore:{cp:0}, afterScore:{cp:300}, beforePv:'c6e5', afterPv:'d2d4'});
  // The better tactic is the useful part, so it leads.
  assert.equal(better.summary, 'Better was Knight takes e5, winning a knight for a pawn.');
  assert.equal(better.detail, '');
});

test('weak moves without scores still name the strongest reply instead of a vague line', () => {
  const result = explainMove({...position('1. e4', 'e5'), category:'mistake', afterPv:'g1f3'});
  assert.equal(result.summary, 'A stronger move was available.');
  assert.equal(result.detail, "White's best reply is Knight f3.");
});

test('good moves describe what they do on the board', () => {
  const fork = fromFen('r3k3/8/8/8/1n6/8/8/R3K3 b Qq - 0 1', 'Nc2+', {category:'best'});
  assert.equal(fork.summary, 'Black forks the king and the rook on a1.');
  const skewer = fromFen('K7/8/7r/8/5k2/8/8/2B5 w - - 0 1', 'Bd2+', {category:'excellent'});
  assert.equal(skewer.summary, 'White skewers the king and the rook on h6 behind it.');
  const mate = fromFen('6k1/5ppp/8/8/8/8/5PPP/3QR1K1 w - - 0 1', 'Qd7', {category:'best', afterScore:{mate:1}, afterPv:'g8f8 d7e8'});
  assert.equal(mate.summary, 'White forces mate next move.');
  assert.equal(mate.detail, '');
  const book = explainMove({...position('1. e4 e5 2. Nf3', 'Nc6'), category:'book'});
  assert.equal(book.detail, '');
});

test('a brilliant sacrifice names the piece given up', () => {
  const result = explainMove({...position('1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Nxd5', 'Nxf7'),
    category:'brilliant', beforeScore:{cp:30}, afterScore:{cp:60}});
  assert.equal(result.summary, 'White gives up the knight for a pawn.');
  assert.equal(result.detail, '');
});

test('explanation evidence selects the exact top line and handles older results without lines', () => {
  assert.equal(explanationPv({bestmove:'e2e4',lines:[]}), 'e2e4');
  assert.equal(explanationPv({pv:'e2e4 e7e5'}), 'e2e4 e7e5');
  assert.equal(explanationPv({pv:'d2d4',lines:[{multipv:2,pv:'d2d4'}, {multipv:1,bound:'exact',pv:'e2e4'}]}), 'e2e4');
  assert.equal(explanationPv({bound:'upperbound',pv:'e2e4'}), null);
});

test('a mating evaluation is not presented as proof that a separate reply line gives mate', () => {
  const result=explainMove({...position('1. f3 e5','g4'),beforeScore:{cp:-30},afterScore:{mate:-1},afterPv:'d7d6'});
  assert.equal(result.summary,'This allows mate in 1 for Black.');
  assert.equal(result.detail,'');
  assert.equal(result.threat,null);
  assert.equal(result.reply.san,'2… d6');
});

test('a player already facing forced mate is not told this move introduced it', () => {
  const result=explainMove({...position('1. f3 e5','g4'),beforeScore:{mate:-4},afterScore:{mate:-3}});
  assert.equal(result.summary,'White is still facing a forced mate.');
});

test('unsigned mate zero cannot identify the wrong winner', () => {
  const result=explainMove({...position('1. e4 f6 2. d4 g5','Qh5#'),beforeScore:{cp:300},afterScore:{mate:0}});
  assert.match(result.summary,/Checkmate/);
  assert.equal(result.evaluation,null);
});

test('provisional lines cannot reappear through the root result fallback', t => {
  const a = app(t), S = loadGame(a, '1. f3 e5 2. g4 Qh4#');
  S.idx=3; S.classif[3]='mistake'; S.settings.reviewMode='dopamine';
  S.evals[2]={cp:-30}; S.evals[3]={mate:-1};
  S.bests[3]={bestmove:'d8h4',pv:'d8h4',lines:[{multipv:1,bound:'lowerbound',pv:'d8h4'}]};
  const body=a.call('renderMoveComment');
  assert.equal(body.querySelector('.dopamine-line'), null);
  assert.doesNotMatch(body.querySelector('.ip-text').textContent, /Qh4/);
});

test('quiet explanations select a changed, concrete fact for either side', () => {
  const develop=explainMove({...position('1. e4 e5','Nf3'),category:'best'});
  assert.equal(develop.summary,'White develops the knight, attacking the undefended pawn.');
  const black=explainMove({...position('1. e4 e5 2. Nf3','Nc6'),category:'excellent'});
  assert.equal(black.summary,'Black defends the hanging pawn on e5.');
  const opening=explainMove({...position('1. Nf3 Nf6','e3'),category:'best'});
  assert.equal(opening.summary,'White opens a diagonal for the bishop on f1.');
  const castle=explainMove({...position('1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5','O-O'),category:'good'});
  assert.equal(castle.summary,'White castles kingside, bringing the king to safety.');
  const file=fromFen('4k3/7p/8/8/8/8/7P/R3K3 w - - 0 1','Rc1',{category:'best'});
  assert.match(file.summary,/open c-file/);
  const blocked=fromFen('4k3/7p/8/8/2P5/8/7P/R3K3 w - - 0 1','Rc1',{category:'best'});
  assert.doesNotMatch(blocked.summary,/open c-file/);
  const semi=fromFen('4k3/2p4p/8/8/8/8/7P/R3K3 w - - 0 1','Rc1',{category:'best'});
  assert.match(semi.summary,/semi-open c-file/);
  const passer=fromFen('4k3/8/8/8/3P4/8/8/4K3 w - - 0 1','d5',{category:'best'});
  assert.match(passer.summary,/passed pawn/);
  const enemy=fromFen('4k3/2p5/8/8/3P4/8/8/4K3 w - - 0 1','d5',{category:'best'});
  assert.doesNotMatch(enemy.summary,/passed pawn/);
  const connect=fromFen('4k3/4p2p/8/8/8/8/7P/R2Q1RK1 w - - 0 1','Qd2',{category:'best'});
  assert.match(connect.summary,/connects the rooks/);
  const defend=fromFen('4k3/1b6/8/8/4P3/8/5P2/3QK3 w - - 0 1','f3',{category:'best'});
  assert.match(defend.summary,/defends the hanging pawn on e4/);
});

test('weak moves prioritize the reply and name quiet alternatives without praising the bad move', () => {
  const result=explainMove({...position('1. f3 e5','g4'),beforePv:'e2e3',afterPv:'d8h4',afterScore:{mate:-1}});
  assert.match(result.summary,/Queen h4/);
  assert.equal(result.detail,'Better was Pawn e3, stopping the mate.');
  assert.doesNotMatch(result.summary+result.detail,/diagonal|develop/);
  const quiet=explainMove({...position('1. e4 e5','a3'),beforePv:'g1f3',category:'inacc'});
  assert.equal(quiet.summary,'Better was Knight f3, developing with an attack on the undefended pawn.');
  assert.equal(quiet.detail,'');
  // A matching played move is never offered as its own improvement.
  const same=explainMove({...position('1. e4 e5','Nf3'),beforePv:'g1f3',category:'inacc'});
  assert.equal(same.alternative,null);
});

test('Dopamine explanations and exploration are opt-in and leave scores and Normal commentary intact', async t => {
  const a = app(t), S = loadGame(a, '1. f3 e5 2. g4 Qh4#');
  a.call('computeDerived'); S.idx = 3; S.classif[3] = 'mistake';
  S.evals[2] = {cp:-30}; S.evals[3] = {mate:-1};
  S.bests[2] = {bestmove:'g2g3',score:{cp:-30},lines:[{multipv:1,score:{cp:-30},pv:'g2g3 d7d5'}]};
  S.bests[3] = {bestmove:'d8h4',score:{mate:1},lines:[{multipv:1,score:{mate:1},pv:'d8h4'}]};
  a.call('buildUI'); a.call('renderAll');
  assert.equal(a.call('renderMoveComment').querySelector('.dopamine-line'), null);
  const scores = JSON.stringify([S.evals,S.moveGrades,S.classif]);
  await a.call('setSetting','reviewMode','dopamine');
  const body = a.call('renderMoveComment');
  assert.equal(body.dataset.moveCategory, 'mistake');
  assert.equal(body.hasAttribute('data-category'), false);
  assert.equal(body.querySelector('.ip-text').textContent, 'This allows Queen h4, checkmate.');
  assert.equal(body.querySelectorAll('.dopamine-line').length, 2);
  assert.doesNotMatch(body.textContent,/Qh4#|Better: g3/);
  let explored;
  a.replace('playLine', pv => {explored = {pv,idx:S.idx};});
  body.querySelectorAll('.dopamine-line')[1].click();
  assert.deepEqual(explored, {pv:'g2g3 d7d5',idx:2});
  assert.equal(JSON.stringify([S.evals,S.moveGrades,S.classif]), scores);
  await a.call('setSetting','reviewMode','normal'); S.idx = 3;
  const normal = a.call('renderMoveComment');
  assert.equal(normal.querySelector('.dopamine-line'), null);
  assert.equal(normal.querySelector('.ip-move').textContent, 'g4');
  assert.equal(S.settings.boardTheme, 'maple');
});

test('readable move mentions retain legal prefixes and never turn board squares into links', () => {
  const shown=fromFen('6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1','h3',
    {category:'blunder',beforeScore:{mate:1},afterScore:{cp:300},beforePv:'e1e8'});
  assert.deepEqual(shown.detailParts.filter(part=>part.move).map(part=>[part.text,part.move.uci,part.move.plyOffset]),[
    ['Rook e8','e1e8',-1],
  ]);
  assert.ok(shown.detailParts.filter(part=>part.move).every(part=>part.move.category==='best'));
  const pin=explainMove({...position('1. e4 e5 2. Nf3 d6 3. d4','Nc6'),category:'inacc',afterPv:'f1b5'});
  assert.deepEqual(pin.summaryParts.filter(part=>part.move).map(part=>part.text),['Bishop b5']);
  assert.match(pin.summary,/knight on c6/);
  const castle=explainMove({...position('1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5','O-O'),category:'good'});
  assert.equal(castle.played.text,'Castle kingside');
  assert.equal(castle.played.uci,'e1g1');
  assert.equal(castle.played.category,'good');
  assert.equal(castle.played.origin,'played');
  const ep=explainMove({...position('1. e4 a6 2. e5','d5'),afterPv:'e5d6'});
  assert.equal(ep.summaryParts.find(part=>part.move).text,'Pawn takes d6');
  assert.match(ep.summary,/pawn on d5/);
});

test('a recapture is a trade, not a capture of an undefended piece', () => {
  // Bishop takes knight, pawn takes back: the bishop on c6 had no defender, but nothing was won.
  const pawn = explainMove({...game('1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Bxc6', 'dxc6'), category:'best', afterPv:'b1c3 f7f6'});
  assert.equal(pawn.summary, 'Black recaptures the bishop, accepting doubled pawns.');
  const queen = explainMove({...game('1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3', 'Qxf3'), category:'best', afterPv:'d6e5 f3b3'});
  assert.equal(queen.summary, 'White recaptures the bishop.');
  // A pawn won back two moves later is not called undefended either: it is won back.
  const later = explainMove({...game('1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3', 'dxe5'), category:'best', afterPv:'f3b3 f8c5'});
  assert.equal(later.summary, 'Black wins back a pawn.');
});

test('a reply is named by the material it wins once the exchange settles', () => {
  const trap = explainMove({...game('1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. Bg5 Nbd7 5. cxd5 exd5', 'Nxd5'),
    category:'blunder', viewerSide:'w', beforeScore:{cp:30}, afterScore:{cp:-350}, beforePv:'e2e3',
    afterPv:'f6d5 g5d8 f8b4 d1d2 b4d2 e1d2 e8d8 e2e4'});
  assert.equal(trap.summary, 'This allows Knight takes d5, winning a knight for a pawn.');
  // Supporting d4 does not answer the tactic, so e3 is left to the board's arrow.
  assert.equal(trap.detail, '');
  // Counted from where the exchange began, the queen recaptured on d2 is not a queen won.
  const back = explainMove({...game('1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. Bg5 Nbd7 5. cxd5 exd5 6. Nxd5 Nxd5 7. Bxd8 Bb4+ 8. Qd2', 'Bxd2+'),
    category:'best', afterPv:'e1d2 e8d8 e2e4'});
  assert.equal(back.summary, 'Black captures the queen with a bishop, giving check.');
  const knight = explainMove({...game('1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. d3 Be7 5. O-O O-O 6. Re1 d6 7. c3 Be6 8. Bxe6 fxe6 9. Ng5 Qd7', 'Nxe6'),
    category:'blunder', afterPv:'d7e6 d1b3 e6b3 a2b3'});
  assert.equal(knight.summary, 'This allows Queen takes e6, winning a knight for a pawn.');
});

test('a piece taken while the other side takes one back is not called undefended', () => {
  // After h3 the rook takes the bishop on f4, but the knight on g4 falls in return.
  const result = explainMove({...game('1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. d3 Be7 5. O-O O-O 6. Re1 d6 7. c3 Be6 8. Bxe6 fxe6 9. Ng5 Qd7 10. Nxe6 Qxe6 11. f4 exf4 12. Bxf4 Ng4', 'h3'),
    category:'inacc', afterPv:'f8f4 h3g4 e7h4 e1e2'});
  assert.doesNotMatch(result.summary + result.detail, /undefended|winning/);
});

test('an even trade the reply offers falls back to the better move', () => {
  const result = explainMove({...game('1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. d3 Nf6', 'Be3'),
    category:'inacc', beforeScore:{cp:30}, afterScore:{cp:-20}, beforePv:'c2c3', afterPv:'c5e3 f2e3'});
  assert.equal(result.summary, 'Better was Pawn c3, fighting for d4.');
  assert.equal(result.detail, '');
});

test('a move out of attack says what it escaped', () => {
  const result = explainMove({...game('1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 6. Be3 e5', 'Nb3'), category:'best'});
  assert.equal(result.summary, 'White saves the knight from the pawn.');
});

test('names trapped pieces, discovered attacks and new mate threats', () => {
  const trap = fromFen('6k1/6p1/7p/8/7B/6P1/8/6K1 b - - 0 1', 'g5', {category:'best'});
  assert.equal(trap.summary, 'Black traps the bishop.');
  const allowed = fromFen('6k1/6p1/7p/8/7B/6P1/8/7K w - - 0 1', 'Kg2', {category:'mistake', viewerSide:'w', afterPv:'g7g5'});
  assert.equal(allowed.summary, 'This allows Pawn g5, trapping your bishop.');
  // A bishop with an open diagonal is only chased away, not trapped.
  const free = fromFen('6k1/6p1/7p/8/7B/8/8/6K1 b - - 0 1', 'g5', {category:'best'});
  assert.equal(free.summary, 'Black kicks the bishop with a pawn.');
  const discovered = fromFen('4q1k1/8/8/8/4N3/8/8/4RK2 w - - 0 1', 'Nc3', {category:'best'});
  assert.equal(discovered.summary, 'White opens a discovered attack on the queen.');
  const mate = fromFen('6k1/1p3ppp/8/8/8/8/1R3PPP/6K1 w - - 0 1', 'Rd2', {category:'best'});
  assert.equal(mate.summary, 'White threatens mate on d8.');
  // A mate that was already on the board is not a new threat.
  const old = fromFen('6k1/5ppp/8/8/8/8/1R3PPP/6K1 w - - 0 1', 'Rd2', {category:'best'});
  assert.doesNotMatch(old.summary, /mate/);
});

test('weak quiet moves name what they gave up', () => {
  const king = explainMove({...position('1. e4 e5', 'Ke2'), category:'mistake'});
  assert.equal(king.summary, 'White gives up the right to castle.');
  const back = explainMove({...position('1. e4 e5 2. Nf3 Nc6', 'Ng1'), category:'mistake', beforePv:'f1c4'});
  assert.equal(back.summary, 'White moves the knight back to g1, undoing its development.');
  assert.match(back.detail, /^Better was Bishop c4/);
  const shield = fromFen('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', 'g4', {category:'inacc', viewerSide:'w'});
  assert.equal(shield.summary, 'You loosen the pawns in front of your king.');
  const blocked = explainMove({...position('1. e4 e5 2. Nf3 Nc6', 'Bd3'), category:'inacc'});
  assert.equal(blocked.summary, 'The bishop on d3 blocks the pawn on d2.');
});

test('quiet good moves name outposts, escape squares, prophylaxis and the active king', () => {
  const outpost = fromFen('4k3/8/8/8/4P3/2N5/8/4K3 w - - 0 1', 'Nd5', {category:'best'});
  assert.equal(outpost.summary, 'White plants the knight on d5, where no pawn can chase it.');
  const luft = fromFen('4r1k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', 'h3', {category:'best'});
  assert.equal(luft.summary, 'White gives the king an escape square on h2.');
  const keep = explainMove({...position('1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. d3 Bc5', 'h3'), category:'best'});
  assert.equal(keep.summary, 'White keeps the knight off g4.');
  const king = fromFen('6k1/5p2/8/8/8/8/5P2/6K1 w - - 0 1', 'Kg2', {category:'best'});
  assert.equal(king.summary, 'White brings the king toward the center for the endgame.');
  const blockade = fromFen('4k3/8/8/8/3p4/8/8/1N2K3 w - - 0 1', 'Nd2', {category:'best'});
  assert.doesNotMatch(blockade.summary, /blocks/);
  const front = fromFen('4k3/8/8/8/3p4/8/8/2N1K3 w - - 0 1', 'Nd3', {category:'best'});
  assert.equal(front.summary, 'White blocks the passed pawn on d4.');
});

test('answering a check and near-best moves say something concrete', () => {
  const step = fromFen('4k3/8/8/8/8/8/8/r3K3 w - - 0 1', 'Ke2', {category:'best'});
  assert.equal(step.summary, 'White steps out of check.');
  const only = fromFen('4k3/8/8/8/8/8/6P1/r6K w - - 0 1', 'Kh2', {category:'best'});
  assert.equal(only.summary, 'The only legal move.');
  const block = fromFen('4k3/8/8/8/8/8/3N4/r3K3 w - - 0 1', 'Nb1', {category:'best'});
  assert.equal(block.summary, 'White blocks the check.');
  const excellent = explainMove({...position('1. e4 e5', 'h3'), category:'excellent', beforePv:'g1f3'});
  assert.equal(excellent.summary, 'Stockfish slightly preferred Knight f3, developing with an attack on the undefended pawn.');
  const good = explainMove({...position('1. e4 e5', 'h3'), category:'good', beforePv:'g1f3'});
  assert.equal(good.summary, 'Solid, but Knight f3 was stronger, developing with an attack on the undefended pawn.');
  assert.equal(good.summaryParts.find(part => part.move).move.uci, 'g1f3');
  const developing = explainMove({...position('1. e4 e5', 'Nc3'), category:'good', beforePv:'g1f3'});
  // Naming Knight f3 and its reason would not fit in two lines next to the purpose.
  assert.equal(developing.detail, '');
  // A preferred move with nothing to say for it is not named.
  const plain = explainMove({...position('1. e4 e5', 'a3'), category:'excellent', beforePv:'h2h3'});
  assert.doesNotMatch(plain.summary + plain.detail, /Pawn h3|preferred|stronger/);
});

test('long explanations shorten the better move before they outgrow two lines', () => {
  const corpus = [
    explainMove({...position('1. e4 e5 2. Nf3 Nc6', 'Ng1'), category:'mistake', beforePv:'f1c4'}),
    explainMove({...position('1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. d3 Bc5', 'Kf1'), category:'inacc', beforePv:'e1g1'}),
  ];
  for (const result of corpus) assert.ok((result.summary + ' ' + result.detail).length <= 104, result.summary + ' ' + result.detail);
});

test('a brief lead gives way to a concrete improvement', () => {
  const why = explainMove({...position('1. e4 e5', 'a3'), beforePv:'g1f3',
    beforeScore:{cp:150}, afterScore:{cp:0}});
  assert.equal(why.summary, 'Better was Knight f3, developing with an attack on the undefended pawn.');
  assert.equal(why.summaryParts.find(part => part.move).move.uci, 'g1f3');
  assert.equal(why.detail, '');
  const close = explainMove({...position('1. e4 e5 2. Bc4 a6', 'a3'), beforePv:'h2h3',
    earlierScores:[{cp:20},{cp:-15}], beforeScore:{cp:25}, afterScore:{cp:-20}});
  assert.doesNotMatch(close.summary, /advantage|better position|level again/);
});

test('a lead that lasted three turns takes priority, including when space is tight', () => {
  const input = {...position('1. e4 e5 2. Bc4 a6 3. d3 h6', 'a3'), beforePv:'g1f3',
    beforeScore:{cp:150}, afterScore:{cp:10}, viewerSide:'w'};
  const explain = scores => explainMove({...input, earlierScores:scores.map(cp => cp == null ? null : {cp})});
  const stable = explain([10, 125, 140, 180, 130]);
  assert.match(stable.summary, /^(You let your advantage slip|Your advantage is gone)\.$/);
  assert.equal(stable.detail, 'Knight f3 would attack their undefended pawn.');
  assert.equal(stable.detailParts[0].move.uci, 'g1f3');
  assert.deepEqual(stable.shorter[0], stable.summaryParts);
  for (const history of [[140,130,120], [150,-5,170,160], [140,null,190,140], [20,-10,15,-5]]) {
    const brief = explain(history);
    assert.doesNotMatch(brief.summary + brief.detail, /advantage|level again/);
    assert.match(brief.summary, /Knight f3/);
  }
  const smaller = explainMove({...input, earlierScores:Array(4).fill({cp:140}), afterScore:{cp:92}});
  assert.doesNotMatch(smaller.summary + smaller.detail, /advantage|level again/);
});

test('Black’s sustained advantage is measured from Black’s side across a variation fork', t => {
  const a = app(t), S = loadGame(a, '1. e4 e5 2. Bc4 a6 3. d3 h6 4. a3 a5');
  S.playerKnown = true; S.meSide = 'b';
  S.evals = S.positions.map(() => ({cp:-160}));
  S.evals[8] = {cp:0};
  S.classif[8] = 'mistake';
  S.bests[7] = {pv:'g8f6'};
  const main = a.call('playedMoveExplanation', 8);
  assert.match(main.summary, /advantage/);
  const variation = {branchIdx:5, positions:S.positions.slice(5).map((p,i) =>
    ({...p, eval:S.evals[5+i], best:S.bests[5+i], classif:S.classif[5+i]}))};
  S.evals[6] = {cp:20};
  const explain = () => a.call('playedMoveExplanation', 3, variation);
  assert.equal(explain().summary, main.summary, 'The recorded continuation is irrelevant');
  S.evals[4] = {cp:20};
  assert.doesNotMatch(explain().summary, /advantage/, 'A wobble before the fork counts');
  S.evals[4] = {cp:-160};
  variation.positions[1].eval = {cp:20};
  assert.doesNotMatch(explain().summary, /advantage/, 'A wobble inside the variation counts');
});

test('book moves explain what they do instead of only naming the opening book', () => {
  const book = (pgn, played, viewerSide) => explainMove({...position(pgn, played), category:'book', viewerSide});
  assert.match(book('', 'e4', 'w').summary, /^You (take|grab) the center, freeing your bishop on f1\.$/);
  assert.equal(book('1. e4 e5 2. Nf3', 'Nc6', 'w').summary, 'They defend their hanging pawn on e5.');
  assert.equal(book('1. e4 e5 2. Nf3 Nc6', 'Bb5', 'b').summary, 'They develop the bishop, pressuring your knight on c6, which guards e5.');
  assert.equal(book('1. d4 d5', 'c4', 'w').summary, 'You challenge their pawn on d5.');
  // A pawn that offers itself to strike at the center is still a challenge.
  assert.equal(book('1. d4 d5 2. Nf3', 'c5', 'w').summary, 'They challenge your pawn on d4.');
  assert.equal(book('1. d4 d5 2. c4', 'e6', 'w').summary, 'They support their pawn on d5.');
  assert.equal(book('1. e4 e6 2. d4', 'd5', 'b').summary, 'You take space, challenging their pawn on e4.');
  assert.equal(book('1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6', 'd3', 'w').summary.replace('Good job defending', 'You step in to defend'),
    'You step in to defend your pawn on e4.');
  for (const result of [book('1. e4 e5', 'Nf3'), book('1. e4 e5 2. Nf3 Nc6', 'Bc4')]) {
    assert.doesNotMatch(result.summary, /opening book|theory/);
    assert.equal(result.detail, '');
  }
  // With nothing to point at, a short line still says it is known theory.
  assert.match(book('', 'a3').summary, /opening|theory/);
  // The Najdorf's a6 is not generic: it takes b5 away from the knight.
  // Both knights can reach b5. Only one can reach g5 in the second game.
  assert.equal(book('1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3', 'a6').summary, 'Black keeps the knight on d4 off b5.');
  assert.equal(book('1. e4 d5 2. Nf3', 'h6').summary, 'Black keeps the knight off g5.');
});

test('the user’s moves read “You”, the opponent’s “They”, and spectators see the color', () => {
  const fork = fen => fromFen('r3k3/8/8/8/1n6/8/8/R3K3 b Qq - 0 1', 'Nc2+', {category:'best', viewerSide:fen});
  assert.equal(fork('b').summary, 'You fork their king and their rook on a1.');
  assert.equal(fork('w').summary, 'They fork your king and your rook on a1.');
  assert.equal(fork(null).summary, 'Black forks the king and the rook on a1.');
  const miss = side => fromFen('r3k3/8/8/8/1n6/8/8/R3K3 b Qq - 0 1', 'Ke7', {category:'miss', beforePv:'b4c2 e1d2 c2a1', viewerSide:side});
  assert.equal(miss('b').summary, 'You missed Knight c2, forking their king and their rook on a1.');
  assert.equal(miss('w').summary, 'They missed Knight c2, forking your king and your rook on a1.');
  // The other player's better move is named as theirs.
  const better = side => explainMove({...position('1. e4 e5 2. Nf3 Nc6 3. Nxe5', 'a6'), beforePv:'c6e5', viewerSide:side});
  assert.match(better('b').summary, /^Better was Knight takes e5/);
  assert.match(better('w').summary, /^Their best was Knight takes e5/);
});

test('castling says whether the kings stand on the same side', () => {
  const same = fromFen('r4rk1/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQ - 0 1', 'O-O', {category:'best', viewerSide:'w'});
  assert.equal(same.summary, 'You castle kingside, on the same side as their king: a solid choice.');
  const opposite = fromFen('r4rk1/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQ - 0 1', 'O-O-O', {category:'best', viewerSide:'b'});
  assert.equal(opposite.summary, 'They castle queenside, opposite your king, so both sides can attack.');
  const first = fromFen('r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1', 'O-O', {category:'best'});
  assert.equal(first.summary, 'White castles kingside, bringing the king to safety.');
});

test('captures name doubled pawns, and attacks name kicks and tempo', () => {
  const exchange = explainMove({...position('1. e4 e5 2. Nf3 Nc6 3. Bb5 a6', 'Bxc6'), category:'best', viewerSide:'w'});
  assert.equal(exchange.summary, 'You capture their knight, so taking back doubles their pawns.');
  const back = explainMove({...game('1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Bxc6', 'dxc6'), category:'best', viewerSide:'b'});
  assert.match(back.summary, /^(You recapture their bishop, accepting doubled pawns|A straightforward recapture of the bishop)\.$/);
  const tempo = fromFen('4k3/8/8/3q4/8/8/8/1N2K3 w - - 0 1', 'Nc3', {category:'best', viewerSide:'w'});
  assert.match(tempo.summary, /^You attack their queen, gaining time/);
});

test('evaluation swings are said in words from the mover’s side', () => {
  const swing = (before, after, viewerSide) => explainMove({...position('1. e4 e5', 'a3'), category:'mistake', viewerSide,
    beforeScore:{cp:before}, afterScore:{cp:after}, earlierScores:Array(4).fill({cp:before})});
  assert.equal(swing(150, 20, 'w').summary, 'You let your advantage slip. The game is level again.');
  assert.equal(swing(150, 20, 'b').summary, 'They let their advantage slip. The game is level again.');
  assert.equal(swing(150, -150, 'w').summary, 'This turns the game around: now your opponent is better.');
  assert.equal(swing(0, -400, 'b').summary, 'The game was level; now you are winning.');
  assert.equal(swing(500, 200, 'w').summary, 'You are still better, but no longer winning.');
  assert.equal(swing(-150, -400, 'b').summary, 'Their position gets even harder.');
  assert.equal(swing(0, -400, null).summary, 'The game was level; now Black is winning.');
});

test('varied lines are stable for one position and differ across positions', () => {
  const line = (pgn, played) => explainMove({...position(pgn, played), category:'best', viewerSide:'w'}).summary;
  assert.equal(line('1. e4 e5 2. Nf3 Nc6 3. Bb5 a6', 'Ba4'), line('1. e4 e5 2. Nf3 Nc6 3. Bb5 a6', 'Ba4'));
  const quiet = ['a3', 'h3', 'a4', 'h4', 'b3', 'g3'].map(move => fromFen('4k3/8/8/8/8/8/PP4PP/4K3 w - - 0 1', move, {category:'best', viewerSide:'w'}).summary);
  assert.ok(new Set(quiet).size > 1, quiet.join(' | '));
  for (const text of quiet) assert.ok(text.length <= 45, text);
});

test('a played capture wins material only through its own exchange, held to the end of the line', () => {
  // The engine line has not taken the pawn back yet, but the exchange is still open.
  const open = explainMove({...game('1. e4 e5 2. d4', 'exd4'), category:'book', afterPv:'g1f3 f8b4 b1d2 b8c6'});
  assert.equal(open.summary, 'Black captures the pawn.');
  // A trade followed by a capture elsewhere does not turn the trade into a won pawn.
  const trade = explainMove({...game('1. e4 e5 2. Nf3 Nc6 3. Bb5 a6', 'Bxc6'), category:'best', afterPv:'d7c6 f3e5 d8d4'});
  assert.doesNotMatch(trade.summary, /win/);
  assert.match(trade.summary, /^White captures the knight/);
  // Taking back a pawn that was given up earlier is winning it back.
  const back = explainMove({...game('1. d4 d5 2. c4 dxc4 3. e3 Nf6', 'Bxc4'), category:'best', afterPv:'e7e6'});
  assert.equal(back.summary, 'White wins back a pawn.');
  // A check that sets up a capture does win the pawn.
  const check = fromFen('4k3/5b2/8/8/8/8/K5P1/8 b - - 0 1', 'Bd5+', {category:'best', earlierFens:[], afterPv:'a2b1 d5g2'});
  assert.equal(check.summary, 'Black wins a pawn.');
});
