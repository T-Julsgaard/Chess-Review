import test from 'node:test';
import assert from 'node:assert/strict';
import { UI_SETUPS, MODERN_LAYOUT } from '../lib/ui-setups.js';
import { INTRO_TOUR_SEEN as seen, INTRO_EXPLANATIONS_PENDING as pending, INTRO_NEW_INSTALL as newInstall } from '../lib/learning-announcement.js';
const legacy = ['learningAnnouncement:puzzles:seen', 'learningAnnouncement:puzzles:disabled'];

let installed, uninstallPage;
globalThis.chrome = {
  runtime: {
    onInstalled: { addListener(listener) { installed = listener; } },
    onMessage: { addListener() {} },
    async setUninstallURL(url) { uninstallPage = url; },
  },
  commands: { onCommand: { addListener() {} } },
};
// Initialize the browser facade only after the extension API mock exists.
const { app, deferred, settle } = await import('./helpers/app.mjs');
const { resetSettingsForRelease } = await import('../release-settings.js');
await import('../background.js');

function setup(version = '0.4.0') {
  const pending = new Map();
  Object.defineProperty(navigator, 'locks', { configurable: true, value: {
    request(name, callback) {
      const next = (pending.get(name) || Promise.resolve()).then(callback);
      pending.set(name, next.catch(() => {})); return next;
    },
  } });
  const store = {
    settingsResetFor030: true,
    settings: { uiSetup: 'old', boardTheme: 'custom', boardCustomLight: '#123456', pieceStyle: 'merida',
      enginePath: 'sf19lite', ratingMode: 'moves', engineLines: 1, classifyLines: 3, coach: 'professor', categoryNames: { best: 'Top' },
      sound: false, soundVolume: 0, soundFx: { move: { snd: 'default', volume: 21 } },
      puzzleSuccessSound: 'soft-retro', puzzleIncorrectSound: 'default',
      moveAnim: false, uiAnim: false, animSpeed: 3, learningTransition: 'morph3' },
    layout: { board: { x: 20, y: 30, w: 400, h: 400 } }, layoutMode: 'custom', layoutVersion: 8,
    username: 'saved-user',
    library: [{ id: 'game-one', pgn: '1. e4 e5 *', fav: true, solved: true }],
    'analysis:game-one': { pgn: '1. e4 e5 *', evals: [{ cp: 12 }], bests: [{ bestmove: 'e2e4' }] },
    'job:pending': { pgn: '1. d4 d5 *' },
    'cache:game-one': { data: 'cached PGN' },
    'playerHistory:v1': { chesscom: [{ id: 'game-one', white: 'saved-user', black: 'opponent' }] },
    'learning:v1': { schema: 1, lessons: { fork: { status: 'completed' } }, bests: { sprint: 12 } },
    'unknown:future-data': { keep: true },
    // The interface language lives outside `settings`, so every reset keeps it.
    language: 'zh-Hans',
  };
  const original = structuredClone(store), writes = [];
  chrome.runtime.getManifest = () => ({ version });
  chrome.storage = { local: {
    async get(key) {
      const keys = key == null ? Object.keys(store) : Array.isArray(key) ? key : [key];
      return Object.fromEntries(keys.map(k => [k, structuredClone(store[k])]));
    },
    async set(values) { writes.push(structuredClone(values)); Object.assign(store, structuredClone(values)); },
    async remove(keys) { for (const key of Array.isArray(keys) ? keys : [keys]) delete store[key]; },
  } };
  return { store, original, writes };
}

async function workspace(t) {
  const a = app(t, { url: 'https://extension.test/analysis.html?workspace=blank' });
  a.context.resetSettingsForRelease = resetSettingsForRelease;
  a.context.browserAPI.storage.local = chrome.storage.local;
  Object.defineProperty(a.dom.window.navigator, 'locks', { value: navigator.locks });
  a.replace('initTabZoom', async () => {});
  await a.start();
  await a.run('learningAnnouncement?.ready');
  return a;
}

