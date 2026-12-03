import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {app, settle} from './helpers/app.mjs';

test('incorrect choices contain only four dedicated cues and Off, and each choice persists and previews', async t => {
  const a = app(t), played = [];
  a.replace('triggerAudio', (...args) => played.push(args));
  a.call('buildUI');a.call('toggleSettings');a.call('selectSettingsCategory','sound');
  const doc = a.dom.window.document;
  const choices = a.run('PUZZLE_INCORRECT_SOUNDS');
  const options = () => [...doc.querySelectorAll('.set-puzzle-incorrect .lib-dd-opt')];
  assert.deepEqual(options().map(n => n.textContent), ['Try Again', 'Soft Descent', 'Retro Wobble', 'Wooden Knock', 'Off']);
  for (const [id, label, file] of choices) {
    assert.ok(readFileSync(new URL('../' + file, import.meta.url)).length > 44);
    options().find(n => n.textContent === label).click();
    await settle();await a.run('_settingsWriteQueue');await settle();
    assert.equal(a.store.settings.puzzleIncorrectSound, id);
    assert.equal(played.at(-1)[0], 'https://extension.test/' + file);
    assert.equal(doc.querySelector('.set-puzzle-incorrect .lib-dd-cur').textContent, label);
  }
  for (const legacy of ['01', '09', 'removed', true, undefined]) {
    a.state.settings.puzzleIncorrectSound = legacy;
    a.call('triggerFx', 'puzzleIncorrect');
    assert.equal(played.at(-1)[0], 'https://extension.test/sounds/Wrong/Incorrect.mp3');
  }
  options().find(n => n.textContent === 'Off').click();
  await settle();await a.run('_settingsWriteQueue');
  const count = played.length;a.call('playWrongSound', true);assert.equal(played.length, count);
});

test('generated incorrect cues are distinct playable PCM with headroom and silent boundaries', t => {
  const a = app(t), seen = new Set();
  for (const [, , file] of a.run('PUZZLE_INCORRECT_SOUNDS').slice(1)) {
    const wav = readFileSync(new URL('../' + file, import.meta.url));
    assert.equal(wav.toString('ascii', 0, 4), 'RIFF');
    assert.equal(wav.toString('ascii', 8, 16), 'WAVEfmt ');
    assert.equal(wav.readUInt32LE(4), wav.length - 8);
    assert.equal(wav.readUInt16LE(20), 1);assert.equal(wav.readUInt16LE(22), 1);
    assert.equal(wav.readUInt32LE(24), 48000);assert.equal(wav.readUInt16LE(34), 16);
    assert.equal(wav.readUInt32LE(40), wav.length - 44);
    let peak = 0, energy = 0;
    for (let i = 44; i < wav.length; i += 2) {const v = wav.readInt16LE(i);peak = Math.max(peak, Math.abs(v));energy += v*v;}
    assert.ok(peak > 16000 && peak < 22000);assert.ok(energy > 0);
    assert.equal(wav.readInt16LE(44), 0);assert.ok(Math.abs(wav.readInt16LE(wav.length - 2)) < 10);
    seen.add(wav.toString('base64'));
  }
  assert.equal(seen.size, 3);
});

test('all event volume sliders save independently, preview at their level and reset with countdown volume', async t => {
  const a = app(t), played = [];
  a.replace('triggerAudio', (...args) => played.push(args));
  a.call('buildUI');a.call('toggleSettings');a.call('selectSettingsCategory','sound');
  const doc = a.dom.window.document;
  const events = ['puzzleSuccess', 'puzzleIncorrect', 'move', 'capture', 'check', 'castle', 'runStart'];
  for (const [i, event] of events.entries()) {
    const slider = doc.querySelector(`[data-sound-event="${event}"] input[type=range]`);
    assert.ok(slider.getAttribute('aria-label').includes('volume'));
    slider.value = 20 + i * 10;
    slider.dispatchEvent(new a.dom.window.Event('input'));
    slider.dispatchEvent(new a.dom.window.Event('change'));
    await a.run('_settingsWriteQueue');
    assert.equal(a.store.settings.soundFx[event].volume, 20 + i * 10);
    assert.equal(slider.previousElementSibling.querySelector('b').textContent, (20 + i * 10) + ' %');
    if (event !== 'runStart') assert.equal(played.at(-1)[3], (event === 'puzzleSuccess' ? .25 : 1) * (20 + i * 10) / 100);
  }
  assert.equal(a.state.settings.soundVolume, 50);
  for (const [i, event] of events.entries()) assert.equal(a.call('fxConfig', event).volume, 20 + i * 10);
  await a.call('resetSettingKeys', a.run('SOUND_SETTING_KEYS'));
  for (const event of events) assert.equal(a.call('fxConfig', event).volume, 100);
});

