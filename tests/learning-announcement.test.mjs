import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {claimLearningAnnouncement, claimDeferredExplanations, mountLearningAnnouncement, INTRO_STEPS,
  INTRO_TOUR_SEEN as seen, INTRO_EXPLANATIONS_PENDING as pending, INTRO_NEW_INSTALL as newInstall} from '../lib/learning-announcement.js';
const legacy = ['learningAnnouncement:puzzles:seen', 'learningAnnouncement:puzzles:disabled'];
import {app, loadGame, settle} from './helpers/app.mjs';

// A new installation unless `installed` is false (the background page sets the marker on install).
function persistence({installed = true} = {}) {
  const data = installed ? {[newInstall]: true} : {}, backup = new Map();
  let pending = Promise.resolve();
  const storage = {
    async get(keys) { return Object.fromEntries(keys.map(key => [key, data[key]])); },
    async set(values) { Object.assign(data, structuredClone(values)); },
  };
  const local = {getItem: key => backup.get(key) ?? null, setItem: (key, value) => backup.set(key, value)};
  // Simulate a shared origin lock across independently mounted extension tabs.
  const locks = {request(name, callback) {
    assert.equal(name, 'chess-review-learning-announcement');
    const result = pending.then(callback); pending = result.catch(() => {}); return result;
  }};
  return {storage, local, locks, data, backup};
}

test('claim persists before showing and never repeats, after settings resets or later updates', async () => {
  const p = persistence();
  assert.equal(await claimLearningAnnouncement(p), true);
  assert.equal(p.data[seen], true); assert.equal(p.backup.get(seen), 'true');
  assert.equal(await claimLearningAnnouncement(p), false);
  Object.assign(p.data, {settings: {}, layout: null, 'learning:v1': {}, settingsResetFor040: true});
  assert.equal(await claimLearningAnnouncement(p), false);
  p.backup.clear(); // Extension storage alone survives a browser restart.
  assert.equal(await claimLearningAnnouncement(p), false);
});

test('simultaneous first opens in different windows claim exactly once', async () => {
  const p = persistence();
  const results = await Promise.all(Array.from({length: 12}, () => claimLearningAnnouncement(p)));
  assert.equal(results.filter(Boolean).length, 1);
});

test('the independent local backup suppresses a lost extension marker', async () => {
  const p = persistence(); await claimLearningAnnouncement(p); delete p.data[seen];
  assert.equal(await claimLearningAnnouncement(p), false);
});

test('updating users, without the new-install marker, never claim the intro', async () => {
  for (const marker of [undefined, ...legacy]) {
    const p = persistence({installed: false});
    if (marker) p.data[marker] = true;
    assert.equal(await claimLearningAnnouncement(p), false, marker || 'no marker');
    assert.equal(p.data[seen], undefined); assert.equal(p.backup.get(seen), undefined);
  }
  const p = persistence({installed: false}); p.data[newInstall] = 'true';
  assert.equal(await claimLearningAnnouncement(p), false, 'Only a saved true counts');
});

test('an engine card left waiting from an earlier tour is dropped for updating users', async () => {
  const updating = persistence({installed: false}); updating.data[pending] = true;
  assert.equal(await claimDeferredExplanations(updating), 'done');
  assert.equal(updating.data[pending], true, 'Nothing is written');
  const fresh = persistence(); fresh.data[pending] = true;
  assert.equal(await claimDeferredExplanations(fresh), 'show');
  assert.equal(fresh.data[pending], false);
});

test('a page mounted for an updating user shows nothing and stores nothing', async t => {
  const p = setup(t, {shared: persistence({installed: false})}), controller = p.mount();
  await controller.ready; await settle();
  assert.equal(p.card(), null); assert.equal(p.data[seen], undefined);
  assert.deepEqual(p.settingsChanges, []);
});

