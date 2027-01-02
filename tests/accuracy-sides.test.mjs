import test from 'node:test';
import assert from 'node:assert/strict';
import {app, loadGame} from './helpers/app.mjs';
import {createOverviewReveal} from '../lib/overview-reveal.js';
import {SIDES_DESIGNS, sidesOrder} from '../lib/accuracy-sides.js';

function review(t, meSide = 'w') {
  const a = app(t); loadGame(a, '1. e4 e5 2. Nf3 Nc6');
  a.state.players.w.name = 'Anna'; a.state.players.b.name = 'Ben';
  a.state.meSide = meSide;
  a.call('computeDerived'); a.call('buildUI'); a.call('renderAll');
  a.state.settings.uiAnim = false;
  a.state.acc = {w: 87.6, b: 72.4};
  for (const [phase, w, b] of [['opening', 96.2, 87.9], ['middlegame', 43.8, 64.5], ['endgame', 76.9, null]]) {
    a.state.gameStats.w.phases[phase] = {accuracy: w, decisions: 8};
    a.state.gameStats.b.phases[phase] = {accuracy: b, decisions: b == null ? 0 : 8};
  }
  return a;
}

test('the reviewed player is on the left, and at the bottom in rows', () => {
  const sides = ['b', 'w'];
  assert.deepEqual(SIDES_DESIGNS.map(design => sidesOrder(design, sides)), [['b', 'w'], ['w', 'b'], ['b', 'w']]);
  assert.deepEqual(sides, ['b', 'w'], 'The shared order is not reversed in place');
});

for (const design of SIDES_DESIGNS) for (const meSide of ['w', 'b']) {
  test(`${design} gives each player's results the colour of their pieces, reviewing ${meSide}`, async t => {
    const a = review(t, meSide), doc = a.dom.window.document;
    await a.call('setSetting', 'accuracyDesign', design);
    const panel = doc.querySelector('.accuracy-panel');
    const order = sidesOrder(design, [meSide, meSide === 'w' ? 'b' : 'w']);
    assert.equal(panel.dataset.first, order[0]);
    const texts = selector => [...panel.querySelectorAll(selector)].map(node => node.textContent);
    const pick = values => order.map(side => values[side]);
    assert.deepEqual(texts('.acc-name'), pick({w: 'Anna', b: 'Ben'}));
    assert.deepEqual(texts('.acc-val'), pick({w: '87.6', b: '72.4'}));
    assert.deepEqual(texts('[data-phase="opening"] strong'), pick({w: '96.2', b: '87.9'}));
    assert.deepEqual(texts('[data-phase="endgame"] strong'), pick({w: '76.9', b: '—'}));
    assert.deepEqual([...panel.querySelectorAll('[data-phase="endgame"] .sides-fill')].map(node => node.style.width), pick({w: '76.9%', b: '0%'}));
    assert.equal(panel.querySelectorAll('.acc-elo').length, 2);
    const kings = [...panel.querySelectorAll('.sides-king')].map(node => node.getAttribute('src').match(/(\w)K\.svg$/)[1]);
    assert.deepEqual(kings, design === 'sides-bars' ? [] : order);
    if (design === 'sides-bars') {
      assert.deepEqual([...panel.querySelectorAll('.sides-fill-overall')].map(node => node.style.width), pick({w: '87.6%', b: '72.4%'}));
    }
    // Quality and Advanced keep the reviewed player on the left in every design.
    a.call('setAccuracyPage', 1);
    assert.equal(doc.querySelector('.accuracy-panel').dataset.first, meSide);
    assert.equal(doc.querySelector('.acc-players .acc-name').textContent, meSide === 'w' ? 'Anna' : 'Ben');
    a.call('setAccuracyPage', 0);
    await a.call('setSetting', 'accuracyDesign', 'phases-modern');
    assert.equal(doc.querySelector('.accuracy-sides,[data-first],.sides-fill'), null, 'Default is unchanged');
  });
}

test('rows and bars refresh both ratings in place, in their own order', async t => {
  for (const design of ['sides-rows', 'sides-bars']) {
    const a = review(t), doc = a.dom.window.document;
    await a.call('setSetting', 'accuracyDesign', design);
    const before = doc.querySelector('.phase-rating').innerHTML;
    assert.equal(a.call('refreshOverviewRating'), true);
    assert.equal(doc.querySelector('.phase-rating').innerHTML, before);
  }
});

test('bars grow with their numbers and settle on the exact score', async t => {
  const a = review(t), doc = a.dom.window.document;
  await a.call('setSetting', 'accuracyDesign', 'sides-bars');
  const panel = doc.querySelector('.accuracy-panel'), frames = [];
  const reveal = createOverviewReveal({requestFrame: callback => frames.push(callback), cancelFrame: () => {}});
  const overall = panel.querySelector('.sides-fill-overall'), phase = panel.querySelector('[data-phase] .sides-fill');
  reveal.mount(panel, {game: {}, key: 'phases already shown', includePhases: false});
  assert.equal(parseFloat(overall.style.width), 0);
  assert.equal(phase.style.width, '96.2%', 'Phases that already counted up stay put');
  frames.shift()(0); frames.shift()(600);
  assert.ok(parseFloat(overall.style.width) > 0 && parseFloat(overall.style.width) < 87.6);
  frames.shift()(1200);
  assert.equal(overall.style.width, '87.6%');
});
