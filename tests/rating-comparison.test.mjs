import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {app, loadGame, fakeEngine, deferred, settle} from './helpers/app.mjs';
import {Chess} from '../lib/chess.js';
import {calibratedReview} from '../lib/calibrated-review.js';
import {createRatingEstimates} from '../lib/rating-comparison.js';
import {estimateStrength} from '../lib/developer-strength.js';
import calibration from '../data/calibration.json' with {type:'json'};
// Independently run the archived feature extraction and predictors on synthetic evidence.
import {evidence} from '../research/experiments/E282-rating-models/features.mjs';
import {inputs, predict} from '../research/experiments/E283-performance-review/candidate.mjs';
import {position} from '../research/experiments/E284-high-ratings/style.mjs';
import {apply} from '../research/experiments/E284-high-ratings/candidate.mjs';

const line = '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6 8. c3 O-O 9. h3 Nb8 10. d4 Nbd7 11. c4 c6 12. Nc3 Qc7';
function model(id, hash) {
  const data = readFileSync(new URL('../data/developer/' + id + '.json.gz', import.meta.url));
  assert.equal(createHash('sha256').update(data).digest('hex'), hash);
  return JSON.parse(gunzipSync(data));
}
const models = {
  scores: model('e283', 'ae558747bc7e8210a242841922840a171502bd7a282ba17bcc3ab49baa9f1860'),
  style: model('e284', '3252fb9135609163cbca70751b46eba36e1ca13c281a8f9a2bb8d4fad8c60d69'),
};
const score = {cp:20, wdl:[300,500,200]};
function game(t, build = 'sf19lite', fixed = true) {
  const a = app(t), s = loadGame(a, line);
  const engine = build === 'nnue' ? 'sf18' : 'sf19';
  s.settings.enginePath = build;
  s.settings.engineDepth = 16;
  s.players.w.rating = 1300;
  s.players.b.rating = 1600;
  s.headers.TimeControl = '180+0';
  const moves = s.positions.slice(1).map(p => p.from + p.to);
  const raw = moves.map((played,i) => {
    const alt = new Chess(s.positions[i].fen).moves({verbose:true}).find(m => m.lan !== played).lan;
    const actual = {bestmove:played, score:i%3 ? score : {cp:-160,wdl:[100,300,600]}};
    return i%4 === 1 ? [actual] : [{bestmove:alt,score},actual];
  });
  raw.forEach((pair,i) => {
    const root = s.bests[i], best = pair[0], played = pair.at(-1).score;
    Object.assign(root,best,{playedScore:played,calibration:{
      build,version:calibration.version,nodes:build === 'nnue' ? null : 20000,
      qualityVersion:calibration.quality.candidateVersion,contextVersion:calibration.context.sf19.candidateVersion,
    }});
    if (fixed) root.ratingEvidence = {bestmove:best.bestmove,best:best.score,played,
      candidateVersion:calibration.movesOnly[engine].candidateVersion};
  });
  s.calibrated = calibratedReview(s.positions,s.bests,calibration,s.players);
  return {a,s,raw,moves,engine};
}

for (const build of ['nnue','sf19lite']) test(build + ' experimental predictions match the archived models, with and without clocks', t => {
  const {s,raw,moves,engine} = game(t,build);
  const timed = moves.map((m,i) => 180 - Math.floor(i/2)*1.5);
  for (const clock of [null,timed,timed.with(5,null)]) {
    s.clocks = clock && [null,...clock.map(v => v == null ? null : Math.floor(v/60)+':'+v%60)];
    const rows = evidence(Chess,moves,clock,'180+0',raw,calibration.quality);
    const styles = position(Chess,moves,'180+0',clock);
    const result = estimateStrength(s,models);
    for (const c of ['w','b']) {
      const prior = predict(models.scores[engine],inputs(rows[c],raw,'180+0',clock));
      const expected = apply(models.style,styles[c],prior);
      assert.equal(result[c].used,clock === timed);
      assert.equal(result[c].value,expected.candidate);
    }
    assert.deepEqual(estimateStrength({...s,players:{}},models),result);
  }
  s.headers = {};
  assert.equal(estimateStrength(s,models).w.assumed,true);
  s.positions[0].fen = 'nonstandard';
  assert.deepEqual(estimateStrength(s,models),{});
});

test('Switching games or cancelling discards late SF18 results', async t => {
  for (const cancel of [true,false]) {
    const {s} = game(t,'nnue',false);
    const wait = deferred(), engine = fakeEngine(() => wait.promise);
    const ratings = createRatingEstimates(()=>{});
    const result = ratings.strengthEvidence(s,calibration,['w','b'],()=>engine,()=>{});
    await settle();
    if (cancel) ratings.cancelStrength();
    else { s.batchGen++; s.positions=s.positions.slice(); }
    wait.resolve({bestmove:'e2e4',score});
    assert.equal(await result,null);
    assert.ok(engine.dead);
    assert.equal(s.bests[0].ratingEvidence,undefined);
  }
});