for (const failure of ['read', 'write', 'readback', 'missing-write', 'local-read', 'lock', 'missing-lock']) {
  test(`persistence failure ${failure} fails closed without showing an unrecorded intro`, async () => {
    const p = persistence(); let reads = 0;
    if (failure === 'read') p.storage.get = async () => {throw Error('read failed');};
    if (failure === 'write') p.storage.set = async () => {throw Error('write failed');};
    if (failure === 'readback') { const get = p.storage.get; p.storage.get = async keys => {if (++reads > 1) throw Error('readback failed'); return get(keys);}; }
    if (failure === 'missing-write') p.storage.set = async () => {};
    if (failure === 'local-read') p.local.getItem = () => {throw Error('blocked');};
    if (failure === 'lock') p.locks.request = async () => {throw Error('lock unavailable');};
    if (failure === 'missing-lock') p.locks = null;
    assert.equal(await claimLearningAnnouncement(p), false);
  });
}

test('a failed backup write still relies on confirmed extension persistence', async () => {
  const p = persistence(); p.local.setItem = () => {throw Error('quota');};
  assert.equal(await claimLearningAnnouncement(p), true);
  assert.equal(await claimLearningAnnouncement(p), false);
});

test('a hidden or closed page cannot claim while waiting for the origin lock', async () => {
  const p = persistence(); let eligible = true;
  const result = claimLearningAnnouncement({...p, eligible: () => eligible}); eligible = false;
  assert.equal(await result, false); assert.equal(p.data[seen], undefined);
});

function setup(t, {hidden = false, motion = false, game = true, navigate, shared, explanationsDelay = 0} = {}) {
  // Without a game, Insights holds the saved-games search and no explanations switch.
  const toggle = '<button class="ip-explanations-toggle" data-section="explanations"></button><button class="ip-close-game" data-section="close"></button>';
  const dom = new JSDOM(`<header class="topbar"></header><nav class="section-rail"><button class="section-btn" data-section="learn">Learn</button><button class="section-btn" data-section="playstyle">Playstyle</button></nav><div id="canvas"><button class="learn-entry-button">Solve Puzzles</button><div class="insight-panel">${game ? toggle : '<form class="archive-form"><input id="archive-username" data-section="name"><button class="archive-submit"></button></form>'}</div></div>`,
    {url: 'https://extension.test', pretendToBeVisual: true});
  // Tabs of one browser profile share extension storage and the origin lock.
  const p = shared || persistence();
  Object.defineProperty(dom.window.navigator, 'locks', {value: p.locks});
  let visibility = hidden ? 'hidden' : 'visible';
  Object.defineProperty(dom.window.document, 'visibilityState', {get: () => visibility});
  const settingsChanges = [];
  // The paced engine demonstration has its own test against the real app.
  const mount = () => mountLearningAnnouncement({document: dom.window.document, storage: p.storage, motion: () => motion,
    navigate, explanationsDelay, setEngineExplanations: enabled => { settingsChanges.push(enabled); }});
  t.after(() => dom.window.close());
  const document = dom.window.document;
  return {...p, dom, document, mount, settingsChanges,
    card: () => document.querySelector('.learning-announcement'),
    highlighted: () => [...document.querySelectorAll('.learning-announcement-target')].map(button => button.dataset.section),
    loadGame() { document.querySelector('.insight-panel').innerHTML = toggle; },
    async watched() { await new Promise(resolve => dom.window.setTimeout(resolve, 150)); await settle(); },
    visible() { visibility = 'visible'; document.dispatchEvent(new dom.window.Event('visibilitychange')); }};
}