function assertModern(settings, lines = 1) {
  assert.equal(settings.uiSetup, 'modern');
  assert.equal(settings.uiSetupBase, 'modern');
  assert.equal(settings.engineLines, lines);
  assert.equal(settings.classifyLines, lines);
  for (const [key, value] of Object.entries(UI_SETUPS.modern.designs)) assert.equal(settings[key], value);
}

for (const previousVersion of ['0.1.0', '0.2.0', '0.3.0']) {
  test(`updating from ${previousVersion} saves Modern, preserves audio/motion and all other stored data`, async () => {
    const { store, original, writes } = setup();
    await installed({ reason: 'update', previousVersion });
    assertModern(store.settings);
    assert.equal(store.layout, null);
    assert.equal(store.layoutMode, 'custom');
    assert.equal(store.layoutVersion, 0);
    assert.equal(store.settingsResetFor040, true);
    for (const key of ['sound', 'soundVolume', 'soundFx', 'puzzleSuccessSound', 'puzzleIncorrectSound', 'moveAnim', 'uiAnim', 'animSpeed', 'learningTransition']) {
      assert.deepEqual(store.settings[key], original.settings[key], `Preserve preference ${key}`);
    }
    assert.equal(store.settings.boardTheme, undefined);
    assert.equal(store.settings.enginePath, original.settings.enginePath);
    assert.equal(store.settings.ratingMode, original.settings.ratingMode);
    assert.equal(store.settings.categoryNames, undefined);
    for (const key of Object.keys(original).filter(key => !['settings', 'layout', 'layoutMode', 'layoutVersion'].includes(key))) {
      assert.deepEqual(store[key], original[key], `Preserve data ${key}`);
    }
    assert.equal(writes.length, 1);
  });
}

test('old and custom 0.3.0 layouts both open Modern and later deliberate changes survive reopening', async t => {
  for (const preset of ['old', 'custom']) {
    const { store } = setup(); store.settings.uiSetup = preset;
    await installed({ reason: 'update', previousVersion: '0.3.0' });
    const a = await workspace(t);
    assertModern(a.state.settings);
    assert.equal(a.state.settings.boardTheme, 'maple');
    assert.equal(a.state.settings.pieceStyle, 'image');
    assert.equal(a.state.settings.enginePath, 'sf19lite');
    assert.equal(a.state.settings.sound, false); assert.equal(a.state.settings.soundVolume, 0);
    assert.equal(a.state.settings.moveAnim, false); assert.equal(a.state.settings.animSpeed, 3);
    assert.equal(a.state.username, 'saved-user'); assert.equal(a.state.library[0].fav, true);
    assert.equal(a.state.layoutMode, 'custom');
    assert.deepEqual(structuredClone(a.call('layoutForSave')), MODERN_LAYOUT);
    await a.call('saveLayout', true);
    const again = await workspace(t); assertModern(again.state.settings);
    assert.deepEqual(structuredClone(again.call('layoutForSave')), MODERN_LAYOUT);
    await again.call('applyUiSetup', 'old');
    await again.call('setEngineSetting', 'classifyLines', 2);
    await again.call('saveLayout', true);
    await installed({ reason: 'update', previousVersion: '0.4.0' });
    const edited = await workspace(t);
    assert.equal(edited.state.settings.uiSetup, 'old');
    assert.equal(edited.state.settings.engineLines, 2);
    assert.equal(edited.state.settings.classifyLines, 2);
    assert.equal(edited.state.layoutMode, 'auto');
  }
});

