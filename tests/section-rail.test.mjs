import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {app, deferred, loadGame, settle} from './helpers/app.mjs';
import {createSectionRail, SECTIONS} from '../lib/section-rail.js';
import {ProfileWorkspace} from '../lib/profile/workspace.js';
import {settledRect} from '../lib/profile/transition.js';

function review(t) {
  const a = app(t); loadGame(a, '1. e4 e5 2. Nf3 Nc6');
  a.call('computeDerived'); a.call('buildUI'); a.call('renderAll');
  a.state.settings.profileDepth = 'off';
  t.after(() => { a.run('profileWorkspace')?.close(); a.run('learningWorkspace')?.close(); });
  return a;
}
const current = doc => doc.querySelector('.section-btn[aria-current="page"]')?.dataset.section;

test('section rail: Review, Learn and Playstyle in that order, Review current on open', t => {
  const a = review(t), doc = a.dom.window.document;
  const buttons = [...doc.querySelectorAll('.section-rail .section-btn')];
  assert.deepEqual(buttons.map(b => b.textContent), ['Review', 'Learn', 'Playstyle']);
  assert.equal(current(doc), 'review');
  assert.deepEqual([...doc.querySelectorAll('.topbar-right button')].map(b => b.getAttribute('aria-label')),
    ['Flip board', 'Share game (copy link)', 'Credits & attributions', 'Settings', 'Language: English']);
});

test('section rail: each button opens its section and marks it current; Review returns', async t => {
  const a = review(t), doc = a.dom.window.document;
  const click = id => doc.querySelector(`.section-btn[data-section="${id}"]`).click();
  click('playstyle'); for (let i = 0; i < 6; i++) await settle();
  assert.ok(a.run('profileWorkspace'));
  assert.equal(current(doc), 'playstyle');
  click('review'); for (let i = 0; i < 6; i++) await settle();
  assert.equal(a.run('profileWorkspace'), null);
  assert.equal(current(doc), 'review');
  click('learn'); for (let i = 0; i < 6; i++) await settle();
  assert.ok(a.run('learningWorkspace'));
  assert.equal(current(doc), 'learn');
  click('review'); await a.run('learningWorkspace')?.close();
  assert.equal(current(doc), 'review');
  assert.equal(doc.activeElement, doc.querySelector('[data-section="review"]'));
});

test('section rail: the latest click wins while Playstyle is opening', async t => {
  const a = review(t), doc = a.dom.window.document;
  const identity = deferred(), started = deferred();
  const storage = a.context.browserAPI.storage.local, get = storage.get;
  storage.get = async key => {
    if (Array.isArray(key)) { started.resolve(); await identity.promise; }
    return get(key);
  };
  const click = id => doc.querySelector(`.section-btn[data-section="${id}"]`).click();
  click('playstyle');
  await started.promise;
  click('learn');
  click('review');
  assert.equal(current(doc), 'review');
  identity.resolve();
  for (let i = 0; i < 6; i++) await settle();
  assert.equal(a.run('profileWorkspace === null && learningWorkspace === null'), true);
  assert.equal(current(doc), 'review');
});

test('section rail: Playstyle opens after a click while Learn is loading', async t => {
  const a = review(t), doc = a.dom.window.document;
  const learning = deferred(), started = deferred();
  const load = a.context.loadLearningWorkspace;
  a.replace('loadLearningWorkspace', async () => { started.resolve(); await learning.promise; return load(); });
  const click = id => doc.querySelector(`.section-btn[data-section="${id}"]`).click();
  click('learn');
  await started.promise;
  click('playstyle');
  assert.equal(current(doc), 'playstyle');
  learning.resolve();
  const arrived = () => a.run('profileWorkspace !== null && learningWorkspace === null');
  for (let i = 0; i < 200 && !arrived(); i++) await new Promise(resolve => setTimeout(resolve, 5));
  assert.equal(arrived(), true);
  assert.equal(current(doc), 'playstyle');
});

test('section rail: Playstyle and Learn hand over directly, without fading the review back in', async t => {
  const a = review(t), doc = a.dom.window.document;
  const click = id => doc.querySelector(`.section-btn[data-section="${id}"]`).click();
  click('playstyle'); for (let i = 0; i < 6; i++) await settle();
  // Spy on the base class, so every design subclass has to pass the option on.
  const closes = [], close = ProfileWorkspace.prototype.close;
  ProfileWorkspace.prototype.close = function (options) { closes.push(options); return close.call(this, options); };
  t.after(() => { ProfileWorkspace.prototype.close = close; });
  // The profile stays up while learning loads, then hands over as learning mounts.
  click('learn');
  for (let i = 0; i < 200 && a.run('profileWorkspace'); i++) { await settle(); await new Promise(resolve => setTimeout(resolve, 5)); }
  assert.deepEqual(closes.map(options => options?.handoff), [true]);
  assert.equal(a.run('profileWorkspace'), null);
  assert.ok(a.run('learningWorkspace'));
  assert.equal(current(doc), 'learn');
});