test('one card follows the real archive, engine, close game, Learn and Playstyle', async t => {
  const sections = [];
  const p = setup(t, {game: false, navigate: async section => {sections.push(section); return true;}});
  const controller = p.mount(); await controller.ready;
  const card = p.card();
  const check = (step, target) => {
    assert.equal(p.card(), card);
    assert.equal(controller.step, step);
    assert.equal(title(p), INTRO_STEPS[step].title);
    assert.deepEqual(p.highlighted(), [target]);
    assert.equal(card.querySelector('.learning-announcement-steps').getAttribute('aria-label'), 'Step ' + (step + 1) + ' of 6');
    assert.deepEqual([...card.querySelectorAll('i')].map(dot => dot.classList.contains('active')),INTRO_STEPS.map((_,i) => i===step));
    assert.deepEqual([...card.querySelectorAll('button:not([hidden])')].map(button => button.textContent), step < 2 ? [] : ['Next']);
  };
  check(0, 'name');
  assert.equal(p.document.activeElement, p.document.body);
  const input = p.document.querySelector('#archive-username');
  input.focus(); input.click(); input.value = 'TestUser';
  const results = p.document.createElement('div');
  results.className = 'archive-rows';
  p.document.querySelector('#canvas').append(results);
  results.textContent = 'No games'; await settle();
  check(0, 'name');
  assert.equal(p.document.activeElement,input);
  results.innerHTML = '<button class="archive-game" data-section="result"></button>';
  await settle(); check(1, 'result');
  results.setAttribute('aria-busy','true');
  results.replaceChildren(); await settle();
  assert.equal(title(p),'Pick a game','keep the step while changing months');
  results.removeAttribute('aria-busy'); await settle(); check(0, 'name');
  results.innerHTML = '<button class="archive-game" data-section="result"></button>';
  await settle(); check(1, 'result');
  results.firstChild.click(); results.replaceChildren(); input.remove(); await settle();
  assert.equal(title(p),'Pick a game','do not jump back to search while the board mounts');
  p.loadGame(); await settle(); check(2, 'explanations');
  assert.equal(p.data[pending],false);
  assert.deepEqual(p.settingsChanges,[false,true]);
  gotIt(p); check(3,'close');
  assert.match(card.querySelector('p').textContent,/return to your games/);
  gotIt(p); await settle(); check(4,'learn');
  gotIt(p); await settle(); check(5,'playstyle');
  gotIt(p); await settle();
  assert.deepEqual(sections,['learn','playstyle','review']);
  assert.equal(p.card(),null);
  assert.equal(p.document.querySelector('.learning-announcement-arrows'),null);
  assert.deepEqual(p.highlighted(),[]);
  const reopened = p.mount(); await reopened.ready;
  assert.equal(p.card(),null);
  assert.deepEqual(p.settingsChanges,[false,true]);
});

test('the engine step reveals the entire coach panel even if the switch is already on screen', async t => {
  const p = setup(t), win = p.dom.window;
  const panel = p.document.querySelector('.insight-panel');
  const toggle = panel.querySelector('.ip-explanations-toggle');
  toggle.getBoundingClientRect = () => ({top: win.innerHeight - 80, bottom: win.innerHeight - 50, height: 30});
  panel.getBoundingClientRect = () => ({top: win.innerHeight - 90, bottom: win.innerHeight + 70, height: 160});
  const calls = [];
  panel.scrollIntoView = options => calls.push(options);
  const controller = p.mount(); await controller.ready;
  assert.deepEqual(calls, [{block: 'center', behavior: 'instant'}]);
  controller.dispose();
});

test('a direct game skips search and starts the next card with section navigation without losing focus or skipping steps',async t=>{
  let finish;
  const p=setup(t,{navigate:()=>new Promise(resolve=>{finish=resolve;})});
  const controller=p.mount(); await controller.ready; await settle();
  assert.equal(title(p),'Engine explanations');
  assert.equal(p.card().querySelector('div').getAttribute('aria-label'),'Step 1 of 4');
  const button=p.card().querySelector('.learning-announcement-dismiss');
  button.focus(); button.click();
  assert.equal(title(p),'Close game');
  button.click(); button.click();
  assert.equal(title(p),'Learn with Chess Review','move on click while the section loads');
  assert.equal(button.getAttribute('aria-busy'),'true');
  finish(false); await settle();
  assert.equal(title(p),'Close game','failed navigation can be retried');
  button.click(); finish(true); await settle();
  assert.equal(title(p),'Learn with Chess Review');
  assert.equal(p.document.activeElement,button);
  button.click();
  assert.equal(title(p),'Your player profile');
  controller.close(); finish(true); await settle();
  assert.equal(p.card(),null);
});