test('Nine contributing decisions still leave limited peer evidence, while Strength stays available', async t => {
  const {s} = game(t), side = s.calibrated.w;
  const ratings = createRatingEstimates(()=>{}, async () => () => ({
    peers:{w:{value:1700,effectiveSides:125,nearby:55,contributing:9}},moves:{w:{value:1500}},
  }));
  const detail = () => ratings.detail(s,calibration,'w');
  Object.assign(side.ratingMoves.at(-4),{bestExpected:.6,loss:.6});
  for (const row of side.ratingMoves.slice(-3)) row.bestExpected=0;
  assert.ok(detail().pending);
  await settle();
  assert.equal(detail().state,'limited');
  assert.equal(detail().estimate,null);
  assert.match(detail().note,/Only 9 qualified/);
  s.settings.ratingMode='moves';
  side.ratingMethod='moves';
  assert.ok(detail().pending);
  await settle();
  assert.equal(detail().estimate,1500);
  assert.match(detail().note,/zero expected points/);
  side.decisions=9;
  assert.equal(detail().state,'short');
  side.complete=false;
  assert.equal(detail().state,'unavailable');
});

test('Escape and close immediately return focus even when Chrome defers the close event', async t => {
  const {a} = game(t,'nnue');
  a.call('computeDerived');
  a.call('buildUI');
  const doc = a.dom.window.document, dialogs = a.dom.window.HTMLDialogElement.prototype;
  dialogs.showModal = function() { this.open = true; };
  dialogs.close = function() { this.open = false; };
  a.call('renderStats');
  const button = doc.querySelector('.match-count');
  for (const escape of [true,false]) {
    button.click();
    const modal = doc.querySelector('.match-review');
    assert.equal(doc.activeElement,modal.querySelector('.match-close'));
    if (escape) modal.dispatchEvent(new a.dom.window.Event('cancel',{cancelable:true}));
    else doc.activeElement.click();
    assert.equal(doc.querySelector('.match-review'),null);
    assert.equal(doc.activeElement,button);
  }
});

test('Actual engine evidence determines scoring, even on fallback, without rewriting the analysis', async t => {
  const {s} = game(t);
  const old = game(t,'nnue',false).s;
  const loads = [];
  let runs = 0;
  const ratings = createRatingEstimates(()=>{}, async mode => {
    loads.push(mode);
    return () => {
      runs++;
      const peer = {value:1710,percentile:.86,effectiveSides:125,nearby:55,extrapolated:false};
      return {peers:{w:peer,b:{...peer,nearby:0,extrapolated:true}},moves:{w:{value:970},b:{value:2310,assumed:true}}};
    };
  });
  const show = c => ratings.detail(s,calibration,c);
  s.settings.enginePath = 'nnue';
  s.players.b.rating = 3200;
  s.calibrated = calibratedReview(s.positions,s.bests,calibration,s.players);
  const before = structuredClone([s.calibrated,s.bests]);
  assert.equal(show('w').pending,true);
  await settle();
  assert.equal(show('w').estimate,1700);
  assert.equal(show('w').label,'Performance');
  assert.equal(show('b').estimate,2300);
  assert.equal(show('b').label,'Strength');
  assert.match(show('b').fallback,/nearby/);
  assert.equal(show('b').inputs,'Assumed 3+0');
  assert.equal(runs,1);
  assert.deepEqual(structuredClone([s.calibrated,s.bests]),before);
  ratings.reset();
  s.settings.enginePath='sf19lite';
  s.bests = old.bests;
  s.calibrated = old.calibrated;
  assert.equal(show('w').estimate, Math.round(old.calibrated.w.rating/50)*50);
  assert.match(show('w').source,/Stockfish 18/);
  assert.deepEqual(loads,['context']);
});

test('SF19 loads only on complete evidence and retries a failed local model without reanalysis', async t => {
  const {s} = game(t);
  s.settings.ratingMode = 'moves';
  let attempts = 0;
  const lab = createRatingEstimates(()=>{},async mode => {
    assert.equal(mode,'moves');
    if (++attempts===1) throw Error('missing');
    return () => ({peers:{},moves:{w:{value:1298}}});
  });
  const show = () => lab.detail(s,calibration,'w');
  const tag = s.bests[6].calibration;
  tag.build = 'nnue';
  assert.equal(show().state,'unavailable');
  tag.build = 'sf19lite';
  s.calibrated.w.decisions = 9;
  assert.equal(show().state,'short');
  await settle();
  assert.equal(attempts,0);
  s.calibrated.w.decisions = 12;
  assert.ok(show().pending);
  await settle();
  assert.ok(show().retry);
  lab.retry();
  assert.ok(show().pending);
  await settle();
  assert.equal(show().variant,'direct');
  assert.equal(show().estimate,1300);
  assert.equal(attempts,2);
});
