import test from 'node:test';
import assert from 'node:assert/strict';
import {readdir, readFile} from 'node:fs/promises';
import {DEFAULT_LANGUAGE, LANGUAGES} from '../lib/i18n/languages.js';
import {directories} from '../scripts/package-inputs.mjs';

test('every interface language ships a localized extension name and description', async () => {
  const manifest = JSON.parse(await readFile(new URL('../manifest.json', import.meta.url), 'utf8'));
  assert.ok(directories.includes('_locales'));
  assert.equal(manifest.default_locale, DEFAULT_LANGUAGE);
  assert.equal(manifest.name, '__MSG_extensionName__');
  assert.equal(manifest.description, '__MSG_extensionDescription__');

  const root = new URL('../_locales/', import.meta.url);
  const locales = LANGUAGES.map(({id}) => id === 'zh-Hans' ? 'zh_CN' : id.replaceAll('-', '_'));
  assert.deepEqual((await readdir(root)).sort(), locales.sort());
  for (const locale of locales) {
    const file = new URL(locale + '/messages.json', root);
    const messages = JSON.parse(await readFile(file, 'utf8'));
    for (const [key, limit] of [['extensionName', 75], ['extensionDescription', 132]]) {
      const value = messages[key]?.message;
      assert.equal(typeof value, 'string', locale + ' ' + key);
      assert.ok(value.trim() && value.length <= limit && !value.includes('__MSG_'), locale + ' ' + key);
    }
    assert.match(messages.extensionName.message, /^Chess Review\b/, locale);
  }
});
