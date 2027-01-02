import test from 'node:test';
import assert from 'node:assert/strict';
import {app, loadGame} from './helpers/app.mjs';

function review(t) {
  const a = app(t); loadGame(a, '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5');
  Object.assign(a.state.settings, {classifyLines: 1, engineLines: 1});
  a.state.meSide = 'b';
  a.state.settings.accuracyDesign = 'phases';
  a.call('computeDerived'); a.call('buildUI');
  for (const side of ['w', 'b']) for (const key of Object.keys(a.state.counts[side])) a.state.counts[side][key] = 0;
  Object.assign(a.state.counts.b, {best: 2, blunder: 1});
  Object.assign(a.state.counts.w, {best: 1, inacc: 2});
  a.state.classif = [null, 'best', 'best', 'inacc', 'best', 'inacc', 'blunder'];
  a.call('setAccuracyPage', 1);
  return a;
}

test('Move quality has one design: Old and a saved Original choice show the distribution', async t => {
  const a = review(t), doc = a.dom.window.document;
  await a.call('applyUiSetup', 'old');
  assert.equal(a.store.settings.accuracyQualityDesign, 'distribution');
  assert.equal(doc.querySelectorAll('.qbreak-row').length, 7, 'Old’s Original overview keeps its compact breakdown');
  await a.call('setSetting', 'accuracyDesign', 'phases-modern');
  a.call('setAccuracyPage', 1);
  assert.equal(doc.querySelector('.acc-quality').dataset.qualityDesign, 'distribution');
  assert.equal(doc.querySelectorAll('.quality-distribution .qbreak-row').length, 10);
  assert.equal(doc.querySelector('.qbreak-toggle'), null);
  await a.call('setSetting', 'accuracyQualityDesign', 'original');
  assert.equal(a.store.settings.accuracyQualityDesign, 'distribution');
  const restored = app(t, {url: 'https://extension.test/analysis.html?workspace=blank'});
  restored.replace('resetSettingsForRelease', async () => {});
  restored.store.settings = {accuracyDesign: 'phases-modern', accuracyQualityDesign: 'original'};
  await restored.start(); restored.call('setAccuracyPage', 1);
  assert.equal(restored.state.settings.accuracyQualityDesign, 'distribution');
  assert.equal(restored.store.settings.accuracyQualityDesign, 'distribution');
  assert.ok(restored.dom.window.document.querySelector('.quality-distribution'));
});

for (const design of ['phases-modern', 'pages', 'original']) {
  test(design + ': unavailable Great counts explain the line requirement and react to live changes', async t => {
    const a = review(t), S = a.state, doc = a.dom.window.document;
    S.settings.accuracyDesign = design;
    S.analyzing = true;
    a.call('renderStats');
    const row = () => doc.querySelector('.qbreak [data-category="great"]').closest('.qbreak-row');
    const values = () => [...row().querySelectorAll('.ct')].map(button => button.textContent);
    const tip = () => doc.querySelector('.q-tip.show .q-tip-body');
    assert.deepEqual(values(), ['—', '—']);
    assert.equal(row().tagName, 'BUTTON');
    assert.equal(row().querySelector('button'), null);
    row().dispatchEvent(new a.dom.window.MouseEvent('mouseenter'));
    assert.match(tip().textContent, /add a second analysis line/);
    row().dispatchEvent(new a.dom.window.MouseEvent('mouseleave'));
    assert.equal(tip(), null);
    row().focus();
    assert.ok(tip().textContent.startsWith(row().getAttribute('aria-description')));
    a.call('renderStats');
    assert.deepEqual(values(), ['—', '—']);
    for (const lines of [2, 3]) {
      await a.call('setEngineSetting', 'classifyLines', lines);
      assert.equal(tip(), null);
      assert.deepEqual(values(), ['0', '0']);
      S.counts.b.great = 1;
      a.call('renderStats');
      assert.deepEqual(values(), ['1', '0']);
      assert.equal(row().querySelector('.ct.left').disabled, false);
    }
    await a.call('setEngineSetting', 'classifyLines', 1);
    assert.deepEqual(values(), ['—', '—']);
  });
}