for (const version of ['0.4.0', '0.4.1', '0.10.0', '1.0.0']) {
  test(`${version} migrates users who skipped 0.4.0, but never repeats after completion`, async () => {
    const { store, writes } = setup(version);
    await installed({ reason: 'update', previousVersion: '0.3.0' });
    assertModern(store.settings, ['0.10.0', '1.0.0'].includes(version) ? 3 : 1);
    store.settings = { uiSetup: 'old', boardTheme: 'coral', soundVolume: 23 };
    store.layout = { board: { x: 10 } }; store.layoutMode = 'custom'; store.layoutVersion = 9;
    const customized = structuredClone(store);
    await installed({ reason: 'update', previousVersion: '0.4.0' });
    await resetSettingsForRelease({ reason: 'startup' });
    assert.deepEqual(store, customized); assert.equal(writes.length, 1);
  });
}

for (const version of ['0.2.0', '0.3.0', '0.3.9']) {
  test(`${version} cannot run the 0.4.0 migration`, async () => {
    const { store, original, writes } = setup(version);
    await installed({ reason: 'update', previousVersion: '0.2.0' });
    await resetSettingsForRelease({ reason: 'startup' });
    assert.deepEqual(store, original); assert.equal(writes.length, 0);
  });
}

for (const version of ['0.4.0', '0.4.1', '1.0.0']) {
  test(`fresh installation of ${version} keeps Modern and shows the intro tour exactly once`, async t => {
    const { store } = setup(version);
    for (const key of Object.keys(store)) delete store[key];
    await installed({ reason: 'install' });
    assertModern(store.settings, version === '1.0.0' ? 2 : 1); assert.equal(store[seen], undefined); assert.equal(store[newInstall], true);
    const first = await workspace(t);
    // A new installation starts in English with no language prompt; the intro tour shows straight away.
    await settle(); await first.run('learningAnnouncement?.ready');
    assert.equal(first.dom.window.document.querySelector('.lang-overlay'), null);
    assert.equal(store.language, undefined, 'Nothing is guessed or saved for the language');
    assertModern(first.state.settings, version === '1.0.0' ? 2 : 1);
    assert.equal(first.state.settings.soundVolume, 50);
    assert.ok(first.dom.window.document.querySelector('#archive-username.learning-announcement-target'));
    assert.ok(first.dom.window.document.querySelector('.learning-announcement'));
    assert.equal(store[seen], true);
    assert.equal(first.dom.window.document.querySelector('.learning-announcement button:not([hidden])'), null);
    const reopened = await workspace(t);
    assertModern(reopened.state.settings, version === '1.0.0' ? 2 : 1);
    assert.equal(reopened.dom.window.document.querySelector('.learning-announcement'), null);
  });
}

test('a new installation opens an empty Chess Review once its settings are saved; updates open nothing', async t => {
  const { store } = setup();
  for (const key of Object.keys(store)) delete store[key];
  const opened = [];
  chrome.runtime.getURL = path => `chrome-extension://test/${path}`;
  chrome.tabs = { async create({ url }) { opened.push({ url, marker: store[newInstall], settings: !!store.settings }); return { id: 1 }; } };
  t.after(() => { delete chrome.tabs; delete chrome.runtime.getURL; });
  await installed({ reason: 'install' });
  assert.deepEqual(opened, [{ url: 'chrome-extension://test/analysis.html?workspace=blank', marker: true, settings: true }]);
  for (const reason of ['update', 'chrome_update', 'browser_update', 'shared_module_update']) await installed({ reason });
  await installed();
  assert.equal(opened.length, 1);
});

test('a welcome tab that cannot open leaves the installation intact', async t => {
  const { store } = setup();
  for (const key of Object.keys(store)) delete store[key];
  chrome.runtime.getURL = path => `chrome-extension://test/${path}`;
  chrome.tabs = { async create() { throw Error('No window'); } };
  t.after(() => { delete chrome.tabs; delete chrome.runtime.getURL; });
  await installed({ reason: 'install' });
  assertModern(store.settings); assert.equal(store[newInstall], true);
});