test('the animated morph ignores rapid clicks and recovers if the animation never finishes',async t=>{
  const p=setup(t,{motion:true}), win=p.dom.window;
  win.Element.prototype.animate=()=>({finished:new Promise(()=>{}),cancel(){}});
  const controller=p.mount(); await controller.ready; await settle();
  gotIt(p); gotIt(p); gotIt(p);
  assert.equal(controller.step,1);
  assert.equal(title(p),'Close game');
  await new Promise(resolve=>win.setTimeout(resolve,620));
  gotIt(p); assert.equal(controller.step,2);
  assert.equal(title(p),'Learn with Chess Review');
  controller.dispose();
});

function engineApp(t, {motion = false, explanationsDelay = 0} = {}) {
  const a = app(t), p = persistence(), doc = a.dom.window.document;
  loadGame(a, '1. e4 e5'); a.state.settings.coach = 'old_soviet';
  a.call('computeDerived'); a.call('buildUI'); a.call('renderAll'); a.call('applySettings');
  Object.defineProperty(a.dom.window.navigator, 'locks', {value: {request: (name, callback) =>
    name === 'chess-review-settings' ? callback() : p.locks.request(name, callback)}});
  const changes = [];
  const controller = mountLearningAnnouncement({document: doc, storage: p.storage, motion: () => motion, explanationsDelay,
    setEngineExplanations: async enabled => { changes.push(enabled); await a.call('setCoachEngineReplies', enabled); }});
  t.after(() => controller.dispose());
  return {a, doc, changes, controller, gotIt: () => doc.querySelector('.learning-announcement-dismiss'),
    wait: ms => new Promise(resolve => a.dom.window.setTimeout(resolve, ms))};
}

test('engine explanations target keeps the live switch after Insights rerenders', async t => {
  const {a, doc, changes, controller, gotIt, wait} = engineApp(t, {explanationsDelay: 100}); await controller.ready;
  assert.ok(doc.querySelector('.learning-announcement'));
  assert.equal(a.call('engineExplanationsEnabled'), false);
  assert.ok(doc.querySelector('.coach-frame'));
  const liveSwitch = doc.querySelector('.ip-explanations-toggle');
  const button = gotIt(); button.focus();
  await wait(150); await settle();
  assert.equal(doc.activeElement, button, 'Saving the preference keeps keyboard focus on Next');
  assert.equal(doc.querySelector('.ip-explanations-toggle'), liveSwitch, 'The switch stays mounted so it can slide');
  assert.equal(doc.querySelector('.ip-explanations-toggle').getAttribute('aria-checked'), 'true');
  assert.ok(doc.querySelector('.ip-explanations-toggle.learning-announcement-target'));
  assert.equal(doc.querySelector('.coach-frame'), null);
  assert.equal(a.store.settings.coachEngineReplies, true);
  gotIt().click();
  assert.equal(doc.querySelector('.learning-announcement h2').textContent, 'Close game');
  assert.deepEqual(changes, [false, true]);
  assert.equal(a.call('engineExplanationsEnabled'), true);
});

test('trying the coach switch cancels the demo and preserves the player’s choice and tour step', async t => {
  const {a, doc, changes, controller, gotIt, wait} = engineApp(t, {explanationsDelay: 150});
  await controller.ready;
  const card = doc.querySelector('.learning-announcement');
  const toggle = doc.querySelector('.ip-explanations-toggle');
  const flip = async enabled => {
    toggle.querySelector('.ip-toggle-thumb').click();
    await a.run('_settingsWriteQueue'); await settle();
    assert.equal(doc.querySelector('.learning-announcement'), card);
    assert.equal(a.store.settings.coachEngineReplies, enabled);
    assert.equal(toggle.getAttribute('aria-checked'), String(enabled));
    assert.equal(!!doc.querySelector('.coach-frame'), !enabled);
  };
  await flip(true);
  await flip(false);
  await wait(200);
  assert.deepEqual(changes, [false], 'no delayed override');
  assert.equal(controller.step, 0);
  assert.ok(toggle.classList.contains('learning-announcement-target'));
  assert.equal(gotIt().hasAttribute('aria-disabled'), false);
  gotIt().click();
  await flip(true);
  await flip(false);
  assert.equal(controller.step, 1);
  assert.ok(doc.querySelector('.ip-close-game.learning-announcement-target'));
});