test('the Great shortcut saves exactly two lines and returns to ordinary move navigation', async t => {
  const a = review(t), S = a.state, doc = a.dom.window.document;
  a.replace('schedulePanelPrecalculation', () => {});
  a.replace('requestPanelLines', () => {});
  a.replace('scheduleReanalyze', () => { throw Error('Must retain the scoring pass'); });
  const great = () => doc.querySelector('.qbreak [data-category="great"]');
  const shortcut = great().closest('button');
  a.run('UI.engine.replaceChildren(el("button", {class: "engine-minimal-add"}))');
  shortcut.focus();
  assert.equal(doc.querySelector('.q-tip.show .q-tip-body').textContent,
    'Click here to add a second analysis line and detect Great moves.');
  shortcut.querySelector('.ct.left').click();
  shortcut.click();
  await a.run('_settingsWriteQueue');
  assert.equal(S.settings.classifyLines, 2);
  assert.equal(a.store.settings.engineLines, 2);
  assert.equal(a.store.settings.classifyLines, 2);
  assert.equal(great().closest('button'), null);
  assert.equal(doc.activeElement, great());
  great().click();
  S.counts.b.great = 1;
  S.classif[2] = 'great';
  a.call('renderStats');
  let ply; a.replace('gotoMainline', value => { ply = value; });
  great().closest('.qbreak-row').querySelector('.ct.left').click();
  assert.equal(ply, 2);
  assert.equal(S.settings.classifyLines, 2);
  await a.call('setEngineSetting', 'classifyLines', 3);
  shortcut.click();
  great().click();
  assert.equal(S.settings.classifyLines, 3);
});

test('distribution uses each player’s classified total and preserves category navigation', t => {
  const a = review(t), doc = a.dom.window.document;
  assert.equal(doc.querySelector('.acc-quality').dataset.qualityDesign, 'distribution');
  assert.deepEqual([...doc.querySelectorAll('[data-quality-total]')].map(node => [node.dataset.qualityTotal, node.textContent]), [['b', '3'], ['w', '3']]);
  assert.equal(doc.querySelectorAll('.quality-spectrum i').length, 20);
  assert.ok(Math.abs(parseFloat(doc.querySelector('[data-quality-segment="b-best"]').style.width) - 200 / 3) < .0001);
  const row = doc.querySelector('[data-category="inacc"]').closest('.qbreak-row');
  assert.ok(Math.abs(parseFloat(row.style.getPropertyValue('--share-right')) - 200 / 3) < .0001);
  assert.equal(row.style.getPropertyValue('--share-left'), '0%');
  assert.equal(row.querySelector('.ct.left').disabled, true);
  let ply; a.replace('gotoMainline', value => { ply = value; });
  row.querySelector('.ct:not(.left)').click(); assert.equal(ply, 3);
});

test('live counts, distribution and totals update in place while focus and aliases survive', t => {
  const a = review(t), doc = a.dom.window.document;
  a.state.analyzing = true; a.call('renderStats');
  const count = doc.querySelector('[data-category="best"]').closest('.qbreak-row').querySelector('.ct.left');
  count.focus();
  a.state.counts.b.best = 5; a.call('renderStats');
  assert.equal(doc.activeElement, count); assert.equal(count.textContent, '5');
  assert.equal(doc.querySelector('[data-quality-total="b"]').textContent, '6');
  assert.match(doc.querySelector('[data-quality-total="b"]').getAttribute('aria-label'), /so far/);
  assert.ok(Math.abs(parseFloat(doc.querySelector('[data-quality-segment="b-best"]').style.width) - 500 / 6) < .0001);
  a.call('setCategoryName', 'best', 'Top choice');
  assert.equal(doc.querySelector('[data-category="best"] .nm').textContent, 'Top choice');
  a.call('renderStats'); assert.match(count.getAttribute('aria-label'), /Top choice/);
});

test('page design choices save independently, restore on startup and reset with Visual settings', async t => {
  const a = review(t), doc = a.dom.window.document;
  const before = JSON.stringify({acc: a.state.acc, classif: a.state.classif, idx: a.state.idx, layout: a.state.layout});
  a.replace('scheduleReanalyze', () => { throw Error('Visual changes must not reanalyze'); });
  assert.equal(a.state.settings.accuracyDesign, 'phases');
  await a.call('setSetting', 'accuracyDesign', 'pages');
  assert.equal(doc.querySelector('.acc-quality').dataset.qualityDesign, 'distribution');
  assert.ok(doc.querySelector('.quality-summary'));
  assert.equal(a.store.settings.accuracyDesign, 'pages');
  assert.equal(JSON.stringify({acc: a.state.acc, classif: a.state.classif, idx: a.state.idx, layout: a.state.layout}), before);
  const restored = app(t, {url: 'https://extension.test/analysis.html?workspace=blank'});
  restored.replace('resetSettingsForRelease', async () => {});
  restored.store.settings = {accuracyDesign: 'phases', accuracyQualityDesign: 'distribution', accuracyAdvancedDesign: 'original'};
  await restored.start(); restored.call('setAccuracyPage', 1);
  assert.equal(restored.dom.window.document.querySelector('.acc-quality').dataset.qualityDesign, 'distribution');
  await restored.call('resetVisualSettings');
  assert.equal(restored.store.settings.accuracyQualityDesign, 'distribution');
  assert.equal(restored.store.settings.accuracyAdvancedDesign, 'original');
  restored.call('setAccuracyPage', 1);
  assert.equal(restored.dom.window.document.querySelectorAll('.quality-distribution .qbreak-row').length, 10);
});

