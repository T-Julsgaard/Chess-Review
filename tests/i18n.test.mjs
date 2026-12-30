import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {app, loadGame, settle} from './helpers/app.mjs';
import {settingsStrings} from './helpers/settings-text.mjs';
import {LANGUAGES, DEFAULT_LANGUAGE, LANGUAGE_STORAGE_KEY, WORKSPACE_LANGUAGES, createTranslator, loadLanguage, isLanguageLoaded} from '../lib/i18n/index.js';
import en from '../lib/i18n/messages/en.js';
import zhHans from '../lib/i18n/messages/zh-Hans.js';
import {MOVE_GRADE_CONFIG} from '../move-grades.js';
import {workspaceMessages} from '../lib/i18n/workspace-messages.js';
import {SITE_LABELS} from '../lib/i18n/site-labels.js';
import {createWorkspaceLocalization} from '../lib/i18n/workspace.js';

const html = fs.readFileSync(new URL('../analysis.html', import.meta.url), 'utf8');
const css = fs.readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
const GRADE_NAMES = ['Brilliant', 'Great', 'Best', 'Excellent', 'Good', 'Book', 'Inaccuracy', 'Mistake', 'Miss', 'Blunder'];
const OTHERS = LANGUAGES.filter(language => language.id !== DEFAULT_LANGUAGE);
const catalogOf = async id => (await import(`../lib/i18n/messages/${id}.js`)).default;
const placeholders = text => [...text.matchAll(/\{\d+\}/g)].map(match => match[0]).sort().join();

// Real startup through main(), as the toolbar, in-page button and shortcut all open it.
// settingsTab: null keeps the category the app itself opens Settings on.
function startup(t, {languages = ['en-US'], savedLanguage = null, url = 'https://extension.test/analysis.html#test-game'} = {}) {
  const a = app(t, {html, url, languages, savedLanguage, settingsTab: null});
  const style = a.dom.window.document.createElement('style'); style.textContent = css; a.dom.window.document.head.append(style);
  a.context.requestAnimationFrame = fn => { queueMicrotask(fn); return 0; };
  for (const name of ['resetSettingsForRelease', 'loadBook', 'loadCalibration', 'initTabZoom']) a.replace(name, async () => {});
  a.replace('startAnalysis', () => {});
  a.store.settings = {uiAnim: false};
  a.store['job:test-game'] = {pgn: '1. e4 e5 2. Nf3', meta: {}, source: 'pgn', analysis: null};
  a.announcements = 0;
  a.context.mountLearningAnnouncement = () => { a.announcements++; return {close() {}, dispose() {}}; };
  return a;
}
const toggleLabel = a => a.dom.window.document.querySelector('[data-settings-toggle]').getAttribute('aria-label');
const categoryName = a => a.dom.window.document.querySelector('.set-category-name').textContent;
const languageButton = a => a.dom.window.document.querySelector('[data-language-toggle]');
const languageChoice = (a, id) => a.dom.window.document.querySelector(`.lang-menu .lang-option[data-language="${id}"]`);

test('English and the fifteen other languages each have a native name, a bundled flag and English fallbacks', async () => {
  assert.equal(DEFAULT_LANGUAGE, 'en');
  assert.equal(LANGUAGE_STORAGE_KEY, 'language');
  assert.deepEqual(LANGUAGES.map(language => language.id),
    ['en', 'pt-BR', 'es', 'ru', 'tr', 'id', 'fr', 'it', 'vi', 'de', 'pl', 'uk', 'ar', 'hi', 'zh-Hans', 'da']);
  assert.deepEqual(LANGUAGES.map(language => language.flag),
    ['GB', 'BR', 'ES', 'RU', 'TR', 'ID', 'FR', 'IT', 'VN', 'DE', 'PL', 'UA', 'SA', 'IN', 'CN', 'DK']);
  for (const language of LANGUAGES) {
    assert.ok(language.nativeName.trim(), language.id);
    assert.ok(fs.existsSync(new URL(`../flags/${language.flag}.svg`, import.meta.url)), language.flag);
    assert.ok(en.messages['language.name.' + language.id], `English name for ${language.id}`);
    assert.equal(await loadLanguage(language.id), true, language.id);
    const translator = createTranslator(language.id);
    assert.equal(translator.language, language.id);
    for (const id of Object.keys(en.messages)) assert.notEqual(translator.t(id), id, `${language.id} ${id}`);
  }
});

