import test from 'node:test';
import assert from 'node:assert/strict';
import {LIBRARY_LIMIT, trimLibrary, importRoom, displacedBy} from '../lib/library-capacity.js';

const games = (n, fav = () => false) => Array.from({length: n}, (_, i) => ({id: String(i), fav: fav(i)}));
const ids = list => list.map(rec => rec.id);

test('the library keeps 500 games', () => {
  assert.equal(LIBRARY_LIMIT, 500);
  const list = games(5);
  assert.equal(trimLibrary(list, 5).library, list, 'a library within the limit is left alone');
});

test('the games saved longest ago make room, but favorites always stay', () => {
  const {library, dropped} = trimLibrary(games(7, i => i === 5 || i === 6), 5);
  assert.deepEqual(ids(library), ['0', '1', '2', '5', '6'], 'order is kept');
  assert.deepEqual(ids(dropped), ['3', '4']);
});

test('the newest game survives its own save even when everything else is a favorite', () => {
  const {library, dropped} = trimLibrary(games(4, i => i > 0), 3);
  assert.deepEqual(ids(library), ['0', '1', '2', '3']);
  assert.deepEqual(dropped, []);
});

test('the import knows how many games fit and how many it would push out', () => {
  const library = games(8, i => i < 2);
  assert.equal(importRoom(library, 10), 8, 'favorites take room an import cannot use');
  assert.equal(displacedBy(library, 1, 10), 0);
  assert.equal(displacedBy(library, 5, 10), 3);
  assert.equal(displacedBy(library, 50, 10), 6, 'an import never pushes out more than the non-favorites');
  assert.equal(importRoom(games(10, () => true), 10), 0);
});