test('empty distributions show zero totals and no fabricated category shares', t => {
  const a = review(t), doc = a.dom.window.document;
  for (const side of ['w', 'b']) for (const key of Object.keys(a.state.counts[side])) a.state.counts[side][key] = 0;
  a.call('renderStats');
  assert.deepEqual([...doc.querySelectorAll('[data-quality-total]')].map(node => node.textContent), ['0', '0']);
  assert.ok([...doc.querySelectorAll('.quality-spectrum i')].every(node => node.style.width === '0%'));
  assert.ok([...doc.querySelectorAll('.qbreak-row button.ct')].every(node => node.disabled));
});

test('Modern distribution omits the summary and retains live shares, counts and category links', async t => {
  const a = review(t), doc = a.dom.window.document;
  await a.call('setSetting', 'accuracyDesign', 'phases-modern');
  assert.equal(doc.querySelector('.quality-summary'), null);
  assert.equal(doc.querySelectorAll('.qbreak-row').length, 10);
  const row = doc.querySelector('[data-category="best"]').closest('.qbreak-row');
  assert.ok(Math.abs(parseFloat(row.style.getPropertyValue('--share-left')) - 200 / 3) < .0001);
  a.state.analyzing = true; a.call('renderStats');
  const count = doc.querySelector('[data-category="best"]').closest('.qbreak-row').querySelector('.ct.left');
  count.focus(); a.state.counts.b.best = 5; a.call('renderStats');
  assert.equal(doc.activeElement, count); assert.equal(count.textContent, '5');
  assert.ok(Math.abs(parseFloat(count.parentElement.style.getPropertyValue('--share-left')) - 500 / 6) < .0001);
  let ply; a.replace('gotoMainline', value => { ply = value; });
  count.click(); assert.equal(ply, 2);
});

test('repeated category count clicks cycle through each player’s moves and wrap', t => {
  const a = review(t), S = a.state, doc = a.dom.window.document;
  S.classif = [null, 'best', 'blunder', 'blunder', 'best', 'blunder', 'blunder'];
  S.counts.b.blunder = 2; S.counts.w.blunder = 2;
  {
    a.call('renderStats');
    const row = doc.querySelector('.qbreak-row [data-category="blunder"]').closest('.qbreak-row');
    for (const [selector, plies] of [['.ct.left', [2, 6, 2]], ['.ct:not(.left)', [3, 5, 3]]]) {
      a.call('go', 0);
      for (const ply of plies) { row.querySelector(selector).click(); assert.equal(S.idx, ply); }
    }
  }
});

test('category cycling restarts after other navigation, changing category or loading a game', t => {
  const a = review(t), S = a.state, doc = a.dom.window.document;
  const count = () => doc.querySelector('[data-category="best"]').closest('.qbreak-row').querySelector('.ct.left');
  count().click(); assert.equal(S.idx, 2);
  a.call('go', 4); count().click(); assert.equal(S.idx, 2);
  count().click(); assert.equal(S.idx, 4);
  doc.querySelector('.qbreak-row [data-category="blunder"]').closest('.qbreak-row').querySelector('.ct.left').click();
  count().click(); assert.equal(S.idx, 2);
  loadGame(a, '1. d4 d5 2. c4 e6');
  S.classif = [null, 'best', 'best', 'best', 'best'];
  a.call('renderStats'); count().click(); assert.equal(S.idx, 2);
});

test('pointer clicks release category count focus while keyboard activation retains it', t => {
  const a = review(t), doc = a.dom.window.document;
  const count = doc.querySelector('[data-category="best"]').closest('.qbreak-row').querySelector('.ct.left');
  count.focus();
  count.dispatchEvent(new a.dom.window.MouseEvent('click', {bubbles: true, detail: 1}));
  assert.equal(doc.activeElement, doc.body);
  assert.equal(a.state.idx, 2);
  count.focus(); count.click();
  assert.equal(doc.activeElement, count);
  assert.equal(a.state.idx, 4);
});
