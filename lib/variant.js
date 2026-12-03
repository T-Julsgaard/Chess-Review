// Game variants. The bundled Stockfish plays standard chess and Chess960, so games in
// either can be reviewed, including games from a custom start position or with odds
// (standard rules from a set-up board). The other variants change what a legal move or a
// win is, and need a variant engine and rules the extension doesn't have. They are named
// here so imports can say so plainly instead of failing on the first odd move or, worse,
// reviewing a King of the Hill or Three-check game as if it were standard chess.

const VARIANTS = [
  {key: 'standard', name: 'Standard chess', supported: true, aliases: ['standard', 'chess', 'normal']},
  {key: 'chess960', name: 'Chess960', supported: true,
    aliases: ['chess960', '960', 'fischerandom', 'fischerrandom', 'fischerrandomchess', 'freestyle', 'freestylechess']},
  {key: 'fromPosition', name: 'Custom position', supported: true,
    aliases: ['fromposition', 'customposition', 'custom', 'odds', 'oddschess']},
  {key: 'crazyhouse', name: 'Crazyhouse', supported: false, aliases: ['crazyhouse', 'zh']},
  {key: 'bughouse', name: 'Bughouse', supported: false, aliases: ['bughouse']},
  {key: 'kingOfTheHill', name: 'King of the Hill', supported: false, aliases: ['kingofthehill', 'koth']},
  {key: 'threeCheck', name: 'Three-check', supported: false, aliases: ['threecheck', '3check']},
  {key: 'antichess', name: 'Antichess', supported: false, aliases: ['antichess', 'giveaway', 'suicide', 'losingchess', 'losers']},
  {key: 'atomic', name: 'Atomic', supported: false, aliases: ['atomic']},
  {key: 'horde', name: 'Horde', supported: false, aliases: ['horde']},
  {key: 'racingKings', name: 'Racing Kings', supported: false, aliases: ['racingkings']},
  {key: 'fourPlayer', name: '4 Player Chess', supported: false, aliases: ['4playerchess', 'fourplayerchess', '4pc']},
];
const BY_ALIAS = new Map(VARIANTS.flatMap(variant => variant.aliases.map(alias => [alias, variant])));
const squash = value => String(value ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');

/** A variant by any name a site or PGN uses ("King of the Hill", "kingOfTheHill", "3-check"…). */
export function variantByName(name) {
  const known = BY_ALIAS.get(squash(name));
  if (known) return {key: known.key, name: known.name, supported: known.supported};
  // An unfamiliar label is not proof of different rules: let the moves decide.
  return {key: 'unknown', name: String(name ?? '').trim(), supported: true};
}

function pgnTag(pgn, tag) {
  return new RegExp('^\\s*\\[' + tag + '\\s+"([^"\\r\\n]*)"\\s*\\]', 'mi').exec(String(pgn || ''))?.[1];
}

/**
 * The variant of an imported game, from its PGN [Variant] tag and, for Chess.com
 * archive games, the API's `rules` field. Returns {key, name, supported}.
 */
export function gameVariant({pgn = '', rules = ''} = {}) {
  for (const label of [pgnTag(pgn, 'Variant'), rules]) {
    if (!squash(label)) continue;
    const variant = variantByName(label);
    if (variant.key !== 'unknown') return variant;
  }
  return pgnTag(pgn, 'FEN') ? variantByName('fromPosition') : variantByName('standard');
}

/** Chess.com Variants games live at /variants/<name>/game/<id>; null for any other page. */
export function chesscomVariantsPage(url) {
  let path;
  try { path = new URL(url, 'https://www.chess.com').pathname; } catch { return null; }
  const slug = /^\/variants\/([^/]+)\/game\//i.exec(path)?.[1];
  if (!slug) return null;
  const variant = variantByName(slug);
  if (variant.key !== 'unknown') return variant;
  const words = decodeURIComponent(slug).replace(/[-_]+/g, ' ').trim();
  return {key: 'unknown', name: words.charAt(0).toUpperCase() + words.slice(1), supported: false};
}

/**
 * True for the start of a whole game: one of the 960 Chess960 starting arrays, the standard
 * start included, with White to move on move 1. A set-up position or a game excerpt is not.
 */
export function isChess960Start(fen) {
  const [board, turn, , , , move] = String(fen || '').split(' ');
  const ranks = String(board || '').split('/'), back = ranks[7] || '';
  if (ranks.length !== 8 || turn !== 'w' || move !== '1') return false;
  if (ranks[1] !== 'pppppppp' || ranks[6] !== 'PPPPPPPP' || ranks.slice(2, 6).some(rank => rank !== '8')) return false;
  if (ranks[0] !== back.toLowerCase() || [...back].sort().join('') !== 'BBKNNQRR') return false;
  const at = piece => [...back].flatMap((symbol, i) => symbol === piece ? [i] : []);
  const [bishops, rooks, king] = [at('B'), at('R'), back.indexOf('K')];
  return bishops[0] % 2 !== bishops[1] % 2 && rooks[0] < king && king < rooks[1];
}

/** The user-facing reason an unsupported variant can't be reviewed. */
export function unsupportedVariantMessage(variant) {
  return `${variant.name || 'This variant'} games can't be reviewed. The engine only plays standard chess and Chess960 (including custom start positions).`;
}

/** Throws the user-facing error when an imported game is in a variant the engine can't play. */
export function assertReviewableVariant(source) {
  const variant = gameVariant(source);
  if (!variant.supported) {
    const error = new Error(unsupportedVariantMessage(variant));
    error.code = 'UNSUPPORTED_VARIANT';
    error.variant = variant.key;
    throw error;
  }
  return variant;
}