test('an updating user gets the migration but never the intro tour', async t => {
  const { store } = setup();
  await installed({ reason: 'update', previousVersion: '0.6.0' });
  assert.equal(store[newInstall], undefined);
  const first = await workspace(t);
  assertModern(first.state.settings);
  assert.equal(first.dom.window.document.querySelector('.learning-announcement'), null);
  assert.equal(store[seen], undefined);
});

test('a 0.6.0 user whose engine card was still waiting never gets it after updating', async t => {
  const { store } = setup();
  Object.assign(store, { [seen]: true, [pending]: true, settingsResetFor040: true, tabStylesResetFor050: true });
  await installed({ reason: 'update', previousVersion: '0.6.0' });
  const a = await workspace(t), doc = a.dom.window.document;
  await a.call('applyGame', {pgn: '1. e4 e5 2. Nf3 Nc6', meta: {}, analysis: null});
  await new Promise(resolve => a.dom.window.setTimeout(resolve, 300)); await settle();
  assert.equal(doc.querySelector('.learning-announcement'), null);
  assert.notEqual(a.state.settings.coachEngineReplies, true);
  assert.notEqual(store.settings.coachEngineReplies, true, 'The coach is left as it was');
});

test('migration respects an existing intro tour marker', async t => {
  const { store } = setup(); store[seen] = true;
  const a = await workspace(t);
  assertModern(a.state.settings); assert.equal(store[seen], true);
  assert.equal(a.dom.window.document.querySelector('.learning-announcement'), null);
});

for (const language of ['en', 'zh-Hans']) test(`new users (${language}) reach Close game with explanations saved on`, async t => {
  const {store} = setup();
  for (const key of Object.keys(store)) delete store[key];
  await installed({ reason: 'install' });
  if (language !== 'en') store.language = language;
  const a = await workspace(t), doc = a.dom.window.document;
  const next = () => doc.querySelector('.learning-announcement-dismiss').click();
  assert.equal(a.state.settings.coachEngineReplies, false);
  assert.equal(store.settings.coachEngineReplies, false);
  const card = doc.querySelector('.learning-announcement');
  assert.ok(doc.querySelector('#archive-username.learning-announcement-target'));
  assert.equal(card.querySelector('h2').textContent, language === 'en' ? 'Find your games' : '查找你的对局');
  assert.equal(store[pending], true);
  assert.equal(a.state.settings.coachEngineReplies, false);
  await a.call('applyGame', {pgn: '1. e4 e5 2. Nf3 Nc6', meta: {}, analysis: null});
  const wait = ms => new Promise(resolve => a.dom.window.setTimeout(resolve, ms));
  await wait(150);
  assert.equal(doc.querySelector('.learning-announcement h2').textContent, language === 'en' ? 'Engine explanations' : '引擎解读');
  assert.equal(store.settings.coachEngineReplies, false, 'The switch stays off while the user finds it');
  // The switch slides on and the coach falls before Next is ready.
  for (let i = 0; i < 60 && doc.querySelector('.learning-announcement-dismiss').hasAttribute('aria-disabled'); i++) await wait(100);
  await a.run('_settingsWriteQueue'); await settle();
  assert.ok(doc.querySelector('.ip-explanations-toggle.learning-announcement-target'), 'The first game points to the switch');
  assert.equal(store.settings.coachEngineReplies, true);
  assert.equal(store[pending], false);
  next(); await settle();
  assert.equal(doc.querySelector('.learning-announcement'), card);
  assert.ok(doc.querySelector('.ip-close-game.learning-announcement-target'));
  assert.equal(card.querySelector('button').textContent, language === 'en' ? 'Next' : '下一项');
  a.run('learningAnnouncement?.dispose()');
  const reopened = await workspace(t);
  assert.equal(reopened.state.settings.coachEngineReplies, true);
  assert.equal(reopened.dom.window.document.querySelector('.learning-announcement'), null);
});