test('every catalog translates the same entries as Simplified Chinese, with matching placeholders and no move grades', async () => {
  // zh-Hans is checked against the live settings panel below, so the same keys
  // mean every other language covers the whole panel too.
  const textKeys = Object.keys(zhHans.text).sort();
  for (const {id} of OTHERS) {
    const catalog = await catalogOf(id);
    assert.deepEqual(Object.keys(catalog.messages).sort(), Object.keys(en.messages).sort(), `${id} messages`);
    assert.deepEqual(Object.keys(catalog.text).sort(), textKeys, `${id} text`);
    assert.deepEqual(Object.keys(catalog.context), Object.keys(zhHans.context), `${id} contexts`);
    for (const [name, table] of Object.entries(zhHans.context))
      assert.deepEqual(Object.keys(catalog.context[name]).sort(), Object.keys(table).sort(), `${id} ${name}`);
    const entries = [...Object.entries(catalog.messages).map(([key, value]) => [en.messages[key], value]),
      ...Object.entries(catalog.text), ...Object.values(catalog.context).flatMap(table => Object.entries(table))];
    for (const [source, value] of entries) {
      assert.equal(typeof value, 'string', `${id}: ${source}`);
      assert.ok(value.trim(), `${id}: ${source} is empty`);
      assert.equal(placeholders(value), placeholders(source), `${id}: ${source} → ${value}`);
    }
    for (const grade of GRADE_NAMES) assert.ok(!Object.hasOwn(catalog.text, grade), `${id} translates ${grade}`);
  }
  // Common Traditional-only forms must not slip into the Simplified catalog.
  for (const value of [...Object.values(zhHans.messages), ...Object.values(zhHans.text)])
    assert.doesNotMatch(value, /[發後點與學說這們會開關設語選擇對]/, value);
});

test('a catalog that is missing or broken leaves the interface in English and never throws', async t => {
  const warn = console.warn, warnings = [];
  console.warn = (...args) => warnings.push(args);
  t.after(() => { console.warn = warn; });
  assert.equal(await loadLanguage('xx'), false, 'Unknown languages are refused');
  assert.equal(createTranslator('xx').language, 'en');
  const english = createTranslator('en');
  assert.equal(english.text('Reset layout'), 'Reset layout');
  assert.equal(english.localize(null), null);
  // Simulate failures through the loader's importer, for a fresh module instance
  // so no catalog is loaded yet.
  const fresh = await import(`../lib/i18n/index.js?broken=${Date.now()}`);
  for (const importer of [() => Promise.reject(Error('file missing')), () => { throw SyntaxError('bad file'); },
    async () => ({}), async () => ({default: 'nonsense'})]) {
    assert.equal(await fresh.loadLanguage('fr', importer), false);
    assert.equal(fresh.isLanguageLoaded('fr'), false);
    const translator = fresh.createTranslator('fr');
    assert.equal(translator.language, 'en');
    assert.equal(translator.text('Reset layout'), 'Reset layout');
    assert.equal(translator.t('language.settings.title'), 'Language');
  }
  assert.equal(warnings.length, 4, 'Each failure is reported once');
  // Malformed entries are dropped; the rest of the catalog still works.
  assert.equal(await fresh.loadLanguage('de', async () => ({default: {messages: {'language.settings.title': 7},
    text: {'Reset layout': 'Layout zurücksetzen', 'Export': '', 'Import': null}, context: 'x'}})), true);
  const de = fresh.createTranslator('de');
  assert.equal(de.text('Reset layout'), 'Layout zurücksetzen');
  assert.equal(de.text('Export'), 'Export');
  assert.equal(de.text('Import'), 'Import');
  assert.equal(de.t('language.settings.title'), 'Language');
  assert.equal(isLanguageLoaded('en'), true);
});