test('clicking the sliding demo switch turns it back off and keeps Next available', async t => {
  const {a, doc, changes, controller, gotIt, wait} = engineApp(t, {motion:true, explanationsDelay:100});
  await controller.ready;
  doc.querySelector('.coach-frame').classList.add('ready');
  const toggle = doc.querySelector('.ip-explanations-toggle');
  await wait(150);
  assert.equal(toggle.getAttribute('aria-checked'),'true');
  toggle.click();
  await a.run('_settingsWriteQueue'); await wait(400);
  assert.equal(toggle.getAttribute('aria-checked'),'false');
  assert.equal(a.store.settings.coachEngineReplies,false);
  assert.deepEqual(changes,[false]);
  gotIt().click();
  assert.equal(controller.step,1);
});

test('the engine card pauses, slides the switch on, lets the coach fall, then readies Next', async t => {
  const {a, doc, changes, controller, gotIt, wait} = engineApp(t, {motion: true, explanationsDelay: 200});
  a.dom.window.matchMedia = () => ({matches: false});
  await controller.ready;
  doc.querySelector('.coach-frame').classList.add('ready'); // jsdom never loads the portrait
  const title = () => doc.querySelector('.learning-announcement h2').textContent;

  for (let i = 0; i < 100 && title() !== 'Engine explanations'; i++) await wait(10);
  assert.equal(title(), 'Engine explanations');
  const live = doc.querySelector('.ip-explanations-toggle');
  assert.equal(live.getAttribute('aria-checked'), 'false', 'The switch is still off while the user finds it');
  assert.ok(doc.querySelector('.coach-frame'), 'The coach is still there');
  assert.deepEqual(changes, [false]);
  assert.equal(gotIt().getAttribute('aria-disabled'), 'true');
  gotIt().click();
  assert.ok(doc.querySelector('.learning-announcement'), 'Next waits for the demonstration');
  await wait(200);
  assert.equal(live.isConnected, true);
  assert.equal(live.getAttribute('aria-checked'), 'true', 'The switch on screen slides on before the setting is saved');
  assert.deepEqual(changes, [false], 'The setting changes once the slide has played');
  await wait(450); await settle();
  assert.deepEqual(changes, [false, true]);
  assert.equal(a.store.settings.coachEngineReplies, true);
  assert.equal(gotIt().getAttribute('aria-disabled'), 'true', 'Next waits while the coach falls');
  await wait(700);
  assert.equal(gotIt().hasAttribute('aria-disabled'), false);
  gotIt().click();
  assert.equal(title(), 'Close game');
  controller.close();
  assert.equal(doc.querySelector('.learning-announcement'), null);
});

test('a coach still loading for a new game arrives and is seen before the switch moves', async t => {
  const p = setup(t, {game: false, motion: true, explanationsDelay: 50}), win = p.dom.window;
  win.matchMedia = () => ({matches: false});
  const wait = ms => new Promise(resolve => win.setTimeout(resolve, ms));
  const controller = p.mount(); await controller.ready;

  p.loadGame();
  const coach = p.document.createElement('iframe'); coach.className = 'coach-frame'; p.document.body.append(coach);
  await p.watched(); await wait(300);
  assert.equal(title(p), 'Engine explanations');
  assert.equal(p.document.querySelector('.ip-explanations-toggle').getAttribute('aria-checked'), null, 'Nothing moves while the coach loads');
  coach.classList.add('ready'); await wait(400);
  assert.equal(p.document.querySelector('.ip-explanations-toggle').getAttribute('aria-checked'), null, 'The coach is seen first');
  await wait(800);
  assert.equal(p.document.querySelector('.ip-explanations-toggle').getAttribute('aria-checked'), 'true');
  await wait(400);
  assert.deepEqual(p.settingsChanges, [false, true]);
  controller.dispose();
});

