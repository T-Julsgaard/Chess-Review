// Helpers shared by the engine-explanation phrasebooks in this folder.
//
// A phrasebook words the facts lib/move-explanation.js finds. It exports:
//   label({piece, capture, to, promotion, castle})  the text of a move link
//   say(person, act)   a sentence: a subject ('you', 'they', 'w', 'b') and what it does
//   list(items)        "a, b and c"
//   check(kind)        a suffix for a move that also gives check ('direct', 'double', 'discovered')
//   m                  messages; a fact has `ing` (after a move: "…, forking the king"),
//                      `act` (after a subject) and sometimes `line` (a whole sentence)
//   length, wrap       optional: the visible length that fits two lines, and a
//                      wrapper for each sentence (right-to-left isolation)
// A piece arrives as {type, color, poss, square}: poss is 'your', 'their', 'the'
// (no viewer) or 'color' (no viewer, named by its color). Arguments `p` and `to`
// are persons ('you', 'they', 'w', 'b'); `k` is a seed for varied wording.
// Explanations must fit two lines of the Insights panel (about 100 characters).

export const cap = (text, locale) => text ? (locale ? text[0].toLocaleUpperCase(locale) : text[0].toUpperCase()) + text.slice(1) : text;
// "a, b and c" in a language's own words.
export const joiner = (and, comma = ', ') => items => items.length < 2 ? items.join('') : items.slice(0, -1).join(comma) + and + items.at(-1);
// A verb for a person, from "you|they|color" forms. A missing color form uses the "they" form.
export const form = (p, forms) => {
  const f = forms.split('|');
  return p === 'you' ? f[0] : p === 'they' ? f[1] ?? f[0] : f[2] ?? f[1] ?? f[0];
};
// A sentence from a subject (possibly empty) and what it does.
export const sentence = (subject, act, end = '.', locale) => cap(subject ? subject + ' ' + act : act, locale) + end;
// The same move or position always reads the same way.
export const pick = (options, k) => options[k % options.length];
