import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {app, loadGame, fakeEngine, deferred, settle} from './helpers/app.mjs';
import {Chess} from '../lib/chess.js';
import {calibratedReview} from '../lib/calibrated-review.js';
import {createRatingComparison} from '../lib/rating-comparison.js';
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

test('developer controls persist the view without changing review, method, or analysis cache', async t => {
  const {a,s} = game(t,'nnue',false);
  a.call('computeDerived');
  a.call('buildUI');
  const doc = a.dom.window.document;
  const snapshot = () => structuredClone([a.call('analysisSettingsKey'),s.calibrated,s.bests,s.idx,s.batchGen,s.settings.ratingMode]);
  const before = snapshot();
  const waiting = deferred(), workers = [];
  a.context.Engine = class {
    constructor() {
      const worker = fakeEngine(() => waiting.promise);
      workers.push(worker);
      return worker;
    }
  };
  assert.equal(s.settings.devRatingView,'current');
  assert.equal(doc.querySelector('.match-count'),null);
  a.call('toggleSettings');
  a.call('selectSettingsCategory','developer');
  assert.equal(doc.querySelector('.rating-comparison'),null);
  [...doc.querySelectorAll('.set-sect-head')].find(b => b.textContent === 'Engine').click();
  assert.match(doc.querySelector('.rating-comparison').textContent,/Calculate comparison/);
  for (const view of ['preview','model','current']) {
    const selector = '[data-setting="devRatingView"][data-value="'+view+'"]';
    doc.querySelector(selector).click();
    await settle();
    assert.equal(doc.querySelector(selector).getAttribute('aria-pressed'),'true');
    assert.equal(a.store.settings.devRatingView,view);
    assert.deepEqual(snapshot(),before);
    const buttons = [...doc.querySelectorAll('.match-count')];
    if (view === 'current') assert.equal(buttons.length,0);
    else {
      assert.equal(buttons.length,2);
      if (view === 'preview') {
        assert.match(buttons[0].textContent,/Peers/);
        assert.equal(workers.length,0);
      } else {
        assert.equal(workers.length,1);
        assert.ok(buttons.every(b => b.disabled && b.querySelector('.rating-progress')));
        const cancel = doc.querySelector('.rating-comparison button');
        assert.equal(cancel.textContent,'Cancel comparison');
        cancel.click();
        a.call('renderStats');
        assert.equal(workers.length,1);
        assert.ok(workers[0].dead);
        const retry = doc.querySelector('.match-count');
        assert.match(retry.textContent,/Retry/);
        retry.click();
        assert.equal(workers.length,2);
        assert.equal(doc.querySelectorAll('.rating-progress').length,2);
      }
    }
  }
  assert.ok(workers[1].dead);
  waiting.resolve({bestmove:'e2e4',score});
  await settle();
  assert.equal(a.run('ratingComparison.status'),'idle');
  assert.deepEqual(snapshot(),before);
});

test('saved Model test starts once on a completed SF18 review without opening Settings', async t => {
  const {s,moves} = game(t,'nnue',false);
  const original = structuredClone([s.bests,s.calibrated]);
  let starts=0, completed=0;
  const lab = createRatingComparison(refresh,async () => state => estimateStrength(state,models));
  function refresh() {
    lab.prepare(s,calibration,() => {
      starts++;
      return fakeEngine(async (fen,depth,lines,history) => ({bestmove:moves[history.moves.length],score}));
    }, done => { completed=done; });
  }
  s.settings.devRatingView='model';
  s.analyzing=true;
  refresh();
  assert.equal(starts,0);
  s.analyzing=false;
  refresh();
  refresh();
  assert.equal(starts,1);
  assert.equal(lab.status,'calculating');
  for(let i=0;i<20;i++) await settle();
  for(const c of ['w','b']) lab.detail(s,calibration,c,'model');
  await settle();
  assert.equal(completed,moves.length);
  assert.ok(lab.detail(s,calibration,'w','model').estimate > 0);
  assert.ok(lab.detail(s,calibration,'b','model').estimate > 0);
  s.settings.devRatingView='current';
  refresh();
  s.settings.devRatingView='model';
  refresh();
  assert.equal(starts,1);
  assert.deepEqual(structuredClone([s.bests,s.calibrated]),original);
});

test('Strength shares the SF18 model search and reuses its evidence without applying the model', async t => {
  const {s,moves} = game(t,'nnue',false);
  const original = structuredClone([s.bests,s.calibrated]);
  const lab = createRatingComparison(() => {});
  s.settings.devRatingView='model';
  let starts=0;
  const create = () => {
    starts++;
    return fakeEngine(async (fen,depth,lines,history) => ({bestmove:moves[history.moves.length],score}));
  };
  lab.prepare(s,calibration,create);
  const request = () => lab.strengthEvidence(s,calibration,['w','b'],create,()=>{});
  const roots = await request();
  assert.ok(roots[0].ratingEvidence);
  assert.equal(await request(),roots);
  assert.equal(starts,1);
  assert.deepEqual(structuredClone([s.bests,s.calibrated]),original);
});