test('missing translations fall back to English and placeholders, context and whitespace are handled', async () => {
  await loadLanguage('zh-Hans');
  const zh = createTranslator('zh-Hans'), english = createTranslator('en');
  assert.equal(zh.text('A sentence nobody translated'), 'A sentence nobody translated');
  assert.equal(zh.t('no.such.message'), 'no.such.message');
  assert.equal(english.text('Reset layout'), 'Reset layout');
  assert.equal(zh.text('Reset layout'), '重置布局');
  assert.equal(zh.text('  Reset layout\n'), '  重置布局\n');
  assert.equal(zh.text('Move sound'), '走子音效');
  assert.equal(zh.text('Puzzle success volume'), '答题正确音量');
  assert.equal(zh.text('Great, score range 9.5 to 9.9'), 'Great，评分范围 9.5 至 9.9');
  assert.equal(zh.text('Best, score 9'), 'Best，评分 9');
  assert.equal(zh.text('Blunder badge: Check'), 'Blunder 徽标：将军');
  assert.equal(zh.text('Excellent badge: Double check', 'badge-symbol'), 'Excellent 徽标：双对勾');
  assert.equal(zh.text('Double check', 'badge-symbol'), '双对勾');
  assert.equal(zh.text('Double check'), 'Double check');
  assert.equal(zh.text('?! · Dubious'), '?! · 存疑');
  assert.equal(zh.text('Sound 04'), '音效 04');
  assert.equal(zh.text('+3 st'), '+3 半音');
  assert.equal(zh.format('Preview {0} effect', 'Brilliant'), '预览 Brilliant 特效');
  await loadLanguage('fr');
  const fr = createTranslator('fr');
  assert.equal(fr.text('Move sound'), 'Son : Coup');
  assert.equal(fr.text('Check'), 'Échec');
  assert.equal(fr.text('Double check', 'badge-symbol'), 'Double coche');
  assert.equal(fr.text('Dark', 'board-squares'), 'Cases foncées');
});

test('move grade names are never translated', async () => {
  const names = new Set([...GRADE_NAMES, ...Object.values(MOVE_GRADE_CONFIG).map(config => config.label).filter(Boolean)]);
  for (const {id} of OTHERS) {
    await loadLanguage(id);
    const translator = createTranslator(id);
    for (const name of names) assert.equal(translator.text(name), name, `${id} ${name}`);
  }
});

test('all workspace languages cover the same UI and site labels with intact placeholders', async () => {
  for (const id of ['en', 'unknown']) assert.deepEqual(workspaceMessages(id), {}, id);
  const keys = Object.keys(workspaceMessages('tr'));
  const originalKeys = Object.keys(workspaceMessages('pt-BR'));
  assert.deepEqual(WORKSPACE_LANGUAGES, OTHERS.map(({id}) => id));
  for (const id of WORKSPACE_LANGUAGES) {
    assert.equal(await loadLanguage(id), true);
    const translator = createTranslator(id), messages = workspaceMessages(id);
    assert.equal(translator.hasWorkspace, true);
    assert.deepEqual(Object.keys(messages), ['pt-BR', 'es', 'ru'].includes(id) ? originalKeys : keys, id);
    for (const source of originalKeys) assert.ok(messages[source], `${id}: ${source}`);
    for (const [source, value] of Object.entries(messages)) {
      assert.ok(value?.trim(), `${id}: ${source}`);
      assert.equal(placeholders(source), placeholders(value), `${id}: ${source}`);
    }
    for (const key of SITE_LABELS) assert.ok(messages[key], `${id}: ${key}`);
    assert.match(messages['{0} played with {1} accuracy'], /\{1\}/);
  }
  assert.equal(createTranslator('en').hasWorkspace, false);
  assert.equal(createTranslator('da').text('Interface presets'), 'Designprofiler');
});

test('the workspace updates existing and newly rendered controls and restores their English source', async t => {
  const switches = [
    ['es', 'Revisión', 'Enlace copiado'],
    ['ru', 'Разбор', 'Ссылка скопирована'],
    ['tr', 'İnceleme', 'Bağlantı kopyalandı'],
    ['id', 'Ulasan', 'Tautan disalin'],
    ['fr', 'Analyse', 'Lien copié'],
    ['it', 'Analisi', 'Link copiato'],
    ['vi', 'Phân tích', 'Đã sao chép liên kết'],
    ['de', 'Analyse', 'Link kopiert'],
    ['pl', 'Analiza', 'Skopiowano link'],
    ['uk', 'Огляд', 'Посилання скопійовано'],
    ['ar', 'المراجعة', 'نُسخ الرابط'],
    ['hi', 'समीक्षा', 'लिंक कॉपी हो गया'],
    ['zh-Hans', '复盘', '已复制分享链接'],
    ['da', 'Gennemgang', 'Delingslink kopieret'],
  ];
  await Promise.all(['pt-BR', ...switches.map(([id]) => id)].map(id => loadLanguage(id)));
  const a = startup(t, {savedLanguage: 'pt-BR'}), doc = a.dom.window.document;
  a.store['job:test-game'].pgn = '[White "Review"]\n[Black "Playstyle"]\n\n1. e4 e5 2. Nf3 *';
  await a.start(); await settle();
  const railLabel = doc.querySelector('[data-section="review"] .section-btn-label');
  const flip = doc.querySelector('[data-game-action]');
  assert.equal(doc.documentElement.lang, 'pt-BR');
  assert.equal(railLabel.textContent, 'Revisão');
  assert.equal(flip.getAttribute('aria-label'), 'Virar tabuleiro');
  a.state.analyzing = false;
  a.state.evals[2] = {cp: 25};
  a.call('go', 2);
  const positions = a.state.positions;

  for (const [id, review, copied] of switches) {
    a.call('applyUiLanguage', id);
    a.call('toast', 'Share link copied');
    await settle();
    assert.equal(doc.documentElement.lang, id);
    assert.equal(doc.querySelector('.toast').textContent, copied);
    assert.equal(railLabel.textContent, review);
    for (const selector of ['.player-strip .name', '.acc-name']) {
      assert.deepEqual([...doc.querySelectorAll(selector)].map(node => node.textContent).sort(), ['Playstyle', 'Review']);
    }
    assert.equal(a.state.positions, positions);
    assert.equal(a.state.idx, 2);
  }

  a.call('applyUiLanguage', 'en');
  assert.equal(doc.documentElement.lang, 'en');
  assert.equal(railLabel.textContent, 'Review');
  assert.equal(flip.getAttribute('aria-label'), 'Flip board');
  assert.equal(doc.querySelector('.toast').textContent, 'Share link copied');
});

