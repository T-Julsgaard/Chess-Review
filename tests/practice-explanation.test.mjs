import test from 'node:test';
import assert from 'node:assert/strict';
import {app, loadGame} from './helpers/app.mjs';

// A solved practice spot, with Engine explanations on or off.
function practice(t, {pgn = '1. e4 e5', best = 'e2e4', pv = best, explanations = true, spots = [1]} = {}) {
  const a = app(t), S = a.state;
  loadGame(a, pgn);
  S.bests[0] = {bestmove: best, score: {cp: 40}, lines: [{multipv: 1, score: {cp: 40}, pv}]};
  a.call('computeDerived'); a.call('buildUI'); a.call('renderAll');
  S.classif[1] = 'mistake';
  S.playerKnown = true; S.meSide = 'w';
  S.settings.coachEngineReplies = explanations;
  S.practice = {spots, i: 0, solving: true, busy: false};
  return a;
}
const coach = a => a.dom.window.document.querySelector('.practice-coach');

test('a solved practice move explains why the answer works when Engine explanations are on', t => {
  t.mock.timers.enable({apis: ['setTimeout']});
  const a = practice(t, {pv: 'e2e4 e7e5'});
  a.call('practiceAttempt', 'e2', 'e4');
  const text = coach(a).querySelector('.practice-explanation');
  assert.ok(text.classList.contains('ip-explanation-limited'));
  assert.equal(coach(a).querySelector('.ip-good').textContent, '✓ Correct — last one. Well done!');
  assert.equal(text.textContent, 'You grab the center, freeing your bishop on f1.');
  assert.equal(coach(a).querySelector('.practice-mistake'), null, 'the answer has its own reason');
  const timer = coach(a).querySelector('.practice-read-timer');
  assert.equal(timer.style.getPropertyValue('--practice-read'), `${a.state.practice.explained.delay}ms`);
});

test('practice waits for the reading time before moving to the next mistake', t => {
  t.mock.timers.enable({apis: ['setTimeout']});
  const a = practice(t, {spots: [1, 2]});
  a.call('practiceAttempt', 'e2', 'e4');
  const {delay} = a.state.practice.explained;
  t.mock.timers.tick(1300);
  assert.equal(a.state.practice.i, 0, 'the old 1.3 s pause no longer cuts the explanation short');
  a.call('renderReview');
  assert.equal(coach(a).querySelector('.practice-explanation').textContent,
    'You grab the center, freeing your bishop on f1.', 'a re-render keeps the explanation');
  t.mock.timers.tick(delay - 1300 - 1);
  assert.equal(a.state.practice.i, 0);
  t.mock.timers.tick(1);
  assert.equal(a.state.practice.i, 1);
  assert.equal(coach(a).querySelector('.practice-explanation'), null, 'the roll to the next mistake drops it');
});

test('reading time scales with explanation length within 3 to 10 seconds', t => {
  const a = practice(t);
  const delay = text => {
    a.replace('explainMove', () => ({summary: text, detail: '', summaryParts: [{text}], detailParts: [], generic: false}));
    return a.call('practiceExplanation', 0, a.state.positions[1].fen).delay;
  };
  assert.equal(delay('Short.'), 3000);
  assert.equal(delay('x'.repeat(20)), 3500);
  assert.equal(delay('x'.repeat(50)), 5750);
  assert.equal(delay('x'.repeat(100)), 9500);
  assert.equal(delay('x'.repeat(400)), 10000);
});

test('with Engine explanations off practice keeps its short pause and plain message', t => {
  t.mock.timers.enable({apis: ['setTimeout']});
  const a = practice(t, {explanations: false, spots: [1, 2]});
  a.call('practiceAttempt', 'e2', 'e4');
  assert.equal(a.state.practice.explained, null);
  assert.equal(coach(a).querySelector('.practice-explanation, .practice-read-timer'), null);
  t.mock.timers.tick(1300);
  assert.equal(a.state.practice.i, 1);
});

test('an answer the engine can only rate falls back to why the original move was a mistake', t => {
  t.mock.timers.enable({apis: ['setTimeout']});
  const a = practice(t, {pgn: '[SetUp "1"]\n[FEN "7k/8/8/8/8/8/P7/7K w - - 0 1"]\n\n1. Kg2', best: 'h1g1'});
  const mistake = a.call('playedMoveExplanation', 1);
  a.call('practiceAttempt', 'h1', 'g1');
  const row = coach(a).querySelector('.practice-mistake');
  assert.ok(row?.querySelector('.ip-badge'));
  assert.equal(row.querySelector('.ip-assessment').textContent, 'Kg2 is a mistake.');
  assert.equal(coach(a).querySelector('.practice-explanation').textContent, mistake.summary);
  assert.doesNotMatch(mistake.summary, /Stockfish|engine's first choice/);
});

test('the explanation flags a line that only rates the move as generic', async () => {
  const {explainMove} = await import('../lib/move-explanation.js');
  const {Chess} = await import('../lib/chess.js');
  const explain = (fen, uci, category = 'best') => {
    const board = new Chess(fen); board.move({from: uci.slice(0, 2), to: uci.slice(2, 4)});
    return explainMove({beforeFen: fen, afterFen: board.fen(), category, earlierFens: [], viewerSide: 'w',
      beforeScore: {cp: 0}, afterScore: {cp: 0}, beforePv: uci, afterPv: null});
  };
  const quiet = '7k/8/8/8/8/8/P7/7K w - - 0 1';
  assert.equal(explain(quiet, 'h1g1').generic, true);
  assert.equal(explain(quiet, 'h1g2').generic, false, 'a king heading for the center has a reason');
  assert.equal(explain('r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', 'b5c7').generic, false);
  assert.equal(explain(quiet, 'h1g1', 'mistake').generic, false, 'weak moves always explain themselves');
});