test('switching reviews discards an unfinished comparison before it can update the next game', async t => {
  const {s} = game(t,'nnue',false);
  const wait = deferred(), engine = fakeEngine(() => wait.promise);
  s.settings.devRatingView='model';
  let refreshes=0, progress=0;
  const lab = createRatingComparison(()=>refreshes++);
  lab.prepare(s,calibration,()=>engine,()=>progress++);
  await settle();
  assert.equal(lab.status,'calculating');
  s.batchGen++;
  s.positions=s.positions.slice();
  lab.reset();
  wait.resolve({bestmove:'e2e4',score});
  await settle();
  assert.equal(engine.dead,true);
  assert.equal(progress,0);
  assert.equal(refreshes,0);
  assert.equal(lab.detail(s,calibration,'w','model').needsMoves,true);
});

test('Model test skips complete fixed scores, short games, and other reviewers', t => {
  const {s} = game(t,'nnue');
  const lab = createRatingComparison(()=>{});
  let starts=0;
  s.settings.devRatingView='model';
  const refresh = () => lab.prepare(s,calibration,()=>{starts++;return fakeEngine()});
  refresh();
  for (const c of ['w','b']) {
    s.calibrated[c].ratingMoves=[];
    s.calibrated[c].decisions=9;
  }
  refresh();
  s.bests[0].calibration.build='sf19lite';
  s.calibrated.w.decisions=12;
  refresh();
  assert.equal(starts,0);
});

test('failed automatic comparison waits for retry and never restarts in a render loop', async t => {
  const {s} = game(t,'nnue',false);
  s.settings.devRatingView='model';
  let starts=0;
  const lab = createRatingComparison(refresh);
  function refresh(){ lab.prepare(s,calibration,()=>{starts++;throw Error('worker unavailable')}); }
  refresh();
  await settle();
  refresh();
  assert.equal(starts,1);
  assert.equal(lab.detail(s,calibration,'w','model').retry,true);
  lab.retry();
  await settle();
  assert.equal(starts,2);
});

test('the SF18 overlay collects only missing sides and never rewrites live scores', async t => {
  const {a,s,moves} = game(t,'nnue');
  for (let i=0;i<moves.length;i+=2) delete s.bests[i].ratingEvidence;
  s.calibrated = calibratedReview(s.positions,s.bests,calibration,s.players);
  const original = structuredClone([s.bests,s.calibrated]);
  const panel = a.dom.window.document.createElement('div'), calls = [];
  const engine = fakeEngine(async (fen,depth,lines,history,progress,options) => {
    assert.equal(options.budget.value,20000);
    calls.push(history.moves.length);
    return {bestmove:moves[history.moves.length],score};
  });
  const lab = createRatingComparison(refresh,async () => state => estimateStrength(state,models));
  function refresh() { lab.fill(panel,s,calibration,() => engine); }
  refresh();
  panel.querySelector('button').click();
  for (let i=0;i<15;i++) await settle();
  assert.deepEqual(calls,Array.from(moves,(_,i)=>i).filter(i=>i%2===0));
  assert.equal(engine.dead,true);
  assert.equal(panel.querySelector('button'),null);
  assert.ok(lab.detail(s,calibration,'w','model').estimate > 0);
  assert.deepEqual(structuredClone([s.bests,s.calibrated]),original);
  s.batchGen++;
  assert.equal(lab.detail(s,calibration,'w','model').needsMoves,true);
});

test('a cancelled SF18 comparison discards late results and can be retried', async t => {
  const {a,s} = game(t,'nnue',false);
  const wait = deferred(), engine = fakeEngine(() => wait.promise);
  const panel = a.dom.window.document.createElement('div');
  const lab = createRatingComparison(refresh);
  function refresh() { lab.fill(panel,s,calibration,() => engine); }
  refresh();
  panel.querySelector('button').click();
  await settle();
  assert.equal(panel.querySelector('button').textContent,'Cancel comparison');
  panel.querySelector('button').click();
  wait.resolve({bestmove:'e2e4',score});
  await settle();
  assert.equal(engine.dead,true);
  assert.equal(panel.querySelector('button').textContent,'Calculate comparison');
  assert.equal(lab.status,'idle');
});

test('preview distinguishes short, limited, and missing evidence, and model load failure never borrows the current rating', async t => {
  const {s} = game(t), side = s.calibrated.w;
  const lab = createRatingComparison(()=>{},async () => { throw Error('missing weights'); });
  const preview = () => lab.detail(s,calibration,'w','preview');
  const model = () => lab.detail(s,calibration,'w','model');
  assert.equal(preview().estimate,50*Math.round(side.rating/50));
  assert.equal(lab.status,'idle');
  assert.equal(model().pending,true);
  await settle();
  assert.equal(model().estimate,null);
  assert.match(model().note,/Could not load/);
  Object.assign(side.ratingMoves.at(-4),{bestExpected:.6,loss:.6});
  for (const row of side.ratingMoves.slice(-3)) row.bestExpected=0;
  assert.equal(preview().state,'limited');
  assert.equal(preview().estimate,null);
  side.ratingMethod='moves';
  assert.equal(preview().state,'measured');
  side.decisions=9;
  assert.equal(preview().state,'short');
  assert.equal(model().state,'short');
  side.complete=false;
  assert.equal(preview().state,'unavailable');
});

