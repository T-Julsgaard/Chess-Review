// Brilliant moves — the moves a review rated Brilliant, kept with each saved game so the library
// can list a player's brilliant moves across all their games and turn one into a shareable image.
//
// Each library game keeps `brilliants`: [{ply, san, from, to, fen (after the move), moveNo, side}],
// both sides' moves. The collection shows the moves of the side the game was saved for (meSide).
// A game saved before this existed has no `brilliants` yet; it is filled from its saved analysis.

/** The brilliant moves of a classified game. positions[i] is the position after ply i. */
export function brilliantMoves(positions, classif) {
  const moves = [];
  for (let ply = 1; ply < positions.length; ply++) {
    if (classif?.[ply] !== 'brilliant') continue;
    const position = positions[ply], before = positions[ply - 1];
    if (!position?.san || !position.from || !position.to) continue;
    moves.push({ply, san: position.san, from: position.from, to: position.to, fen: position.fen,
      moveNo: Number(String(before?.fen || '').split(' ')[5]) || Math.ceil(ply / 2), side: position.color === 'b' ? 'b' : 'w'});
  }
  return moves;
}

/** True when a saved game has not had its brilliant moves recorded yet. */
export const needsBrilliants = rec => !!rec?.pgn && !Array.isArray(rec.brilliants);

const PLATFORMS = [
  {id: 'chesscom', name: 'Chess.com', host: /(?:^|\.)chess\.com$/i},
  {id: 'lichess', name: 'Lichess', host: /(?:^|\.)lichess\.org$/i},
];
/** The site a saved game was played on, from its URL or its PGN's Site/Link header; null if unknown. */
export function platformOf(rec) {
  const headers = Object.fromEntries([...String(rec?.pgn || '').matchAll(/^\[(\w+)\s+"([^"\r\n]*)"\]\s*$/gm)].map(m => [m[1], m[2]]));
  for (const value of [rec?.meta?.url, rec?.url, headers.Link, headers.Site]) {
    let host = '';
    try { host = new URL(value).hostname; } catch { host = String(value || '').trim(); }
    const platform = PLATFORMS.find(item => item.host.test(host));
    if (platform) return {id: platform.id, name: platform.name};
  }
  return null;
}

/** "23. Rxf7!!" for White, "23… Rxf7!!" for Black. */
export function moveLabel(move) {
  return `${move.moveNo}${move.side === 'b' ? '…' : '.'} ${move.san}!!`;
}

/**
 * Every brilliant move of the saved games, by the side each game was saved for, newest game first
 * and in game order within a game. Each entry: {id, rec, move, player, opponent, rating,
 * opponentRating, platform, date, flipped}.
 */
export function brilliantEntries(library) {
  const entries = [];
  const games = [...(Array.isArray(library) ? library : [])].sort((a, b) => (Number(b.savedAt) || 0) - (Number(a.savedAt) || 0));
  for (const rec of games) {
    const side = rec?.meSide === 'b' ? 'b' : 'w';
    for (const move of Array.isArray(rec?.brilliants) ? rec.brilliants : []) {
      if (move?.side !== side || !move.fen || !move.san) continue;
      entries.push({id: `${rec.id}:${move.ply}`, rec, move, player: rec.myName || '', opponent: rec.opName || '',
        rating: rec.myRating ?? null, opponentRating: rec.opRating ?? null, platform: platformOf(rec),
        date: String(rec.date || ''), flipped: side === 'b'});
    }
  }
  return entries;
}

/** A PGN date ("2026.11.03", "2026.11.??") as "2026-11-03" / "2026-11", or "". */
export function pgnDate(value) {
  const [year, month, day] = String(value || '').split('.');
  if (!/^\d{4}$/.test(year || '')) return '';
  if (!/^\d{2}$/.test(month || '')) return year;
  return /^\d{2}$/.test(day || '') ? `${year}-${month}-${day}` : `${year}-${month}`;
}

/** A file name for a brilliant move's image. */
export function imageFileName(entry) {
  const safe = text => String(text || '').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '');
  const parts = ['brilliant', safe(entry.player), safe(entry.move.san), safe(pgnDate(entry.date))].filter(Boolean);
  return parts.join('-') + '.png';
}