test('skipping the engine card before the switch moves still turns explanations on at once', async t => {
  const {doc, changes, controller, gotIt} = engineApp(t, {explanationsDelay: 5000}); await controller.ready;
  gotIt().click(); await settle();
  assert.deepEqual(changes, [false]);
  doc.dispatchEvent(new doc.defaultView.KeyboardEvent('keydown', {key: 'Escape', bubbles: true})); await settle();
  assert.equal(doc.querySelector('.learning-announcement'), null);
  assert.deepEqual(changes, [false, true]);
});

test('closing the tab mid-morph cleans up without a late swap', async t => {
  const p = setup(t, {motion: true}), win = p.dom.window;
  win.Element.prototype.animate = () => ({finished: new Promise(() => {}), cancel() {}});
  const controller = p.mount(); await controller.ready; await settle();
  p.card().querySelector('.learning-announcement-dismiss').click();
  win.dispatchEvent(new win.Event('pagehide'));
  assert.equal(p.card(), null);
  await new Promise(resolve => win.setTimeout(resolve, 950));
  assert.equal(p.card(), null); assert.deepEqual(p.highlighted(), []);
});

test('Escape in rating details reaches the dialog and leaves the first-run tour open', async t => {
  const p = setup(t), controller = p.mount();
  await controller.ready;
  await settle();
  const dialog = p.document.createElement('dialog'), close = p.document.createElement('button');
  dialog.open = true;
  dialog.append(close);
  p.document.body.append(dialog);
  const event = new p.dom.window.KeyboardEvent('keydown', {key:'Escape', bubbles:true, cancelable:true});
  assert.equal(close.dispatchEvent(event), true);
  assert.ok(p.card());
  controller.dispose();
});