test('Escape and close immediately return focus even when Chrome defers the close event', async t => {
  const {a} = game(t);
  a.call('computeDerived');
  a.call('buildUI');
  const doc = a.dom.window.document, dialogs = a.dom.window.HTMLDialogElement.prototype;
  dialogs.showModal = function() { this.open = true; };
  dialogs.close = function() { this.open = false; };
  await a.call('setSetting','devRatingView','preview');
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

test('Follow engine uses the actual build, preserves both accuracies and keeps research out of saved scores', async t => {
  const {s,a} = game(t);
  const old = game(t,'nnue',false).s;
  const panel = a.dom.window.document.createElement('div');
  const loads = [];
  let runs = 0;
  const lab = createRatingComparison(()=>{},()=>assert.fail('unexpected E284'),async mode => {
    loads.push(mode);
    return () => {
      runs++;
      const peer = {value:1710,percentile:.86,effectiveSides:125,nearby:55,extrapolated:false};
      return {peers:{w:peer,b:{...peer,nearby:0,extrapolated:true}},moves:{w:{value:970},b:{value:2310,assumed:true}}};
    };
  });
  const never = () => assert.fail('unexpected extra worker');
  const fill = () => lab.fill(panel,s,calibration,never);
  const show = c => lab.detail(s,calibration,c,'linked');
  s.settings.devRatingView = 'linked';
  s.settings.enginePath = 'nnue';
  s.players.b.rating = 3200;
  s.calibrated = calibratedReview(s.positions,s.bests,calibration,s.players);
  s.calibrated.w.accuracy = 91.12;
  const before = structuredClone([s.calibrated,s.bests]);
  lab.prepare(s,calibration,never);
  assert.equal(show('w').pending,true);
  await settle();
  lab.prepare(s,calibration,never);
  fill();
  assert.match(panel.textContent,/requested build differs/);
  assert.equal(show('w').estimate,1700);
  assert.equal(show('w').variant,'peers');
  assert.equal(show('b').estimate,2300);
  assert.match(show('b').fallback,/nearby/);
  assert.equal(show('b').inputs,'Assumed 3+0');
  assert.equal(runs,1);
  assert.deepEqual(structuredClone([s.calibrated,s.bests]),before);
  lab.reset();
  s.bests = old.bests;
  s.calibrated = old.calibrated;
  s.calibrated.w.accuracy = 88.28;
  lab.prepare(s,calibration,never);
  fill();
  assert.deepEqual(show('w'),lab.detail(s,calibration,'w','preview'));
  assert.match(panel.textContent,/SF19 test1700RMS Peers2300E315/);
  assert.match(panel.textContent,/Δ accuracy\+2.8 pp/);
  assert.deepEqual(loads,['context']);
  s.settings.ratingMode = 'moves';
  fill();
  assert.match(panel.textContent,/Δ accuracy/);
  assert.doesNotMatch(panel.textContent,/SF19 test/);
  s.positions = [...s.positions];
  fill();
  assert.doesNotMatch(panel.textContent,/Δ accuracy|SF19 ·/);
});

test('Follow engine loads only on complete evidence and retries a failed local model without reanalysis', async t => {
  const {s} = game(t);
  s.settings.ratingMode = 'moves';
  s.settings.devRatingView = 'linked';
  let attempts = 0;
  const lab = createRatingComparison(()=>{},undefined,async mode => {
    assert.equal(mode,'moves');
    if (++attempts===1) throw Error('missing');
    return () => ({peers:{},moves:{w:{value:1298}}});
  });
  const show = () => lab.detail(s,calibration,'w','linked');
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

test('Compare engines respects the switch warning and selecting the active engine only changes the view', async t => {
  const {a,s} = game(t,'nnue',false);
  a.call('computeDerived');
  a.call('buildUI');
  const doc = a.dom.window.document;
  a.call('toggleSettings');
  a.call('selectSettingsCategory','developer');
  [...doc.querySelectorAll('.set-sect-head')].find(b => b.textContent === 'Engine').click();
  const gen = s.batchGen, key = a.call('analysisSettingsKey');
  doc.querySelector('[data-compare-build=sf19lite]').click();
  doc.querySelector('.calibration-warning-actions button:first-child').click();
  await settle();
  assert.equal(s.settings.devRatingView,'current');
  assert.equal(s.settings.enginePath,'nnue');
  doc.querySelector('[data-compare-build=nnue]').click();
  await settle();
  assert.equal(a.store.settings.devRatingView,'linked');
  assert.equal(s.batchGen,gen);
  assert.equal(a.call('analysisSettingsKey'),key);
  assert.equal(doc.querySelector('[data-compare-mode=context]').getAttribute('aria-pressed'),'true');
  assert.equal(doc.querySelectorAll('.match-count').length,2);
  assert.match(doc.querySelector('.rating-comparison').textContent,/SF18 rating/);
});