for (const marker of legacy) {
  test(`an updating user with the old ${marker} marker does not see the intro tour`, async t => {
    const { store } = setup(); store[marker] = true;
    const a = await workspace(t);
    assertModern(a.state.settings);
    assert.equal(a.dom.window.document.querySelector('.learning-announcement'), null);
    assert.equal(store[seen], undefined);
  });
}

test('browser updates and unrelated background events never reset settings', async () => {
  const { store, original, writes } = setup();
  await installed({ reason: 'chrome_update' }); await installed({ reason: 'shared_module_update' });
  assert.deepEqual(store, original); assert.equal(writes.length, 0);
});

test('a failed storage write records no completion and retries before the next workspace opens', async t => {
  const { store, original } = setup(), set = chrome.storage.local.set;
  chrome.storage.local.set = async () => { throw Error('Storage unavailable'); };
  await assert.rejects(resetSettingsForRelease({ reason: 'update' }), /Storage unavailable/);
  assert.deepEqual(store, original);
  chrome.storage.local.set = set;
  const a = await workspace(t); assertModern(a.state.settings);
  assert.equal(store.settingsResetFor040, true);
});

test('simultaneous update and startup callers commit a single migration', async () => {
  const { store, writes } = setup();
  await Promise.all([installed({ reason: 'update', previousVersion: '0.3.0' }),
    resetSettingsForRelease({ reason: 'startup' }), resetSettingsForRelease({ reason: 'startup' })]);
  assert.equal(writes.length, 1); assertModern(store.settings); assert.equal(store.library[0].fav, true);
});

test('review startup waits for an in-progress update before loading or painting preferences', async t => {
  setup();
  const entered = deferred(), proceed = deferred(), set = chrome.storage.local.set;
  chrome.storage.local.set = async values => { entered.resolve(); await proceed.promise; return set(values); };
  const update = installed({ reason: 'update', previousVersion: '0.3.0' }); await entered.promise;
  const a = app(t); a.context.resetSettingsForRelease = resetSettingsForRelease;
  a.context.browserAPI.storage.local = chrome.storage.local;
  a.replace('loadJob', async () => ({ pgn: '1. e4 e5 *', analysis: null }));
  a.replace('loadBook', async () => {}); a.replace('loadCalibration', async () => {});
  let paints = 0; a.replace('buildUI', () => { paints++; }); a.replace('applyGame', async () => {});
  a.replace('rememberReviewJob', () => false); a.replace('initTabZoom', () => {});
  let reads = 0; const get = chrome.storage.local.get;
  chrome.storage.local.get = async keys => { if (Array.isArray(keys) && keys.includes('username')) reads++; return get(keys); };
  const startup = a.start(); await settle();
  assert.equal(reads, 0); assert.equal(paints, 0);
  proceed.resolve(); await Promise.all([update, startup]);
  assert.equal(reads, 1); assert.equal(paints, 1); assertModern(a.state.settings);
  assert.equal(a.state.username, 'saved-user'); assert.equal(a.state.library[0].fav, true);
});

const DEFAULT_TABS = { ...UI_SETUPS.modern.designs, barStyle: 'flat2' };
function migratedUser(version) {
  const context = setup(version);
  Object.assign(context.store, { settingsResetFor040: true, layoutMode: 'custom', layoutVersion: 9,
    layout: { board: { x: 11, y: 12, w: 400, h: 400 } } });
  context.store.settings = { uiSetup: 'custom', uiSetupBase: 'modern', graphDesign: 'bars2', engineDesign: 'original',
    accuracyDesign: 'original', accuracyQualityDesign: 'original', movesDesign: 'full', barStyle: 'gradient',
    boardTheme: 'coral', soundVolume: 23, engineLines: 3, badgeAppearance: 'enamel' };
  return { ...context, before: structuredClone(context.store) };
}