for (const step of [0, 1, 2, 3]) {
  for (const dismissal of ['[data-section=playstyle]', '[data-section=learn]', '.learn-entry-button', 'Escape', 'pagehide']) {
    test(`closing step ${step + 1} with ${dismissal} cleans up and never repeats on reopen`, async t => {
      const p = setup(t), controller = p.mount(); await controller.ready; await settle();
      for (let i = 0; i < step; i++) { p.card().querySelector('.learning-announcement-dismiss').click(); await settle(); }
      assert.equal(controller.step, step);
      if (dismissal === 'Escape') p.document.dispatchEvent(new p.dom.window.KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
      else if (dismissal === 'pagehide') p.dom.window.dispatchEvent(new p.dom.window.Event('pagehide'));
      else p.document.querySelector(dismissal).click();
      if (dismissal === '.learn-entry-button') { assert.ok(p.card(), 'Unrelated buttons leave the tour open'); controller.close(); }
      assert.equal(p.card(), null);
      assert.equal(p.document.querySelector('.learning-announcement-arrows'), null);
      assert.deepEqual(p.highlighted(), []);
      assert.equal(p.data[seen], true);
      await settle();
      assert.deepEqual(p.settingsChanges, [false, true], 'Completing or skipping leaves explanations on');
      const reopened = p.mount(); await reopened.ready;
      assert.equal(p.card(), null);
      reopened.dispose();
    });
  }
}

test('opening in a background tab waits for visibility without consuming the intro', async t => {
  const p = setup(t, {hidden: true}), controller = p.mount(); await controller.ready;
  assert.equal(p.data[seen], undefined); assert.equal(p.card(), null);
  p.visible(); await settle();
  assert.ok(p.card()); controller.dispose();
});

const title = p => p.card()?.querySelector('h2').textContent;
const gotIt = p => p.card().querySelector('.learning-announcement-dismiss').click();

for (const dismissal of ['Escape', '[data-section=learn]']) {
  test(`skipping from search with ${dismissal} cancels the pending demonstration`, async t => {
    const p = setup(t, {game: false}), controller = p.mount(); await controller.ready;
    assert.equal(p.data[pending],true);
    if (dismissal === 'Escape') p.document.dispatchEvent(new p.dom.window.KeyboardEvent('keydown', {key:'Escape', bubbles:true}));
    else p.document.querySelector(dismissal).click();
    await settle();
    assert.equal(p.card(),null);
    assert.deepEqual(p.settingsChanges,[false,true]);
    assert.equal(p.data[pending],false);
    const later = setup(t,{shared:p}), again = later.mount(); await again.ready;
    assert.equal(later.card(),null);
  });
}

test('the first game in another tab claims the tour once and the blank tab does not repeat it',async t=>{
  const blank = setup(t,{game:false}), controller = blank.mount(); await controller.ready;
  const tabs = [setup(t,{shared:blank}),setup(t,{shared:blank})];
  await Promise.all(tabs.map(tab=>tab.mount().ready));
  assert.equal(tabs.filter(tab=>tab.card()).length,1);
  const active = tabs.find(tab=>tab.card());
  assert.equal(title(active),'Engine explanations');
  assert.equal(active.card().querySelector('.learning-announcement-steps').getAttribute('aria-label'),'Step 3 of 6');
  assert.equal(blank.data[pending],false);
  blank.loadGame(); await settle();
  assert.equal(blank.card(),null);
});

test('closing the original tab keeps the engine card pending until the review is visible',async t=>{
  const blank=setup(t,{game:false}); await blank.mount().ready;
  blank.dom.window.dispatchEvent(new blank.dom.window.Event('pagehide'));
  assert.equal(blank.data[pending],true);
  const p=setup(t,{shared:blank});
  p.document.body.classList.add('has-learning');
  const controller=p.mount(); await controller.ready;
  assert.equal(p.card(),null);
  p.document.body.classList.remove('has-learning'); await p.watched();
  assert.equal(title(p),'Engine explanations');
  assert.equal(p.data[pending],false);
  controller.dispose();
});

test('a missing section button means no tour and no consumed marker', async t => {
  const p = setup(t); p.document.querySelector('[data-section=playstyle]').remove();
  const controller = p.mount(); await controller.ready;
  assert.equal(p.card(), null); assert.equal(p.data[seen], undefined);
});

test('disposing during an unfinished claim cannot mount a late intro', async t => {
  const p = setup(t), controller = p.mount(); controller.dispose(); await controller.ready;
  assert.equal(p.data[seen], undefined); assert.equal(p.card(), null);
});

test('preview workspaces never consume or display the intro', async t => {
  const a = app(t, {url: 'https://extension.test/analysis.html?screen-preview=workspace-blank'});
  a.store.settingsResetFor040 = true;
  // Preview startup may read bundled data; none of it uses live intro storage.
  await a.start();
  assert.ok(a.dom.window.document.querySelector('[data-section=learn]'));
  assert.equal(a.store[seen], undefined);
  assert.equal(a.dom.window.document.querySelector('.learning-announcement'), null);
});

for (const [entry, loader] of [['openLearning', 'loadLearningWorkspace'], ['openProfile', 'loadProfileStory']]) {
  test(`${entry} called programmatically ends the tour`, async t => {
    const a = app(t); loadGame(a, '1. e4 e5'); a.call('computeDerived'); a.call('buildUI'); a.call('renderAll');
    let closed = 0; a.context.__announcement = {close() {closed++;}};
    a.run('learningAnnouncement = __announcement');
    // The lazy module may fail, but the intro must already have closed.
    a.replace(loader, async () => {throw Error('test load failure');});
    const warn = console.warn; console.warn = () => {};
    try {await a.call(entry);} finally {console.warn = warn;}
    assert.equal(closed, 1);
  });
}