test('check offers Lichess and Sound 01–09 only; a former check candidate falls back to Lichess', async t => {
  const a = app(t);
  a.call('buildUI');a.call('toggleSettings');a.call('selectSettingsCategory','sound');
  const doc = a.dom.window.document;
  const labels = [...doc.querySelectorAll('[data-sound-event="check"] .lib-dd-opt')].map(option => option.textContent);
  assert.deepEqual(labels, ['Lichess', ...Array.from({length: 9}, (_, i) => 'Sound 0' + (i + 1)), 'Off']);
  assert.equal(a.run('EVENT_SOUNDS.check'), undefined);
  a.state.settings.soundFx = {check: {snd: 'check-05-weighted-snap'}};
  assert.equal(a.call('fxConfig', 'check').snd, 'default');
  assert.equal(a.call('fxUrl', 'check'), 'https://extension.test/sounds/Check.mp3');
});

test('all 15 castling variants can be selected, saved and previewed, and check keeps the shared sounds', async t => {
  const a = app(t), played = [];
  a.replace('triggerAudio', (...args) => played.push(args));
  a.call('buildUI');a.call('toggleSettings');a.call('selectSettingsCategory','sound');
  const doc = a.dom.window.document;
  for (const [event, expected] of [['check', 0], ['castle', 15]]) {
    const choices = a.run(`EVENT_SOUNDS.${event} || []`);
    assert.equal(choices.length, expected);
    const controls = () => doc.querySelector(`[data-sound-event="${event}"]`);
    const options = () => [...controls().querySelectorAll('.lib-dd-opt')];
    for (const [id, label, file] of choices) {
      assert.ok(readFileSync(new URL('../' + file, import.meta.url)).length > 44);
      options().find(option => option.textContent === label).click();
      await settle();await a.run('_settingsWriteQueue');await settle();
      assert.equal(a.store.settings.soundFx[event].snd, id);
      assert.equal(played.at(-1)[0], 'https://extension.test/' + file);
      assert.equal(controls().querySelector('.lib-dd-cur').textContent, label);
    }
    // Persisted tuning survives a sound change, including a legacy shared FX.
    await a.call('setFx', event, 'pitch', -2);
    await a.call('setFx', event, 'speed', 1.2);
    await a.call('setFx', event, 'volume', 35);
    options().find(option => option.textContent === 'Sound 02').click();
    await settle();await a.run('_settingsWriteQueue');await settle();
    assert.deepEqual(played.at(-1), ['https://extension.test/sounds/fx/chess_sound_02.wav', -2, 1.2, .35]);
    options().find(option => option.textContent === 'Off').click();
    await settle();await a.run('_settingsWriteQueue');await settle();
    const count = played.length;
    a.call('triggerFx', event);
    controls().querySelector('input').dispatchEvent(new a.dom.window.Event('change'));
    assert.equal(played.length, count);
    assert.equal(a.store.settings.soundFx[event].snd, 'none');
  }
  // Reopen settings from saved data, then restore defaults through the real reset.
  a.state.settings.soundFx = structuredClone(a.store.settings.soundFx);
  a.call('renderSettings');
  for (const event of ['check', 'castle']) {
    assert.equal(doc.querySelector(`[data-sound-event="${event}"] .lib-dd-cur`).textContent, 'Off');
  }
  await a.call('resetSettingKeys', a.run('SOUND_SETTING_KEYS'));
  a.call('renderSettings');
  assert.equal(doc.querySelector('[data-sound-event="check"] .lib-dd-cur').textContent, 'Lichess');
  assert.equal(doc.querySelector('[data-sound-event="castle"] .lib-dd-cur').textContent, 'Lichess');
  for (const [event, file] of [['check', 'Check.mp3'], ['castle', 'Castling.mp3']]) {
    assert.equal(a.call('fxConfig', event).snd, 'default');
    assert.equal(a.call('fxUrl', event), 'https://extension.test/sounds/' + file);
    a.state.settings.soundFx[event] = {snd: 'missing-cue'};
    assert.equal(a.call('fxUrl', event), 'https://extension.test/sounds/' + file);
  }
});

test('Lichess is the default check and castling sound and older explicit Lichess choices still resolve', async t => {
  const a = app(t), played = [];
  a.replace('triggerAudio', (...args) => played.push(args));
  a.call('buildUI');a.call('toggleSettings');a.call('selectSettingsCategory','sound');
  const doc = a.dom.window.document;
  for (const [event, file] of [['check', 'Check.mp3'], ['castle', 'Castling.mp3']]) {
    assert.ok(readFileSync(new URL('../sounds/' + file, import.meta.url)).length > 44);
    await a.call('setFx', event, 'snd', event === 'check' ? '05' : 'castle-02-quick-pair');
    await a.call('setFx', event, 'pitch', -2);
    await a.call('setFx', event, 'speed', 1.2);
    await a.call('setFx', event, 'volume', 35);
    a.call('renderSettings');
    const controls = () => doc.querySelector(`[data-sound-event="${event}"]`);
    const options = [...controls().querySelectorAll('.lib-dd-opt')];
    assert.equal(options.filter(option => option.textContent === 'Lichess').length, 1);
    assert.equal(options[0].textContent, 'Lichess');
    options.find(option => option.textContent === 'Lichess').click();
    await settle();await a.run('_settingsWriteQueue');await settle();
    assert.equal(a.store.settings.soundFx[event].snd, 'default');
    assert.deepEqual(played.at(-1), ['https://extension.test/sounds/' + file, -2, 1.2, .35]);
    // "lichess" was the explicit id before Lichess became the default.
    a.state.settings.soundFx = {...structuredClone(a.store.settings.soundFx), [event]: {snd: 'lichess'}};
    a.call('renderSettings');
    assert.equal(a.call('fxConfig', event).snd, 'default');
    assert.equal(controls().querySelector('.lib-dd-cur').textContent, 'Lichess');
    const count = played.length;
    a.call('triggerFx', event);
    assert.equal(played.length, count + 1);
    assert.equal(played.at(-1)[0], 'https://extension.test/sounds/' + file);
  }
});

