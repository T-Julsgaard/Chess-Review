// How many reviewed games the library keeps, and which ones make room for new ones.
// Favorites are never removed to make room: the oldest games without a star go first.

export const LIBRARY_LIMIT = 500;

const starred = rec => !!rec?.fav;

/**
 * Trim a library (newest first) to the limit. The newest game always stays, so a save is never
 * undone by its own trim, even when every other game is a favorite.
 * @returns {{library: object[], dropped: object[]}}
 */
export function trimLibrary(list, limit = LIBRARY_LIMIT) {
  if (list.length <= limit) return {library: list, dropped: []};
  let room = limit - list.filter(starred).length;
  const library = [], dropped = [];
  list.forEach((rec, i) => {
    if (starred(rec)) { library.push(rec); return; }
    (room > 0 || i === 0 ? library : dropped).push(rec);
    room--;
  });
  return {library, dropped};
}

/** How many new games fit before only favorites would be left. */
export function importRoom(library = [], limit = LIBRARY_LIMIT) {
  return Math.max(0, limit - library.filter(starred).length);
}

/** How many existing games adding `count` new ones would remove. */
export function displacedBy(library = [], count = 0, limit = LIBRARY_LIMIT) {
  const games = Math.min(count, importRoom(library, limit));
  return Math.max(0, library.length + games - limit);
}