test('localizing retained DOM preserves user content, native select values and detached panels', async t => {
  await loadLanguage('es');
  const a = app(t), doc = a.dom.window.document;
  doc.body.innerHTML = '<div id="panel" title="Review"><span>Review</span><strong translate="no">Review</strong>'
    + '<input placeholder="Find games"><select><option>Review</option><option value="review">Review</option></select></div>';
  const localization = createWorkspaceLocalization(doc.body);
  localization.setLanguage(createTranslator('es'));
  const panel = doc.querySelector('#panel');
  assert.equal(panel.title, 'Revisión');
  assert.equal(panel.querySelector('span').textContent, 'Revisión');
  assert.equal(panel.querySelector('strong').textContent, 'Review');
  assert.equal(panel.querySelector('input').placeholder, 'Buscar partidas');
  assert.equal(panel.querySelector('select').value, 'Review');
  assert.equal(panel.querySelector('[value="review"]').textContent, 'Revisión');
  panel.remove();
  await settle();
  localization.setLanguage(createTranslator('en'));
  doc.body.append(panel);
  assert.equal(panel.title, 'Review');
  assert.equal(panel.querySelector('span').textContent, 'Review');
});

test('localize translates text and labels but leaves translate="no" content alone', async t => {
  await loadLanguage('zh-Hans');
  const a = app(t), doc = a.dom.window.document, zh = createTranslator('zh-Hans');
  const root = doc.createElement('div');
  root.innerHTML = '<button title="Reset layout" aria-label="Move sound">Reset layout</button>'
    + '<span translate="no">Reset layout</span><span data-i18n-context="badge-symbol">Double check</span><span>Check</span>';
  zh.localize(root);
  assert.equal(root.querySelector('button').textContent, '重置布局');
  assert.equal(root.querySelector('button').title, '重置布局');
  assert.equal(root.querySelector('button').getAttribute('aria-label'), '走子音效');
  assert.equal(root.querySelector('[translate="no"]').textContent, 'Reset layout');
  assert.equal(root.querySelector('[data-i18n-context]').textContent, '双对勾');
  assert.equal(root.lastElementChild.textContent, '将军');
  root.querySelector('button').textContent = 'Reset layout';
  createTranslator('en').localize(root);
  assert.equal(root.querySelector('button').textContent, 'Reset layout');
});

test('the Settings coach picker uses the same translated names as Learn', async t => {
  const a = app(t);
  a.state.settings.coach = 'old_soviet';
  await loadLanguage('zh-Hans');
  a.call('applyUiLanguage', 'zh-Hans');
  const picker = a.call('coachPicker');
  assert.equal(picker.querySelector('.lib-dd-cur').textContent, '苏联老将');
  const names = [...picker.querySelectorAll('.lib-dd-opt')].slice(1).map(b => b.textContent);
  assert.equal(names.length, 10);
  assert.ok(names.includes('朱莉') && names.includes('拉尔夫'));
  assert.ok(names.every(name => !/[a-z]/i.test(name)));
});