for (const version of ['0.5.0', '0.5.1', '1.0.0']) {
  test(`${version} returns tab styles to their defaults once, keeping placements and other preferences`, async () => {
    const { store, before, writes } = migratedUser(version);
    await installed({ reason: 'update', previousVersion: '0.4.0' });
    assert.equal(store.tabStylesResetFor050, true);
    const engine = version === '1.0.0' ? {enginePath: 'sf19lite', classifyLines: 3, analysisPanelLinesVersion: 1} : {};
    assert.deepEqual(store.settings, { ...before.settings, ...DEFAULT_TABS, ...engine });
    for (const key of Object.keys(before).filter(key => key !== 'settings')) {
      assert.deepEqual(store[key], before[key], `Preserve ${key}`);
    }
    assert.equal(writes.length, 1);
    store.settings.graphDesign = 'bars4'; store.settings.barStyle = 'mono';
    const customized = structuredClone(store);
    await resetSettingsForRelease({ reason: 'startup' });
    await installed({ reason: 'update', previousVersion: '0.5.0' });
    assert.deepEqual(store, customized); assert.equal(writes.length, 1);
  });
}

for (const version of ['0.4.0', '0.4.1', '0.4.9']) {
  test(`${version} leaves migrated tab styles unchanged`, async () => {
    const { store, before, writes } = migratedUser(version);
    await installed({ reason: 'update', previousVersion: '0.4.0' });
    await resetSettingsForRelease({ reason: 'startup' });
    assert.deepEqual(store, before); assert.equal(writes.length, 0);
  });
}

test('0.5.0 users who skipped 0.4.0 complete both resets in one write', async () => {
  const { store, writes } = setup('0.5.0');
  await installed({ reason: 'update', previousVersion: '0.3.0' });
  assertModern(store.settings);
  assert.equal(store.settings.barStyle, 'flat2');
  assert.equal(store.settingsResetFor040, true); assert.equal(store.tabStylesResetFor050, true);
  assert.equal(writes.length, 1);
});

const MODERN_040 = { ...structuredClone(MODERN_LAYOUT),
  evalbar: { x: 254.04, y: 52.42405289710294, w: 27.115889429536, h: 737.5521924833793, scale: 0.9038629809845334 } };

test('an untouched 0.4.0 Modern arrangement adopts the 0.5.0 eval bar and stays responsive Modern', async t => {
  const { store, before, writes } = migratedUser('0.5.0');
  Object.assign(store.settings, { uiSetup: 'modern', uiSetupBase: 'modern' });
  store.layout = structuredClone(MODERN_040);
  await installed({ reason: 'update', previousVersion: '0.4.0' });
  assert.deepEqual(store.layout, MODERN_LAYOUT);
  assert.equal(store.layoutMode, before.layoutMode); assert.equal(store.layoutVersion, before.layoutVersion);
  assert.equal(writes.length, 1);
  const a = await workspace(t);
  assert.equal(a.state.settings.uiSetup, 'modern');
  assert.equal(a.call('isResponsiveModern'), true);
});

test('an early 0.5.0 install that already reset tab styles still adopts the new eval bar once', async () => {
  const { store, writes } = migratedUser('0.5.1');
  Object.assign(store.settings, { uiSetup: 'modern', uiSetupBase: 'modern', graphDesign: 'bars4' });
  store.tabStylesResetFor050 = true;
  store.layout = structuredClone(MODERN_040);
  const settings = structuredClone(store.settings);
  await resetSettingsForRelease({ reason: 'startup' });
  assert.deepEqual(store.layout, MODERN_LAYOUT);
  assert.deepEqual(store.settings, settings, 'Later tab choices are not reset again');
  assert.equal(writes.length, 1);
  await resetSettingsForRelease({ reason: 'startup' });
  await installed({ reason: 'update', previousVersion: '0.5.0' });
  assert.equal(writes.length, 1);
});