test('section rail: Learn stays mounted while Playstyle reads the player identity', async t => {
  const a = review(t), doc = a.dom.window.document;
  await a.call('selectSection','learn');
  const identity = deferred(), started = deferred();
  const storage = a.context.browserAPI.storage.local, get = storage.get;
  storage.get = async key => {
    if (Array.isArray(key)) { started.resolve(); await identity.promise; }
    return get(key);
  };
  const handoff = a.call('selectSection','playstyle');
  await started.promise;
  assert.equal(current(doc),'playstyle');
  assert.ok(doc.querySelector('.has-learning'));
  identity.resolve();
  await handoff;
  assert.ok(doc.querySelector('.has-profile'));
  assert.equal(a.run('learningWorkspace'),null);
});

test('section rail: clicking the current section only acknowledges it', async t => {
  const a = review(t), doc = a.dom.window.document;
  const button = doc.querySelector('.section-btn[data-section="review"]');
  button.click(); await settle();
  assert.equal(a.run('profileWorkspace'), null);
  assert.equal(a.run('learningWorkspace'), null);
  assert.equal(current(doc), 'review');
});

test('section rail: moves below the header without room and returns beside the panels', () => {
  const dom = new JSDOM('<!doctype html><body></body>', {pretendToBeVisual: true});
  const {document} = dom.window;
  Object.defineProperty(dom.window, 'innerWidth', {value: 1366, configurable: true});
  Object.defineProperty(dom.window, 'innerHeight', {value: 657, configurable: true});
  const picked = [];
  const rail = createSectionRail({document, onSelect: id => picked.push(id)});
  document.body.append(rail.element);
  rail.set('learn', {animate: false});
  assert.equal(rail.current, 'learn');
  assert.equal(rail.buttons.get('learn').getAttribute('aria-current'), 'page');
  assert.equal(rail.buttons.get('review').getAttribute('aria-current'), null);
  assert.equal(rail.place({left: 714, top: 101, right: 1210, bottom: 633, width: 496, height: 532}), true);
  assert.equal(rail.element.hidden, false);
  assert.equal(rail.element.style.top, '101px');
  assert.equal(rail.element.style.height, '532px');
  assert.ok(parseFloat(rail.element.style.left) > 1210);
  Object.defineProperty(dom.window, 'innerWidth', {value: 1000, configurable: true});
  const narrow = {left: 57, top: 64, right: 953, bottom: 650, width: 896, height: 586};
  assert.equal(rail.place(narrow, {top: 52}), false);
  assert.equal(rail.element.hidden, false);
  assert.equal(rail.element.classList.contains('is-compact'), true);
  assert.equal(rail.element.style.top, '52px');
  assert.equal(rail.current, 'learn');
  rail.buttons.get('playstyle').click();
  assert.deepEqual(picked, ['playstyle']);
  assert.equal(rail.place(narrow, {hidden: true}), false);
  assert.equal(rail.element.hidden, true);
  Object.defineProperty(dom.window, 'innerWidth', {value: 1366, configurable: true});
  assert.equal(rail.place({left: 714, top: 101, right: 1210, bottom: 633, width: 496, height: 532}), true);
  assert.equal(rail.element.classList.contains('is-compact'), false);
  assert.deepEqual(SECTIONS.map(s => s.id), ['review', 'learn', 'playstyle']);
});

test('settledRect measures where an animated node comes to rest and leaves the animation as it was', () => {
  const at = {value: 0};
  const animation = {playState: 'running', get currentTime() { return at.value; }, set currentTime(v) { at.value = v; }, effect: {getComputedTiming: () => ({endTime: 720})}};
  const node = {getAnimations: () => [animation], getBoundingClientRect: () => ({top: at.value === 720 ? 101 : 91})};
  at.value = 300;
  assert.equal(settledRect(node).top, 101);
  assert.equal(at.value, 300);
  assert.equal(settledRect({getBoundingClientRect: () => ({top: 5})}).top, 5);
});
