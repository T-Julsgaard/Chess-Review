import test from 'node:test';
import assert from 'node:assert/strict';
import {Chess} from '../lib/chess.js';
import {explainMove} from '../lib/move-explanation.js';
import {WORKSPACE_LANGUAGES, createTranslator, loadLanguage} from '../lib/i18n/index.js';

const LANGUAGES = WORKSPACE_LANGUAGES.filter(id => id !== 'en');
const bookOf = async id => (await import(`../lib/i18n/explanations/${id}.js`)).default;
const BAD = /\bundefined\b|\bnull\b|\bNaN\b|\[object|\$\{/;

function position(pgn, played) {
  const board = new Chess(); board.loadPgn(pgn);
  const beforeFen = board.fen(); board.move(played);
  return {beforeFen, afterFen:board.fen(), category:'blunder'};
}
const MATE = {...position('1. f3 e5', 'g4'), beforeScore:{cp:-30}, afterScore:{mate:-1}, beforePv:'g2g3 d7d5', afterPv:'d8h4'};

// Arguments for every message, in several variants: whose pieces they are and who is speaking.
function samples() {
  const ref = (type, poss, square = type === 'k' ? null : 'e4', color = 'b') => ({type, color, poss, square});
  const out = [];
  for (const poss of ['your', 'their', 'the', 'color']) for (const p of ['you', 'they', 'w', 'b', null]) {
    const piece = ref('n', poss), rook = ref('r', poss, 'a8', 'w');
    out.push({p, own:poss === 'your' ? 'your' : 'their', at:piece, named:ref('q', poss), target:rook, front:ref('b', poss), back:ref('k', poss),
      also:piece, king:ref('k', poss), facing:ref('k', poss), piece:ref('p', poss, 'c5'), guard:piece, by:ref('q', poss, 'd1', 'w'),
      targets:[ref('k', poss), rook], rest:[rook, piece], won:['r', 'p', 'p'], lost:['n'], doubled:true,
      pawns:{poss}, kind:'double', square:'e6', wing:p === 'they' ? 'queenside' : 'kingside', poss, type:'b', close:p !== 'w', file:'e',
      ward:'d5', squares:['d5', 'e4'], captured:'r', check:true, n:3, link:'1', ing:'…', reply:p === 'you', theirs:p === 'they',
      to:p === 'you' ? 'they' : p || 'w', winning:p !== 'b', much:true, color:p === 'b' ? 'b' : 'w', pawn:'d2', k:poss.length});
  }
  return out;
}
const texts = value => Array.isArray(value) ? value : [value];

test('every phrasebook words every engine explanation message', async () => {
  const reference = await bookOf('de');
  const ids = Object.keys(reference.m).sort();
  for (const id of LANGUAGES) {
    const book = await bookOf(id);
    assert.deepEqual(Object.keys(book.m).sort(), ids, `${id} has the same messages as de`);
    for (const key of ['label', 'say', 'list', 'check']) assert.equal(typeof book[key], 'function', `${id}.${key}`);
    for (const name of ids) {
      const entry = book.m[name], expected = reference.m[name];
      const forms = typeof expected === 'function' ? [null] : Object.keys(expected);
      assert.deepEqual(typeof entry === 'function' ? [null] : Object.keys(entry).sort(), [...forms].sort(), `${id} ${name} has the same forms`);
      for (const args of samples()) for (const form of forms) {
        // A line is only asked for in the voices that have one.
        if (form === 'line' && name === 'defend' && args.p !== 'you') continue;
        // No speaker (no viewer, or the text after a move) only words a fact's clause and the quality lines.
        if (!args.p && form !== 'ing' && !['best', 'great'].includes(name)) continue;
        const render = form ? entry[form] : entry;
        if (typeof render !== 'function') continue;
        // "by" is a piece type when capturing, and "back" a flag when winning material back.
        const call = {...args, ...name === 'captureWith' && {by:'p'}, ...name === 'win' && {back:args.p === 'they'}};
        for (const text of texts(render(call))) {
          assert.equal(typeof text, 'string', `${id} ${name} ${form}`);
          assert.ok(text.trim() && !BAD.test(text), `${id} ${name} ${form}: ${text}`);
        }
      }
    }
  }
});

test('move labels, lists and check suffixes read in each language', async () => {
  for (const id of LANGUAGES) {
    const book = await bookOf(id);
    for (const move of [{piece:'n', to:'f3'}, {piece:'p', capture:true, to:'d5'}, {piece:'p', to:'e8', promotion:'q'}, {castle:'kingside'}, {castle:'queenside'}]) {
      const text = book.label(move);
      assert.ok(text && !BAD.test(text) && !/Knight|Pawn|Castle|takes/.test(text), `${id} label ${text}`);
    }
    assert.ok(book.list(['a', 'b', 'c']).includes('a') && book.list(['a', 'b', 'c']).endsWith('c'), id);
    for (const kind of ['direct', 'double', 'discovered']) assert.ok(book.check(kind), `${id} check ${kind}`);
  }
});

test('explanations are translated in the chosen language and English is unchanged', async () => {
  const english = explainMove(MATE);
  assert.equal(english.summary, 'This allows Queen h4, checkmate.');
  assert.equal(english.detail, 'Better was Pawn g3, stopping the mate.');
  for (const id of LANGUAGES) {
    const local = explainMove({...MATE, language:await bookOf(id)});
    assert.notEqual(local.summary, english.summary, id);
    assert.ok(!/allows|Better was|checkmate/.test(local.summary + local.detail), `${id}: ${local.summary} ${local.detail}`);
    // Move links stay links: the threat and the better move are still pointed at.
    const links = explanation => [...explanation.summaryParts, ...explanation.detailParts].filter(part => part.move).map(part => part.move.uci);
    assert.deepEqual(links(local), links(english), id);
    assert.equal(local.threat.uci, 'd8h4');
  }
  assert.deepEqual(explainMove(MATE), english, 'a translated explanation leaves the next English one alone');
});

test('a phrasebook that fails falls back to English', () => {
  const broken = {label:() => 'X', say:() => { throw new Error('broken'); }, list:items => items.join(), check:() => '', m:{}};
  const result = explainMove({...MATE, language:broken});
  assert.equal(result.summary, 'This allows Queen h4, checkmate.');
});

test('Arabic sentences are isolated right to left, and Chinese fits a shorter line', async () => {
  const arabic = explainMove({...MATE, language:await bookOf('ar')});
  assert.ok(arabic.summary.startsWith('⁧') && arabic.summary.endsWith('⁩'));
  const chinese = await bookOf('zh-Hans');
  assert.ok(chinese.length < 104);
  assert.ok(/。$/.test(explainMove({...MATE, language:chinese}).summary));
});

test('loading a language brings its engine explanations', async () => {
  assert.equal(await loadLanguage('de'), true);
  assert.equal(createTranslator('de').explanations, await bookOf('de'));
  assert.equal(createTranslator('en').explanations, null);
});
