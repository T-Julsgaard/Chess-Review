# Attributions & Licenses

This extension is an independent, unofficial tool. It is **not affiliated with,
endorsed by, or sponsored by Chess.com or Lichess**. Third-party components
retain their respective licenses. The records below identify known
sources and licensing terms; entries marked unresolved are not claims of
redistribution permission.

## Community contributions
- **[aciokie](https://github.com/aciokie)** — Contributor
- **[neuroflowinfinix](https://github.com/neuroflowinfinix)** — Contributor
- **[Kristian Julsgaard](https://github.com/Julsgaard)** — Contributor
- **[Arthur Guedes](https://github.com/arthurhguedes)** — Contributor
- **[Thomas Murray](https://github.com/MurrayThomas)** — Contributor
- **[lautpuspa](https://github.com/lautpuspa)** — Contributor
- **[lightskip](https://github.com/lightskip)** — Contributor
- **[titiyi](https://github.com/titiyi)** — Contributor
- **[T-Julsgaard](https://github.com/T-Julsgaard)** — Creator & lead developer

## Chess pieces (bundled SVG sets)
Distributed by Lichess (lila); high-quality vector SVGs.
- **Cburnett** (`pieces-img/cburnett/*.svg`) — Author: Colin M.L. Burnett. License: **GPLv2+**.
- **Merida** (`pieces-img/merida/*.svg`) — Author: Armando Hernandez Marroquin. License: **GPLv2+**.
- **Source:** https://github.com/lichess-org/lila/tree/master/public/piece
- **Licensing reference:** https://github.com/lichess-org/lila/blob/master/COPYING.md
- Note: GPLv2+ permits redistribution (incl. commercial) provided the licence/source terms
  are met. Noncommercial piece sets are excluded from the current build allowlist.

## Board colors
- Boards use selectable flat-color palettes or custom colors. Honeywood is the default.

## Learning library
- **Puzzles:** 216 distinct positions and solution lines from the [Lichess puzzle database](https://database.lichess.org/#puzzles), **CC0 1.0**. Each record retains its puzzle/game sources and source-row hash. See [learning sources](data/learning/SOURCES.md) for selection and verification limits.
- **Lessons and opening instruction:** original Chess Review text and composed teaching positions, **GPL-3.0**. Standard opening lines reuse the existing CC0 Lichess opening book for naming and position recognition.

## Country flags
- **Files:** `flags/*.svg` (used as player avatars when a country is detected)
- **Pack:** **Flag Pack (1.0)** by **Kenney** (www.kenney.nl) — https://www.kenney.nl/assets/flag-pack
- **License:** **CC0 1.0** (public domain) — https://creativecommons.org/publicdomain/zero/1.0/
- Free for personal, educational, and commercial use. Attribution is **not required**; we credit
  **Kenney / www.kenney.nl** here voluntarily, as the pack's license suggests.
- The Chess.com country id → flag mapping in `flags.js` was compiled by hand and
  is original to this project.

## Historical twin portraits
- **Files:** `lib/profile/portraits.js` — 64×64 tone maps (cropped, greyscale, contrast-adjusted,
  vignetted) that the Player profile's historical-twin slide assembles out of chess pieces.
  Built by `scripts/build-twin-portraits.mjs` from photographs on Wikimedia Commons; the photos
  themselves are not shipped. Each entry also carries its credit and source page, shown under the board.
- Mikhail Tal (1982) — Rob C. Croes / Anefo, **CC0** — https://commons.wikimedia.org/wiki/File:Mikhail_Tal_1982or.jpg
- Paul Morphy — unknown author, **public domain** — https://commons.wikimedia.org/wiki/File:Paul_Morphy.jpg
- Adolf Anderssen — unknown author, **public domain** — https://commons.wikimedia.org/wiki/File:Anderssen_Adolf.jpg
- Emanuel Lasker — unknown author, **public domain** — https://commons.wikimedia.org/wiki/File:Emanuel_Lasker_1.jpg
- José Raúl Capablanca (1920) — unknown author, **public domain** — https://commons.wikimedia.org/wiki/File:Jos%C3%A9_Ra%C3%BAl_Capablanca_1920.jpg
- Tigran Petrosian (1962) — Harry Pot / Anefo, **CC0** — https://commons.wikimedia.org/wiki/File:Tigran_Petrosian_1962.2.jpg
- Anatoly Karpov (1979) — Rob C. Croes / Anefo, **CC0** — https://commons.wikimedia.org/wiki/File:Anatoly_Karpov_1979.jpg
- Garry Kasparov (2023) — Lukasz Kobus / European Union, **CC BY 4.0** — https://commons.wikimedia.org/wiki/File:Garry_Kasparov_European_Union_2023_(cropped).jpg
- Bobby Fischer (1966) — John Lent / AP, **public domain** — https://commons.wikimedia.org/wiki/File:Bobby_Fischer_1966_portrait.jpg
- Richard Réti — unknown photographer (Austrian National Library), **public domain** — https://commons.wikimedia.org/wiki/File:Richard_R%C3%A9ti_(1889%E2%80%931929)_OeNB_9471305.jpg
- Magnus Carlsen (2025) — Miroslav Vajdić, **CC BY 4.0** — https://commons.wikimedia.org/wiki/File:Magnus_Carlsen_in_2025.jpg
- Hikaru Nakamura (2026) — ChessKelly, **CC BY 4.0** — https://commons.wikimedia.org/wiki/File:Hikaru_Nakamura_at_the_2026_Naroditsky_Memorial_Rapid_and_Blitz_(v2).jpg
- CC BY 4.0 entries: https://creativecommons.org/licenses/by/4.0/ — changes made: cropped, converted
  to greyscale, contrast-adjusted, vignetted and reduced to 64×64.

## Move sounds
- **Files:** `sounds/move-self.mp3`, `sounds/capture.mp3`, `sounds/Check.mp3`,
  `sounds/Castling.mp3`
- **Source:** Lichess sound set (lila) —
  https://github.com/lichess-org/lila/blob/master/LICENSE
- **License:** commercial sound license purchased by the maintainer.
- **Underlying sample credit:** the samples embed the tag
  "Copyright 2000, Sounddogs.com" (commercial royalty-free library, as redistributed
  by Lichess). Retained here for transparency.

## Check and castling sound contenders
- **Files:** `sounds/check/*.wav` (30 candidates) and `sounds/castle/*.wav`
  (15 candidates).
- **Source:** edited derivatives of the bundled Lichess `move-self.mp3` and
  `capture.mp3` recordings credited above; the underlying sample license applies.
- **Processing:** modest playback-rate changes, filtering, envelope edits and
  layered placement rhythms. Checks 16–30 mix all layers at the same onset for
  one impact, without delayed taps or trailing ticks. No new recordings,
  musical tones or reverb.
- **Reproduce:** `node scripts/generate-move-event-sounds.mjs` (requires FFmpeg on
  `PATH` or `FFMPEG_PATH`). Add `--verify-page` for an isolated Chrome browser check
  (`CHROME_PATH` can override the default Windows Chrome path).
- **Audition:** `docs/move-event-sounds.html` compares all 45 candidates with the
  original move and capture recordings. All candidates are selectable in Sound
  settings. Check now defaults to 16 · Firm Alert; earlier saved choices remain
  available, and the move/capture/castling defaults are unchanged.
- **Details:** `sounds/move-event-candidates.json` records the source hashes,
  processing parameters, durations and levels for each generated file.

## Incorrect puzzle sounds
- **File:** `sounds/Wrong/Incorrect.mp3` — Try Again (display name).
- **Source:** [Pixabay](https://pixabay.com/sound-effects/) — used under the
  **Pixabay Content License** (https://pixabay.com/service/license-summary/):
  free for commercial and non-commercial use, no attribution required; the
  credits below are given voluntarily. (Bundling inside an app is permitted;
  redistributing the bare audio files on another stock/download platform is not.)
- **Creator:** "Training Program Incorrect2" by **timgormly**
  ([Freesound profile](https://freesound.org/people/timgormly/)) — originally a
  CC0 Freesound upload, mirrored to Pixabay via the `freesound_community` account.
  Source: https://pixabay.com/sound-effects/film-special-effects-training-program-incorrect2-88735/
- **Original generated cues:** `sounds/Wrong/soft-descent.wav` (Soft Descent),
  `sounds/Wrong/retro-wobble.wav` (Retro Wobble), and `sounds/Wrong/wooden-knock.wav`
  (Wooden Knock). Synthesized for Chess Review with
  `scripts/generate-incorrect-sounds.mjs`; no external samples.

## Puzzle success sounds
- **Files:** `sounds/success/*.wav` — Warm Marimba, Crystal Chime, Gentle Piano,
  Soft Retro, and Airy Bloom.
- **Source:** generated with ChatGPT and supplied by the maintainer for Chess Review.

## Chess engine
- **Files:** `engine/stockfish*.js`, `engine/stockfish*.wasm`
- **Project:** Stockfish.js by Nathan Rugg (nmrugg), a JS/WASM port of Stockfish —
  https://github.com/nmrugg/stockfish.js
- **Default:** Stockfish.js 18.0.0 Lite single-threaded NNUE, copyright 2026 Chess.com, LLC.
  Official files `stockfish-18-lite-single.js` and `.wasm` are renamed locally to
  `engine/stockfish-nnue.js` and `.wasm` without content changes.
  - Release: https://github.com/nmrugg/stockfish.js/releases/tag/v18.0.0
  - Source/build instructions: https://github.com/nmrugg/stockfish.js/tree/v18.0.0
- **Alternative:** Stockfish.js 19.0.0 Lite single-threaded NNUE, copyright 2026 Chess.com, LLC.
  Official files `engine/stockfish-19-lite-single.js` and `.wasm`, unchanged.
  - Release: https://github.com/nmrugg/stockfish.js/releases/tag/v19.0.0
  - Source/build instructions: https://github.com/nmrugg/stockfish.js/tree/v19.0.0
- **NNUE networks:** Stockfish team and contributors; 18 lite by Linmiao Xu (linrock),
  19 lite by sscg13. See https://tests.stockfishchess.org/nns
- **License:** GPLv3, included in [LICENSE](LICENSE).
  https://github.com/nmrugg/stockfish.js/blob/v19.0.0/Copying.txt
- **Upstream:** Stockfish by T. Romstad, M. Costalba, J. Kiiski, G. Linscott and contributors:
  https://github.com/official-stockfish/Stockfish
- File checksums, exact asset links, and engine choices: [engine/README.md](engine/README.md)
  and [engine/checksums.json](engine/checksums.json).

## Opening book
- **File:** `data/book.json` (bundled offline; updated only with extension releases)
- **Source:** `lichess-org/chess-openings`
- **License:** CC0 (public domain) — https://github.com/lichess-org/chess-openings

## Chess logic library
- **File:** `lib/chess.js`
- **Author:** Jeff Hlywa — **License:** BSD 2-Clause
- **Upstream version:** chess.js **1.0.0**, `dist/esm/chess.js` from the official npm package.
- **Original distribution:** https://registry.npmjs.org/chess.js/-/chess.js-1.0.0.tgz
- **Readable source:** https://github.com/jhlywa/chess.js/blob/v1.0.0/src/chess.ts
- **Release/build instructions:** https://github.com/jhlywa/chess.js/tree/v1.0.0
- **Verification:** The initial bundled file matches the official 1.0.0 distribution
  after normalizing line endings; the current file differs only by the local changes below.
- **Local maintenance:** Replace every PGN comment brace and remove a no-op newline
  masking helper while preserving regular-expression separators. Add Chess960 castling: X-FEN and
  Shredder-FEN castling rights, castles written as the king taking its own rook, and rook-aware
  castling-right updates. The original license notice is retained.

## Adapted move classifier
- **File:** `analysis.js` (move classification, including attacker/defender and
  sacrifice logic; locally adapted evaluation handling and classification rules).
- **Project:** Brilliant-Chess by **Delo** (`wdeloo`).
- **Copyright:** Copyright (c) 2025 Delo <https://github.com/wdeloo>
- **License:** MIT. The complete copyright and permission notice is included in
  [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and shipped with the extension.
- **Source:** https://github.com/wdeloo/Brilliant-Chess
- **License reference:** https://github.com/wdeloo/Brilliant-Chess/blob/56e8c48696d3df874f4f1e0f26cb47bedff3231c/LICENSE
- This reference identifies the verified license text; it does not claim that the
  original adaptation was made from that exact upstream commit.

## Numeric move grades and reference SVGs
- **Author:** T-Julsgaard, project maintainer.
- **Files:** `icons/brilliant.svg`, `icons/great.svg`, `icons/book.svg`,
  `icons/best.svg`, `icons/excellent.svg`, `icons/good.svg`, `icons/inaccuracy.svg`,
  `icons/mistake.svg`, `icons/miss.svg`, and `icons/blunder.svg`.
- **Source:** maintainer-created badge artwork. The maintainer confirmed authorship
  on 2026-09-30; this records that declaration, not independent verification of
  every creation input.
- **Current design:** move grades display numbers in coloured circles, rendered
  per move by `move-grades.js`. Book moves use a book symbol without a numeric score.
  The SVG files above are reference snapshots of this design, checked against the
  shared renderer by `tests/move-grades.test.mjs`; they are not loaded by the review UI.
- **License:** GNU GPL v3.0, under the project's [LICENSE](LICENSE).

## Transparent move labels
- **Files:** `icons/labels/*.png` and `lib/category-label.js`.
- **Source:** project-created typography using the bundled Space Grotesk font
  listed below. All ten categories use the same renderer; renamed categories
  generate transparent PNGs locally with the same lettering and category colours.
- **Reproduction:** `node scripts/generate-category-labels.mjs` rebuilds the PNGs
  at three times their display resolution using local Chrome and bundled fonts.
- **License:** artwork and renderer follow the project's [GNU GPL v3.0 license](LICENSE).
  The font retains its SIL Open Font License in `fonts/spacegrotesk-OFL.txt`.

## App logo / icon
- **Files:** `icons/icon16.png`, `icons/icon48.png`, `icons/icon128.png`, `icons/icon.png`
- Project logo composition incorporating Colin M.L. Burnett's ("Cburnett") white
  knight design. Copyright in the underlying knight remains with its author.
- **Underlying artwork / licensing reference:** "Chess nlt45.svg" by Colin M.L.
  Burnett: https://commons.wikimedia.org/wiki/File:Chess_nlt45.svg
- **Selected license for the logo adaptation:** **CC BY-SA 3.0 Unported** —
  https://creativecommons.org/licenses/by-sa/3.0/
- **Changes:** the knight is incorporated into the project icon composition and
  distributed as raster PNGs at the sizes above. The logo adaptation is available
  under the same CC BY-SA 3.0 license. No endorsement by the original artist is implied.
- The Commons artwork offers multiple licenses; this records the CC BY-SA basis
  separately from the GPLv2+ licensing of the bundled board-piece set.
- **Creation record:** on 2026-09-30 the maintainer recalled using AI with the
  Cburnett piece to create the logo. This records that recollection; the exact AI
  tool, prompt, and original input file have not been established. AI processing
  does not remove the underlying artist's attribution or share-alike conditions.
- The stated Cburnett basis has a documented adaptation licence. Original creation
  files can be retained if recovered; this is not an independent verification of
  those inputs.

## Original project sounds, backgrounds, and coach artwork
- **Author:** T-Julsgaard, project maintainer.
- **Source:** original project work. Authorship was confirmed by the maintainer on
  2026-09-30; this entry records that declaration, not an independent forensic
  verification of the original creation files.
- **License:** GNU GPL v3.0, under the project's [LICENSE](LICENSE).
- **Files:**
- `sounds/fx/chess_sound_01.wav` through `sounds/fx/chess_sound_09.wav`.
- `backgrounds/bg-slate.webp`.
- Animated coach artwork and rigs in `data/coaches-anim/rigs/*.html` and `*.js`.

These original assets are separate from the four Lichess move / board MP3 recordings
listed above. Retain original recordings/design files as supporting provenance.
## Fonts

The website review buttons also use the bundled, unmodified Inter font. It is
loaded locally from the extension.

The extension bundles unmodified fonts from the Google Fonts repository under
the SIL Open Font License 1.1. They permit use and redistribution, including
commercial use. Fonts load locally; selecting one sends no network request.
Each font's copyright notice and full license accompany it in `fonts/`:

- [Inter](https://github.com/google/fonts/tree/main/ofl/inter) — `fonts/inter-OFL.txt`
- [Manrope](https://github.com/google/fonts/tree/main/ofl/manrope) — `fonts/manrope-OFL.txt`
- [Sora](https://github.com/google/fonts/tree/main/ofl/sora) — `fonts/sora-OFL.txt`
- [Space Grotesk](https://github.com/google/fonts/tree/main/ofl/spacegrotesk) — `fonts/spacegrotesk-OFL.txt`
- [Rajdhani](https://github.com/google/fonts/tree/main/ofl/rajdhani) — `fonts/rajdhani-OFL.txt`
- [Space Mono](https://github.com/google/fonts/tree/main/ofl/spacemono) — `fonts/spacemono-OFL.txt`
- [Lato](https://github.com/google/fonts/tree/main/ofl/lato) — `fonts/lato-OFL.txt`
- [Nunito](https://github.com/google/fonts/tree/main/ofl/nunito) — `fonts/nunito-OFL.txt`
- [Quicksand](https://github.com/google/fonts/tree/main/ofl/quicksand) — `fonts/quicksand-OFL.txt`
- [Oswald](https://github.com/google/fonts/tree/main/ofl/oswald) — `fonts/oswald-OFL.txt`
- [Barlow Condensed](https://github.com/google/fonts/tree/main/ofl/barlowcondensed) — `fonts/barlowcondensed-OFL.txt`
- [Fira Sans](https://github.com/google/fonts/tree/main/ofl/firasans) — `fonts/firasans-OFL.txt`
- [Fira Mono](https://github.com/google/fonts/tree/main/ofl/firamono) — `fonts/firamono-OFL.txt`
- [Lora](https://github.com/google/fonts/tree/main/ofl/lora) — `fonts/lora-OFL.txt`
- [Bitter](https://github.com/google/fonts/tree/main/ofl/bitter) — `fonts/bitter-OFL.txt`
- [Cabin](https://github.com/google/fonts/tree/main/ofl/cabin) — `fonts/cabin-OFL.txt`

The question-mark body in `lib/category-badges.js` is an adapted vector outline
from the bundled Inter Bold font. It is scaled for the round category badges and
paired with the badge family's shared dot. Its font source and license are listed
above; no font loading is needed to display these SVG symbols.

The Simple and Detailed thumbs-up variants in `lib/category-badges.js` are original SVG artwork
created for this project.

The Rounded, Upright, Slanted and Slab checkmate hash badges in `lib/mate-mark.js`
are original SVG artwork created for this project and distributed under GPL-3.0.

The ten Emblems symbols in `lib/category-badges.js` (comet, bolt, crown, laurel,
leaf, reference book, wave, drop, bypass and fractured shield) are original SVG
artwork created for this project and distributed under GPL-3.0.

The ten Tokens symbols in `lib/category-badges.js` (flame, key, summit, medal,
anchor, scroll, offset, steps, hourglass and fallen king) are original SVG artwork
created for this project and distributed under GPL-3.0.


## Research CI Python runtime

The development-only Python executable in 	ools/research-python/ is CPython
3.12.14, redistributed under the included [Python license](tools/research-python/LICENSE.txt).
It retains the signed executable identity from Codex primary runtime 26.1007.11041
recorded in the research evidence. The matching libraries are acquired from a
SHA-256-pinned [Python Build Standalone release](https://github.com/astral-sh/python-build-standalone/releases/tag/20260825).
See the [runtime provenance and setup](tools/research-python/README.md).