test('new check cues contain one short impact with simultaneous layers and no late hit', t => {
  const a = app(t);
  const manifest = JSON.parse(readFileSync(new URL('../sounds/move-event-candidates.json', import.meta.url)));
  const cues = manifest.candidates.filter(cue => cue.event === 'check' && Number(cue.name.slice(0, 2)) >= 16);
  assert.equal(cues.length, 15);
  const hashes = new Set();
  for (const cue of cues) {
    assert.ok(cue.layers.every(layer => layer.at === 0), cue.name);
    const wav = readFileSync(new URL('../' + cue.file, import.meta.url));
    const hash = createHash('sha256').update(wav).digest('hex');
    assert.equal(hash, cue.sha256);hashes.add(hash);
    assert.equal(wav.toString('ascii', 0, 4), 'RIFF');
    assert.equal(wav.toString('ascii', 8, 16), 'WAVEfmt ');
    assert.equal(wav.readUInt32LE(4), wav.length - 8);
    assert.equal(wav.readUInt16LE(20), 1);assert.equal(wav.readUInt16LE(22), 1);
    assert.equal(wav.readUInt32LE(24), 48000);assert.equal(wav.readUInt16LE(34), 16);
    assert.equal(wav.readUInt32LE(40), wav.length - 44);
    const length = (wav.length - 44) / 2;
    assert.ok(length / 48000 >= .045 && length / 48000 <= .13, cue.name);
    let peak = 0, peakAt = 0, energy = 0, lateEnergy = 0;
    for (let i = 0; i < length; i++) {
      const sample = wav.readInt16LE(44 + i * 2);
      if (Math.abs(sample) > peak) {peak = Math.abs(sample);peakAt = i;}
      energy += sample * sample;
      if (i >= .03 * 48000) lateEnergy += sample * sample;
    }
    assert.ok(peak > 16000 && peak <= .881 * 32767, cue.name);
    assert.ok(peakAt < .01 * 48000, `${cue.name}: impact in the first 10 ms`);
    assert.ok(lateEnergy / energy < .05, `${cue.name}: no second hit after 30 ms`);
    assert.equal(wav.readInt16LE(44), 0);assert.equal(wav.readInt16LE(wav.length - 2), 0);
  }
  assert.equal(hashes.size, 15);
  assert.equal(a.call('fxUrl', 'check'), 'https://extension.test/sounds/Check.mp3');
});

test('playback multiplies event and master levels, preserves Soft Retro calibration and mutes events independently', async t => {
  const a = app(t), gains = [];
  a.state.settings.sound = true;a.state.settings.soundVolume = 40;
  a.replace('audioCtx', () => ({state:'running',destination:{},
    createBufferSource: () => ({playbackRate:{},connect: gain => gain,start() {}}),
    createGain: () => {const gain={gain:{},connect() {}};gains.push(gain);return gain;},
  }));
  a.replace('processedFx', async () => ({buffer:{},rate:1}));
  for (const [event, volume, expected] of [['move', 30, .12], ['capture', 80, .32], ['puzzleIncorrect', 0, 0], ['puzzleSuccess', 60, .06]]) {
    await a.call('setFx', event, 'volume', volume);
    a.call('triggerFx', event);await settle();
    assert.ok(Math.abs(gains.at(-1).gain.value - expected) < 1e-12);
  }
  for (const [volume, expected] of [[undefined, 100], [null, 100], ['invalid', 100], [Infinity, 100], [-4, 0], [140, 100], [25, 25]]) {
    a.state.settings.soundFx = {move:{volume}};
    assert.equal(a.call('fxConfig', 'move').volume, expected);
  }
  a.state.settings.soundFx = {move:{snd:'02',pitch:-3,speed:1.3}};
  assert.equal(a.call('fxConfig', 'move').volume, 100);
  await a.call('setFx', 'move', 'volume', 45);
  assert.equal(a.call('fxConfig', 'move').snd, '02');assert.equal(a.call('fxConfig', 'move').pitch, -3);
  assert.equal(a.call('fxConfig', 'move').speed, 1.3);
});