test('an edited 0.4.0 Modern arrangement keeps every panel where the user put it', async () => {
  const { store } = migratedUser('0.5.0');
  const edited = structuredClone(MODERN_040); edited.board.x += 40;
  store.layout = structuredClone(edited);
  await installed({ reason: 'update', previousVersion: '0.4.0' });
  assert.deepEqual(store.layout, edited);
  assert.equal(store.tabStylesResetFor050, true);
});

test('an Old setup keeps its arrangement and opens as Custom with the default tab styles', async t => {
  const { store } = migratedUser('0.5.0');
  Object.assign(store.settings, { uiSetup: 'old', uiSetupBase: 'old' });
  store.layout = null; store.layoutMode = 'auto';
  await installed({ reason: 'update', previousVersion: '0.4.0' });
  const a = await workspace(t);
  for (const [key, value] of Object.entries(DEFAULT_TABS)) assert.equal(a.state.settings[key], value, key);
  assert.equal(a.state.settings.uiSetup, 'custom');
  assert.equal(a.state.settings.uiSetupBase, 'old');
  assert.equal(a.state.layoutMode, 'auto');
  assert.equal(a.state.settings.boardTheme, 'coral');
});

test('a new module context and a late update event retain later customization', async () => {
  const { store, writes } = setup();
  await resetSettingsForRelease({ reason: 'startup' });
  store.settings = { uiSetup: 'custom', boardTheme: 'coral', soundVolume: 23 };
  const restarted = await import('../release-settings.js?restarted');
  await restarted.resetSettingsForRelease({ reason: 'startup' });
  await installed({ reason: 'update', previousVersion: '0.3.0' });
  assert.deepEqual(store.settings, { uiSetup: 'custom', boardTheme: 'coral', soundVolume: 23 });
  assert.equal(writes.length, 1);
});

test('removal opens the feedback page without any data in its address', () => {
  assert.equal(uninstallPage, 'https://tally.so/r/J10Lk7');
});

for (const lines of [1, 2, 3]) test('upgrade to 19 Lite runs once for ' + lines + ' line(s)', async () => {
  const {store, writes} = migratedUser('0.7.1');
  store.tabStylesResetFor050 = true;
  Object.assign(store.settings, {enginePath: 'nnue', classifyLines: lines, engineLines: lines, engineWorkers: 6, engineDepth: 18});
  const before = structuredClone(store), expected = Math.max(2, lines);
  const startup = () => resetSettingsForRelease({reason: 'startup'});
  const update = () => installed({reason: 'update', previousVersion: '0.7.0'});
  await Promise.all(lines === 1 ? [startup(), update()] : [update(), startup()]);
  assert.deepEqual(store, {...before, stockfish19LinesV1: true, settings: {...before.settings, enginePath: 'sf19lite',
    classifyLines: expected, engineLines: expected, analysisPanelLinesVersion: 1}});
  assert.equal(writes.length, 1);
  Object.assign(store.settings, {enginePath: 'nnue', classifyLines: 1, engineLines: 1});
  chrome.runtime.getManifest = () => ({version: '1.0.0'});
  await startup(); await update();
  assert.equal(writes.length, 1);
  assert.equal(store.settings.enginePath, 'nnue');
  assert.equal(store.settings.classifyLines, 1);
});

test('a failed engine upgrade retries on the next startup without losing preferences', async () => {
  const {store} = migratedUser('0.7.1');
  store.tabStylesResetFor050 = true;
  store.settings.enginePath = 'nnue';
  const write = chrome.storage.local.set;
  chrome.storage.local.set = async () => { throw Error('storage busy'); };
  await assert.rejects(resetSettingsForRelease({reason: 'startup'}), /storage busy/);
  assert.equal(store.stockfish19LinesV1, undefined);
  assert.equal(store.settings.enginePath, 'nnue');
  chrome.storage.local.set = write;
  await resetSettingsForRelease({reason: 'startup'});
  assert.equal(store.stockfish19LinesV1, true);
  assert.equal(store.settings.enginePath, 'sf19lite');
  assert.equal(store.settings.classifyLines, 3);
});
