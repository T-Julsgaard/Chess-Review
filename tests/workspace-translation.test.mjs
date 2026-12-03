import test from 'node:test';
import assert from 'node:assert/strict';
import {app, loadGame, settle} from './helpers/app.mjs';
import {WORKSPACE_LANGUAGES, createTranslator, loadLanguage} from '../lib/i18n/index.js';
import {createWorkspaceLocalization} from '../lib/i18n/workspace.js';
import {LearningWorkspace} from '../lib/learning/workspace.js';

test('concept rows, puzzle modes, practice controls and credits localize in all workspace languages', async t => {
  const a = app(t), doc = a.dom.window.document;
  loadGame(a, '1. e4 e5');
  a.call('computeDerived'); a.call('buildUI');
  a.state.practice = {i: 0, spots: Array(7)};
  a.call('renderControls');
  a.call('openCredits');

  const learning = new LearningWorkspace({document: doc, storage: a.context.browserAPI.storage.local});
  learning.puzzles = [];
  const concepts = learning.conceptsView(), puzzles = learning.puzzlesView();
  doc.body.append(concepts, puzzles);
  const rows = [...concepts.querySelectorAll('.learn-library-row')];
  const titles = rows.map(row => row.querySelector('h3'));
  const metadata = rows.map(row => row.querySelector('p'));
  const learnButtons = rows.map(row => row.querySelector('button'));
  const loosePieces = titles.find(title => title.textContent === 'Notice loose pieces');
  const knockout = puzzles.querySelector('[data-mode="knockout"] .puzzle-mode-name');
  const practice = doc.querySelector('.practice-pos'), hint = doc.querySelector('.practice-hint');
  const disclaimer = doc.querySelector('.credits-disclaimer').firstChild;
  const translated = [...titles, ...metadata, ...learnButtons, knockout, practice, hint];
  const english = translated.map(node => node.textContent);
  const englishDisclaimer = disclaimer.data;

  const localization = createWorkspaceLocalization(doc.body);
  for (const id of WORKSPACE_LANGUAGES) {
    await loadLanguage(id);
    const translator = createTranslator(id);
    localization.setLanguage(translator);
    translated.forEach((node, i) => assert.notEqual(node.textContent, english[i], `${id}: ${english[i]}`));
    assert.notEqual(disclaimer.data, englishDisclaimer, id);
    assert.match(practice.textContent, /1\/7/, id);
    for (const label of ['Knockout. Go!', 'Knockout progress']) {
      assert.ok(translator.workspaceExact(label), `${id}: ${label}`);
    }
  }
  assert.equal(loosePieces.textContent, 'Find ubeskyttede brikker');
  assert.equal(metadata[0].textContent, '2 øvelser · Introduktion');
  assert.equal(learnButtons[0].textContent, 'Lær →');
  assert.equal(knockout.textContent, 'Eliminering');
  assert.equal(practice.textContent, 'Øvelse 1/7');
  assert.equal(hint.textContent, 'Tip');
  assert.match(disclaimer.data, /^Chess Review er et uafhængigt, uofficielt værktøj\./);
  assert.equal(createTranslator('da').workspace('Knockout. Go!'), 'Eliminering. Start!');

  a.state.practice.i = 1;
  a.call('renderControls');
  await settle();
  assert.equal(practice.textContent, 'Øvelse 2/7');
  localization.setLanguage(createTranslator('en'));
  assert.equal(practice.textContent, 'Practice 2/7');
  english[translated.indexOf(practice)] = 'Practice 2/7';
  assert.deepEqual(translated.map(node => node.textContent), english);
  assert.equal(disclaimer.data, englishDisclaimer);
});
