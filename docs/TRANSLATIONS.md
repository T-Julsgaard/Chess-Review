# Interface languages

Chess Review is in **English** by default. The other language choices are:

| Language | id | Flag |
| --- | --- | --- |
| English (default) | `en` | GB |
| Português (Brasil) | `pt-BR` | BR |
| Español | `es` | ES |
| Русский | `ru` | RU |
| Türkçe | `tr` | TR |
| Bahasa Indonesia | `id` | ID |
| Français | `fr` | FR |
| Italiano | `it` | IT |
| Tiếng Việt | `vi` | VN |
| Deutsch | `de` | DE |
| Polski | `pl` | PL |
| Українська | `uk` | UA |
| العربية | `ar` | SA |
| हिन्दी | `hi` | IN |
| 简体中文 | `zh-Hans` | CN |
| Dansk | `da` | DK |

## Browser and store languages

Chrome, Firefox and Edge read the extension name and short description from
`_locales/<locale>/messages.json` through the message keys in `manifest.json`.
The browser chooses this metadata using its locale, with English as the fallback.
Chess Review still uses its own saved language for the interface.

When adding an interface language, add both messages to its browser catalog.
Use `pt_BR` for `pt-BR` and `zh_CN` for Simplified Chinese (`zh-Hans`).
Run `node --test tests/manifest-locales.test.mjs` to check package coverage.

## What is translated

- **Settings**: every category, tooltip, colour popover and readout, plus the language list behind the flag beside Settings.
- Every language also covers the **toolbar popup, review workspace, library
  and imports, Learn, Playstyle, and the extension's buttons on Chess.com
  and Lichess**. Untranslated source text, including parts of the coach
  phrase banks and lesson content, falls back to English.
- **Engine explanations** (the move explanation under the coach in Insights)
  are worded by a phrasebook for each language; see below. The coach's own
  replies are not part of them.

Learn and Settings share the `Coach: ` rows in `workspace-messages.js`. Translate character titles and use the local spelling of Julie and Ralph. Player names are left alone.

Some text inside Settings stays English on purpose:

- **Move grades** (Brilliant, Great, Best, Excellent, Good, Book, Inaccuracy, Mistake,
  Miss, Blunder). These names match the review badges.
  `tests/i18n.test.mjs` fails if one is added to a catalog.
- **Names**: piece sets, font families, Lichess and the Stockfish builds.
- **Numbers with units** (px, ms, MB, %).

Arabic uses the existing layout for Settings and the rest of the interface.

## How the language is chosen

- **English is always the default.** The browser's language is never used to guess
  one, and there is no first-use prompt.
- **Settings opens on Visual** each time the workspace loads, with Language as the
  next category right beneath it. If they pick another category, Settings
  stays on it until the workspace is closed and opened again.
- Choosing a language applies at once, without reloading the workspace, and saves it
  in extension local storage under the `language` key. That key is separate from
  `settings`, so release resets and the "Reset all … settings" buttons keep it, and it
  survives updates. Other open review tabs follow through `storage.onChanged`.

## Why a translation can never break English

- English is built in (`lib/i18n/messages/en.js`) and never loads a catalog.
- Each settings catalog is a separate file, imported when someone chooses that
  language (`loadLanguage`). A catalog that is missing, has a syntax error or has the
  wrong shape makes `loadLanguage` resolve `false`: the interface stays English, the
  choice is not saved, and startup carries on.
- Entries that are not non-empty strings are dropped, and any error while translating
  shows the English text. Anything missing from a catalog shows in English.
- The background worker reads the toolbar and site labels from the bundled workspace
  table, so it can resolve them without loading a settings catalog.

## Files

| File | Purpose |
| --- | --- |
| `lib/i18n/languages.js` | Supported languages: id, native name and flag (`flags/<code>.svg`). |
| `lib/i18n/messages/en.js` | English source for strings with **stable identifiers** (`language.settings.title`, `language.name.<id>`, …). |
| `lib/i18n/messages/<id>.js` | A catalog: `messages` (stable ids), `text` (settings text keyed by its English source) and `context`. |
| `lib/i18n/workspace-messages.js` | Workspace and popup copy, keyed by English source with one column for each workspace language. |
| `lib/i18n/workspace.js` | Localizes workspace text and accessibility attributes in place, keeping the source for live language switches. |
| `lib/i18n/site-labels.js` | Allowlist of translated labels sent to the in-page review buttons. |
| `lib/i18n/index.js` | Loads catalogs and translates stable ids, settings copy and workspace copy. |
| `lib/i18n/explanations/<id>.js` | The language's engine-explanation phrasebook, loaded with its catalog (`explanations` on the translator). `shared.js` documents the format. |
| `tests/i18n.test.mjs` | Defaults, fallback, broken catalogs, settings switching, and a completeness check of every catalog. |
| `tests/move-explanation-languages.test.mjs` | Every phrasebook words every explanation message; English is unchanged; a failing phrasebook falls back to English. |

New interface text should use a stable identifier in `messages`. The existing
settings panel is written with English literals in `analysis.js`, so it is
translated after rendering by its English text (`text`), like a gettext msgid.
`{0}`, `{1}` mark placeholders; their values are translated again, so
`"{0} sound": "Son : {0}"` also covers "Move sound" and "Capture sound".
When the same English has two meanings, add it under `context` and put
`data-i18n-context="<name>"` on an ancestor element (badge symbols use it for
"Check", the check mark, as opposed to the chess check). Elements with
`translate="no"` are never translated.

Workspace rows use `|` to separate columns. Keep placeholders in all columns.
Captured values in workspace templates are inserted verbatim, so names, moves
and ratings stay intact. Mark DOM containing standalone user text with
`translate="no"`.

## Engine explanations

`lib/move-explanation.js` finds the facts about a move (what it captures, the
tactic, what the reply wins, the better move) and asks the phrasebook to word
them by message id. A phrasebook exports `label` (a move link's text), `say`
(a sentence from a person and what they do), `list`, `check` (the suffix for a
move that also gives check) and `m`, the messages. A fact message has an `ing`
form (after a move: "Better was Knight f3, forking …"), an `act` form (after a
subject) and sometimes a `line` (a whole sentence). Persons are `you`, `they`,
`w` and `b`; pieces arrive with their owner and square, so each language does
its own articles, cases and agreement.

- **English is never a phrasebook.** Without one the original English code
  runs, and any error in a phrasebook shows the English explanation instead.
- **Two lines at most.** An explanation must fit two lines of the Insights panel,
  about 100 characters (`length` lowers this for full-width scripts such as
  Chinese). A better move that does not fit is left to the board's arrow, a
  sentence that is still too long keeps only the move's first fact, and the
  panel falls back to the first sentence.
- Arabic sets `wrap` to isolate each sentence right to left. Chinese and Hindi
  end sentences with their own full stops.

A new language needs `lib/i18n/explanations/<id>.js` with the same message ids
as the others; the test fails until every id is worded.

## Adding a language or a string

1. A new language: add an entry to `LANGUAGES` in `lib/i18n/languages.js` (a BCP 47 id;
   give the script when the language has more than one, e.g. `zh-Hant`), pick a flag
   that exists in `flags/`, add `language.name.<id>` to `en.js` and every catalog, and
   create `lib/i18n/messages/<id>.js` by copying `zh-Hans.js` and translating the values.
2. A new settings string: add it to `zh-Hans.js` and to every other catalog. The tests
   require every catalog to have exactly the same entries as `zh-Hans.js`, with the
   same placeholders.
3. Run `node --test tests/i18n.test.mjs`. The completeness test lists every settings
   string that is still English in Simplified Chinese.
