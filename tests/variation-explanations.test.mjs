import test from 'node:test';
import assert from 'node:assert/strict';
import {app, loadGame, fakeEngine} from './helpers/app.mjs';

const defense = {bestmove:'g2g3', pv:'g2g3 d7d5', score:{cp:0}};
const mate = {bestmove:'d8h4', pv:'d8h4', score:{mate:1}};

function review(t, pgn, ply, best = defense) {
  const a = app(t), S = loadGame(a, pgn);
  S.settings.coachEngineReplies = true;
  S.settings.engineLines = 1;
  S.idx = ply;
  S.bests[ply] = best;
  a.call('computeDerived');
  a.call('buildUI');
  a.call('renderAll');
  const doc = a.dom.window.document;
  const find = selector => doc.querySelector('.insight-panel ' + selector);
  const request = a.run('requestLiveEval');
  let pending;
  a.replace('requestLiveEval', () => (pending = request()));
  return {a, S, doc, find, evaluated: () => pending};
}

test('a board variation waits for the final search and explains the threat without changing the game', async t => {
  const {a, S, doc, find, evaluated} = review(t, '1. f3 e5 2. g3', 2);
  const game = () => JSON.stringify([S.idx, S.positions, S.evals, S.bests, S.classif, S.moveGrades]);
  const saved = game();
  let preview, searches = 0;
  S.liveEngine = fakeEngine(async (fen, depth, lines, history, progress) => {
    searches++;
    progress(mate);
    preview = find('.ip-body').textContent;
    return mate;
  });
  a.call('applyUserMove', 'g2', 'g4', false);
  assert.equal(find('.ip-body').textContent, '', 'Clear the previous move while waiting');
  await evaluated();
  assert.equal(preview, '', 'Keep the panel quiet during live evaluations');
  assert.match(find('.ip-assessment').textContent, /^g4 is a (mistake|blunder)\./);
  assert.equal(find('.ip-badge').dataset.badgeCategory, S.variation.positions[1].classif);
  assert.equal(find('.ip-text').textContent, 'This allows Queen h4, checkmate. Better was Pawn g3, stopping the mate.');
  find('.ip-move-link').dispatchEvent(new a.dom.window.Event('pointerenter'));
  assert.ok(doc.querySelector('.move-preview'));
  const threat = find('.ip-show-threat');
  threat.click();
  assert.ok(doc.querySelector('svg.threat-arrow'));
  assert.equal(S.helperEngine, null);
  await a.call('setCoachEngineReplies', false);
  assert.equal(find('.ip-text').textContent, 'Exploring a variation.');
  assert.equal(doc.querySelector('svg.threat-arrow'), null);
  await a.call('setCoachEngineReplies', true);
  assert.match(find('.ip-text').textContent, /Queen h4/);
  assert.equal(searches, 1);
  a.call('navPrev');
  threat.click();
  assert.equal(a.run('_reviewThreat'), null);
  assert.equal(S.analysisMode, false);
  assert.equal(game(), saved);
});

test('a best move can explain a recapture that began in the recorded game', async t => {
  const {a, S, find, evaluated} = review(t, '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Bxc6 bxc6', 7,
    {bestmove:'d7c6', score:{cp:0}});
  S.liveEngine = fakeEngine(async () => ({bestmove:'b1c3', pv:'b1c3 f7f6', score:{cp:0}}));
  a.call('applyUserMove', 'd7', 'c6', false);
  await evaluated();
  assert.equal(S.variation.positions[1].classif, 'best');
  assert.equal(find('.ip-text').textContent, 'Black recaptures the bishop, accepting doubled pawns.');
});

test('a variation can complete a threefold repetition from the game history', async t => {
  const {a, S, find, evaluated} = review(t, '1. Nf3 Nf6 2. Ng1 Ng8 3. Nf3 Nf6 4. Ng1 d5', 7,
    {bestmove:'f6g8', score:{cp:0}});
  S.liveEngine = fakeEngine();
  a.call('applyUserMove', 'f6', 'g8', false);
  await evaluated();
  assert.match(find('.ip-text').textContent, /same position has occurred three times/);
  assert.equal(S.positions[8].draw, null);
});

test('engine line explanations follow the branch through mate and an alternative continuation', async t => {
  const {a, S, find, evaluated} = review(t, '1. f3 d5 2. d4', 1, {bestmove:'e7e5', score:{cp:0}});
  S.settings.reviewMode = 'dopamine';
  S.liveEngine = fakeEngine(async (fen, depth, count, history) => {
    if (history.moves.at(-1) === 'e7e5') return defense;
    if (history.moves.at(-1) === 'g2g4') return mate;
    return {bestmove:'d7d5', score:{cp:0}};
  });
  a.call('playLine', 'e7e5 g2g4');
  await evaluated();
  const v = S.variation;
  assert.match(find('.ip-assessment').textContent, /^e5 is (the )?best/);
  a.call('navNext');
  await evaluated();
  assert.match(find('.ip-text').textContent, /Queen h4/);
  find('.dopamine-line').click();
  await evaluated();
  assert.equal(S.variation, v);
  assert.equal(v.positions[v.idx].san, 'Qh4#');
  assert.match(find('.ip-assessment').textContent, /^Qh4#/);
  assert.match(find('.ip-text').textContent, /checkmate/i);
  a.call('navPrev');
  await evaluated();
  find('.engine-explanation-detail .ip-move-link').click();
  await evaluated();
  assert.equal(S.variation, v);
  assert.equal(S.idx, 1);
  assert.equal(v.idx, 2);
  assert.deepEqual(Array.from(v.positions.slice(1), p => p.san), ['e5', 'g3', 'd5']);
  assert.match(find('.ip-assessment').textContent, /^g3 /);
  a.call('gotoVar', 0);
  await evaluated();
  assert.equal(find('.ip-text').textContent, 'Exploring a variation.');
});

test('batch progress leaves a variation explanation in place and resumes on exit', async t => {
  const {a, S, find, evaluated} = review(t, '1. f3 e5 2. g3', 2);
  S.analyzing = true;
  a.call('renderReview');
  assert.ok(find('.ip-analyzing'));
  S.liveEngine = fakeEngine(async () => mate);
  a.call('playLine', 'g2g4');
  await evaluated();
  const text = find('.ip-text');
  assert.match(text.textContent, /Queen h4/);
  a.call('flushProgress', S.batchGen);
  assert.equal(find('.ip-text'), text);
  a.call('exitAnalysis', 2);
  assert.ok(find('.ip-analyzing'));
});