test('Simplified Chinese settings are complete apart from names, move grades and units', async t => {
  await loadLanguage('zh-Hans');
  const fontNames = Object.values(app(t).run('BADGE_FONTS')).map(font => font.name);
  const english = new Set([...GRADE_NAMES, ...fontNames, 'Cburnett', 'Merida', 'Lichess', 'Stockfish 18 NNUE', 'Stockfish 19 Lite']);
  const unit = /^[+\-−]?[\d.,]+\s?(?:px|ms|MB|KB|%|°|×)?$/;
  const states = [{},
    {bg: 'olive', bgFit: 'tile', reviewMode: 'dopamine', coach: 'old_soviet', coachPlain: false, enginePath: 'sf19lite', engineDepth: 18, ratingMode: 'moves'},
    {bg: 'slate', bgFit: 'cover', engineDepth: 12, engineSkill: 10, engineWorkers: 1, badgeSymbols: {brilliant: 'comet'}}];
  for (const state of states) {
    const a = app(t);
    loadGame(a, '1. e4 e5');
    Object.assign(a.state.settings, state);
    a.state.engineFallbackBuild = state.enginePath ? null : 'sf19lite';
    a.call('computeDerived'); a.call('buildUI'); a.call('renderAll');
    a.call('applyUiLanguage', 'zh-Hans');
    a.call('toggleSettings');
    const left = [...settingsStrings(a)].filter(([text]) => !english.has(text) && !unit.test(text) && !/^#[0-9a-f]{6}$/i.test(text));
    assert.deepEqual(left.map(([text, where]) => `${where}: ${text}`), [], JSON.stringify(state));
    await settle();
  }
});

test('first use is English with no prompt, whatever the browser language, and the flag beside Settings lists every language', async t => {
  for (const languages of [['zh-CN', 'en'], ['fr-FR'], ['de-DE', 'pt-BR'], ['en-US']]) {
    const a = startup(t, {languages}), doc = a.dom.window.document;
    await a.start(); await settle();
    assert.equal(doc.querySelector('.lang-overlay, [role="dialog"][aria-modal="true"]'), null, `No prompt for ${languages}`);
    assert.equal(a.announcements, 1, 'The intro tour is not held back');
    assert.equal(a.state.pgn, '1. e4 e5 2. Nf3');
    assert.equal(toggleLabel(a), 'Settings');
    assert.equal(Object.hasOwn(a.store, LANGUAGE_STORAGE_KEY), false, 'Nothing is guessed or saved');
    assert.ok(!a.writes.some(write => Object.hasOwn(write, LANGUAGE_STORAGE_KEY)));
    a.call('toggleSettings');
    assert.equal(a.state.settingsTab, 'visual');
    assert.equal(categoryName(a), 'Visual');
    assert.equal(doc.querySelector('[data-category="language"]'), null, 'Language is not a Settings category');
    const button = languageButton(a);
    assert.equal(button.previousElementSibling, doc.querySelector('[data-settings-toggle]'), 'The flag sits right of Settings');
    assert.equal(button.querySelector('img').getAttribute('src'), 'flags/GB.svg');
    assert.equal(button.getAttribute('aria-label'), 'Language: English');
    assert.equal(doc.querySelector('.lang-menu'), null, 'The list is closed until the flag is pressed');
    button.click();
    assert.equal(button.getAttribute('aria-expanded'), 'true');
    assert.equal(doc.querySelectorAll('.lang-menu .lang-option').length, LANGUAGES.length);
    assert.equal(doc.querySelector('.lang-option[aria-checked="true"]').dataset.language, 'en');
    assert.equal(doc.querySelector('.lang-menu .set-note'), null, 'No notes under the language list');
  }
});

test('Settings keeps the category chosen during a visit and opens on Visual again after a reload', async t => {
  const a = startup(t, {savedLanguage: 'en'}), doc = a.dom.window.document;
  await a.start();
  a.call('toggleSettings');
  assert.equal(categoryName(a), 'Visual');
  doc.querySelector('[data-category="engine"]').click();
  a.call('toggleSettings'); a.call('toggleSettings');
  assert.equal(doc.getElementById('settings').hidden, false);
  assert.equal(categoryName(a), 'Engine', 'Closing and reopening Settings keeps the category');
  const reloaded = startup(t, {savedLanguage: 'en'});
  await reloaded.start();
  reloaded.call('toggleSettings');
  assert.equal(categoryName(reloaded), 'Visual');
});

test('opening the language list closes an open Settings panel', async t => {
  const a = startup(t, {savedLanguage: 'en'}), doc = a.dom.window.document;
  await a.start();
  const gear = doc.querySelector('[data-settings-toggle]');
  assert.equal(gear.getAttribute('aria-expanded'), 'false');
  gear.click();
  assert.equal(gear.getAttribute('aria-expanded'), 'true');
  assert.equal(doc.getElementById('settings').hidden, false);
  languageButton(a).click();
  assert.ok(doc.querySelector('.lang-menu'), 'The language list opens');
  assert.equal(doc.getElementById('settings').hidden, true, 'Settings closes');
  assert.equal(gear.getAttribute('aria-expanded'), 'false');
});

test('a saved language applies at startup without asking', async t => {
  for (const [id, settings, language] of [['zh-Hans', '设置', '外观'], ['de', 'Einstellungen', 'Darstellung'], ['ar', 'الإعدادات', 'المظهر']]) {
    const a = startup(t, {savedLanguage: id}), doc = a.dom.window.document;
    await a.start();
    assert.equal(doc.querySelector('.lang-overlay'), null);
    assert.equal(a.announcements, 1);
    assert.equal(toggleLabel(a), settings);
    assert.equal(languageButton(a).querySelector('img').getAttribute('src'), `flags/${LANGUAGES.find(language => language.id === id).flag}.svg`);
    a.call('toggleSettings');
    assert.equal(doc.getElementById('settings').lang, id);
    assert.equal(categoryName(a), language);
  }
});

test('an unknown saved value, or a catalog that fails to load, starts in English', async t => {
  const unknown = startup(t, {savedLanguage: 'zh-Hant'});
  await unknown.start();
  assert.equal(toggleLabel(unknown), 'Settings');
  assert.equal(unknown.announcements, 1);

  const broken = startup(t, {savedLanguage: 'fr'});
  broken.context.loadLanguage = async () => false;
  await broken.start();
  assert.equal(toggleLabel(broken), 'Settings');
  assert.equal(broken.announcements, 1, 'Startup carries on');
  assert.equal(broken.state.pgn, '1. e4 e5 2. Nf3');
  broken.call('toggleSettings');
  assert.equal(categoryName(broken), 'Visual');
  assert.equal(languageButton(broken).querySelector('img').getAttribute('src'), 'flags/GB.svg', 'The flag shows the language in use');
  // Choosing a language whose catalog cannot load keeps English and saves nothing.
  languageButton(broken).click();
  languageChoice(broken, 'de').click();
  await settle();
  assert.equal(broken.store[LANGUAGE_STORAGE_KEY], 'fr', 'The earlier choice is kept as it was');
  assert.equal(categoryName(broken), 'Visual');
  assert.equal(languageButton(broken).querySelector('img').getAttribute('src'), 'flags/GB.svg');
});

test('a choice saved in another tab applies here', async t => {
  const a = startup(t, {savedLanguage: 'en'});
  await a.start();
  await a.call('languageStorageChanged', {[LANGUAGE_STORAGE_KEY]: {newValue: 'zh-Hans'}}, 'local');
  assert.equal(toggleLabel(a), '设置');
  await a.call('languageStorageChanged', {[LANGUAGE_STORAGE_KEY]: {newValue: 'xx'}}, 'local');
  await a.call('languageStorageChanged', {settings: {newValue: {}}}, 'local');
  assert.equal(toggleLabel(a), '设置');
  await a.call('languageStorageChanged', {[LANGUAGE_STORAGE_KEY]: {newValue: 'es'}}, 'local');
  assert.equal(toggleLabel(a), 'Ajustes');
});

test('the flag beside Settings switches immediately, keeps the game and remembers the choice', async t => {
  const a = startup(t, {savedLanguage: 'en'}), doc = a.dom.window.document;
  a.store.languageNoticeSeen = LANGUAGES.map(language => language.id); // the notice has its own test
  await a.start();
  a.call('go', 2);
  const positions = a.state.positions, idx = a.state.idx;
  a.call('toggleSettings');
  const categories = [...doc.querySelectorAll('.set-category .lib-dd-opt')].map(option => option.dataset.category);
  assert.equal(categories[0], 'visual', 'Visual is listed first');
  assert.ok(!categories.includes('language'), 'Language is no longer a Settings category');

  let steps = 0;
  a.replace('navNext', () => { steps++; });
  const button = languageButton(a);
  button.click();
  const menu = doc.querySelector('.lang-menu');
  assert.equal(menu.getAttribute('role'), 'menu');
  assert.equal(menu.getAttribute('aria-label'), 'Language');
  const choice = id => languageChoice(a, id);
  assert.equal(choice('en').getAttribute('aria-checked'), 'true');
  assert.ok(!menu.contains(doc.activeElement), 'The list never takes keyboard focus');
  assert.equal(choice('zh-Hans').querySelector('.lang-option-native').lang, 'zh-Hans');
  assert.equal(choice('zh-Hans').querySelector('img').getAttribute('src'), 'flags/CN.svg');
  assert.equal(choice('pt-BR').querySelector('img').getAttribute('src'), 'flags/BR.svg');
  assert.equal(choice('da').querySelector('.lang-option-native').textContent, 'Dansk');
  assert.equal(choice('da').querySelector('.lang-option-alt').textContent, 'Danish');
  assert.doesNotMatch(menu.textContent, /still in English|saved in this browser/, 'No notes under the language list');

  // Only a press chooses: the arrow keys close the list and keep moving through the game.
  doc.activeElement.dispatchEvent(new a.dom.window.KeyboardEvent('keydown', {key: 'ArrowRight', bubbles: true}));
  assert.equal(doc.querySelector('.lang-menu'), null, 'An arrow key closes the list');
  assert.equal(button.getAttribute('aria-expanded'), 'false');
  assert.equal(steps, 1, 'The arrow key still moves through the game');
  await settle();
  assert.equal(a.store[LANGUAGE_STORAGE_KEY], 'en', 'Arrow keys choose no language');
  button.click();

  choice('zh-Hans').click();
  await settle();
  assert.equal(doc.querySelector('.lang-menu'), null, 'Choosing closes the list');
  assert.equal(button.getAttribute('aria-expanded'), 'false');
  assert.ok(!doc.querySelector('.lang-menu, [data-language-toggle]')?.contains(doc.activeElement), 'Nothing about the language keeps focus');
  doc.activeElement.dispatchEvent(new a.dom.window.KeyboardEvent('keydown', {key: 'ArrowRight', bubbles: true}));
  await settle();
  assert.equal(steps, 2, 'After choosing, the arrow keys move through the game');
  assert.equal(a.store[LANGUAGE_STORAGE_KEY], 'zh-Hans');
  assert.equal(button.querySelector('img').getAttribute('src'), 'flags/CN.svg', 'The flag shows the chosen language');
  assert.equal(button.getAttribute('aria-label'), '语言: 简体中文');
  assert.equal(doc.getElementById('settings').hidden, true, 'Opening the list closed Settings');
  a.call('toggleSettings');
  assert.equal(doc.getElementById('settings').lang, 'zh-Hans');
  assert.equal(categoryName(a), '外观');
  assert.equal(doc.querySelector('.set-category .lib-dd-btn .set-category-copy').dataset.eyebrow, '设置', 'The CSS eyebrow label is translated too');
  assert.doesNotMatch(css, /content:\s*["'][A-Za-z]/, 'Visible CSS text must come from translatable markup');
  assert.equal(a.state.positions, positions); assert.equal(a.state.idx, idx);
  assert.equal(a.state.settings.language, undefined, 'Kept apart from resettable settings');

  button.click();
  assert.equal(choice('zh-Hans').getAttribute('aria-checked'), 'true');
  assert.equal(choice('en').querySelector('.lang-option-alt').textContent, '英语');
  choice('fr').click();
  await settle();
  assert.equal(a.store[LANGUAGE_STORAGE_KEY], 'fr');
  a.call('toggleSettings');
  assert.equal(categoryName(a), 'Apparence');
  button.click();
  assert.equal(choice('en').querySelector('.lang-option-alt').textContent, 'Anglais');

  // Escape and a press elsewhere close the list without choosing.
  doc.activeElement.dispatchEvent(new a.dom.window.KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
  assert.equal(doc.querySelector('.lang-menu'), null);
  assert.equal(button.getAttribute('aria-expanded'), 'false');
  button.click();
  doc.querySelector('.topbar .brand').dispatchEvent(new a.dom.window.MouseEvent('mousedown', {bubbles: true}));
  assert.equal(doc.querySelector('.lang-menu'), null);
  button.click(); button.click();
  assert.equal(doc.querySelector('.lang-menu'), null, 'Pressing the flag again closes the list');
  await settle();
  assert.equal(a.store[LANGUAGE_STORAGE_KEY], 'fr');
});

test('choosing a language other than English shows the translations notice once per language', async t => {
  const a = startup(t, {savedLanguage: 'en'}), doc = a.dom.window.document;
  await a.start();
  const button = languageButton(a), notice = () => doc.querySelector('.lang-notice');
  const choose = async id => { button.click(); languageChoice(a, id).click(); await settle(); };

  await choose('fr');
  assert.equal(notice().getAttribute('role'), 'dialog');
  assert.equal(notice().lang, 'fr', 'Written in the chosen language');
  assert.equal(notice().querySelector('.lang-notice-title').textContent, 'Les traductions sont récentes');
  assert.match(notice().querySelector('.lang-notice-text').textContent, /maladroite \? Signalez-la-nous via Avis\.$/);
  assert.equal(doc.activeElement, notice().querySelector('[data-notice-action="ok"]'));
  assert.equal(notice().querySelector('[data-notice-action="ok"]').textContent, 'Compris');
  assert.equal(notice().querySelector('[data-notice-action="english"]').textContent, 'Passer en anglais');
  assert.deepEqual(a.store.languageNoticeSeen, ['fr']);
  assert.ok(doc.querySelector('.lang-menu'), 'The list stays open beside the card');
  assert.equal(notice().querySelector('.lang-notice-flag').getAttribute('src'), 'flags/FR.svg', 'The card shows the new flag');
  notice().querySelector('[data-notice-action="ok"]').click();
  assert.equal(notice(), null);
  assert.equal(doc.querySelector('.lang-menu'), null, 'Got it closes the list too');
  assert.equal(doc.activeElement, button, 'Focus returns to the flag');
  assert.equal(a.store[LANGUAGE_STORAGE_KEY], 'fr', 'Got it keeps the language');

  await choose('de');
  assert.equal(notice().querySelector('.lang-notice-title').textContent, 'Die Übersetzungen sind neu');
  notice().dispatchEvent(new a.dom.window.KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
  assert.equal(notice(), null, 'Escape closes it');
  assert.equal(doc.querySelector('.lang-menu'), null, 'and the list');
  assert.deepEqual(a.store.languageNoticeSeen, ['fr', 'de']);

  await choose('fr');
  assert.equal(notice(), null, 'Each language shows it once');
  await choose('en');
  assert.equal(notice(), null, 'Never for English');

  await choose('da');
  assert.equal(notice().querySelector('.lang-notice-text').textContent,
    'Chess Review er skrevet på engelsk. Det meste er oversat, men nogle dele vises stadig på engelsk. Har du set en klodset oversættelse? Fortæl os det via Feedback.');
  notice().querySelector('[data-notice-action="english"]').click();
  await settle();
  assert.equal(notice(), null);
  assert.equal(a.store[LANGUAGE_STORAGE_KEY], 'en', 'Use English switches back and saves it');
  assert.equal(doc.querySelector('.lang-menu'), null);
  assert.equal(toggleLabel(a), 'Settings');
  assert.equal(button.getAttribute('aria-label'), 'Language: English');

  // Pressing the flag closes the list and leaves the card; opening the list again closes the card.
  await choose('es');
  assert.ok(notice() && doc.querySelector('.lang-menu'));
  button.click();
  assert.equal(doc.querySelector('.lang-menu'), null);
  assert.ok(notice(), 'The card waits to be answered');
  button.click();
  assert.equal(notice(), null);
  assert.ok(doc.querySelector('.lang-menu'));
});

test('a language saved earlier or chosen in another tab shows no translations notice', async t => {
  const a = startup(t, {savedLanguage: 'de'}), doc = a.dom.window.document;
  await a.start(); await settle();
  assert.equal(doc.querySelector('.lang-notice'), null);
  await a.call('languageStorageChanged', {[LANGUAGE_STORAGE_KEY]: {newValue: 'it'}}, 'local');
  await settle();
  assert.equal(doc.querySelector('.lang-notice'), null);
  assert.equal(a.store.languageNoticeSeen, undefined);
});

test('resetting every settings category leaves the language choice alone', async t => {
  const a = startup(t, {savedLanguage: 'zh-Hans'});
  await a.start();
  a.call('toggleSettings');
  await a.call('resetVisualSettings'); await a.call('resetEngineSettings'); await a.call('resetReviewSettings');
  await a.call('resetSettingKeys', a.run('SOUND_SETTING_KEYS'));
  await settle();
  assert.equal(a.store[LANGUAGE_STORAGE_KEY], 'zh-Hans');
  assert.equal(a.dom.window.document.getElementById('settings').lang, 'zh-Hans');
});
