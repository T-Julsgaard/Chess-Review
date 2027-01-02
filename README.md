# Chess Review

Free, open-source game review for your online chess games, powered by Stockfish NNUE running
locally in your browser. One click turns any **Chess.com** or **Lichess** game into a full
review — accuracy scores, move-by-move classifications, an evaluation graph, and an estimated
rating. No account or developer server required.

**Source:** https://github.com/T-Julsgaard/Chess-Review

**Chrome webshop**: https://chromewebstore.google.com/detail/chess-review/pdbffcjdmcadihmnmenkadndbdbigfam

**Firefox Add-ons**: https://addons.mozilla.org/en-US/firefox/addon/chess-review/

## Watch the introduction

Click the image below to watch the introduction video.

[![Watch the 69-second Chess Review introduction](marketing/video/media/chess-review-thumbnail.png)](https://t-julsgaard.github.io/Chess-Review/marketing/video/media/chess-review-intro.mp4)

## Features

- **One-click review** of any Chess.com or Lichess game — or paste a game URL / raw PGN.
- **Post-game insights** highlight one moment in a single sentence. The local preview checks both sides and favors specific missed tactics over general mistakes. It personalizes the insight when it knows your account and keeps accuracy on hover. A saved review can also highlight a Brilliant move.
- **Accuracy estimates** for both players, calculated from local Stockfish analysis using the extension's scoring rules. Scores can differ from other review tools.
- **Move classifications** from Brilliant to Blunder, with an evaluation graph and best-move arrows. By default, Stockfish 19 Lite shows accuracy and rating as soon as scoring finishes. It checks possible Great moves and [Brilliant](tools/calibration/BRILLIANT_MOVES.md) sacrifices in the background. An ellipsis in Quality means that player still has moves under review. The second line loads as you explore each position. Choose one line to skip Great labels, or three to prepare all variations before the review opens. The same rules apply at every rating.
- **Estimated rating** — compare this game with peers or estimate a Lichess blitz rating from the moves.
- **Opening detection** from an offline book, named even for PGNs without headers.
- **Rated alternatives** while reviewing a game, using the same classification rules
  as the played moves. Exploring does not change the original game or its accuracy.
- **Stockfish 19 Lite is the default**, with **Stockfish 18 NNUE** as an
  alternative. Both are bundled locally and available in Settings.
- **Recoverable analysis errors** with a Retry button; unfinished reviews are not
  saved as completed games.
- **Analysis runs on your machine** — game lookup requests go directly to the chess platforms; no developer backend or analytics.
- **Engine explanations** — see why a move works or falls short in the recorded game and in variations you explore, using the same local analysis.
- **Playstyle** — a shareable recap of your games: openings, rating journey, rivals,
  streaks, habits and more. Share it as a link or a card.
- **Learn** — 50,000 offline puzzles with Time attack and Knockout modes, an
  analysis board, 23 concept lessons and 36 opening courses.
- **16 languages**, picked from the flag beside Settings.

## Usage

1. Open a finished game on **Chess.com** or **Lichess**.
2. Click the extension icon → **Analyze this game**, or press `Ctrl+Shift+Y`.
3. Stockfish reviews the game in an analysis tab.

For position study, open **Learn → Analysis**. Drag pieces from the palette,
hold down the eraser to clear squares, paste a FEN, use the current review
position or load a flat board diagram from a PNG, JPEG or WebP file. Image
recognition runs offline. Check the pieces, turn and castling rights before
choosing **Start analysis**.
Play moves for both sides and use the arrow keys to revisit positions. Trying a
different move keeps the original continuation under **Other lines** at the fork.
Copy the current FEN or the active line as PGN before leaving Learn.

Open **Learn → Play** to choose one of ten coaches, rated from 2700 to 300.
Switch directly from **Analysis** to **Play** to use the position on the board
for a new game. **Start position** restores the standard starting position.
You can leave a game and return to it during the same Learn session. Choose
**Analyse game** to explore a copy of the moves without changing the game.
Stockfish limits its own strength for ratings of 1320 and up. The weaker coaches
pick from a shallow search and slip more often. Ratings are approximate.

For **Chess.com bot and Coach games**, open the finished game with its move list and result
visible and choose **Analyze with Chess Review**. The extension replays the moves
locally from the standard starting position. A pasted game URL alone cannot supply
the moves. For custom starting positions, paste the exported PGN instead.

Opening Chess Review without a game lets you search by Chess.com or Lichess username in the Insights panel.
The Moves panel shows the player's games for the current UTC month, newest first.
Use the arrows to browse other months, then select a game to start its review.

You can also paste a game URL or PGN into the popup. For finished live games on Chess.com,
the post-game button and full review try the exact game ID first, then the public
archives if needed. Pasted URLs still use public archives and cached games.

If a game is still missing, copy its PGN from **Share** on Chess.com or the
Lichess export panel. Paste it in **Manual setup** in the Chess Review popup
and choose **Analyze pasted game**. Chess Review is intended for review after play.

The direct request uses an undocumented Chess.com website endpoint without cookies.
Chess.com’s [extension rules](https://support.chess.com/en/articles/9650547-what-is-the-pubapi-and-how-do-i-use-it)
prohibit this access. Obtain permission from Chess.com before distribution.

For developer diagnostics, `node scripts/build-local.mjs` creates a separate unpacked
Chrome directory. In an existing checkout, run `node scripts/build-local.mjs --enable-here`
and reload the extension. The popup shows the source, timing and outcome of the
last live review lookup. Remove `scratch/direct-review.txt` and reload to disable
diagnostics. These steps have no effect on game retrieval.

Settings let you choose an engine, board, pieces, sounds, coach and
category-badge appearance. The interface is in English by default and can be
switched to one of 15 other languages from the flag beside Settings; the choice covers
Settings, the toolbar popup, the review workspace, Learn, Playstyle and the
buttons on Chess.com and Lichess.
Badge numbers describe move categories; they are separate from position evaluation
and game accuracy.

**Accuracy → Estimated rating** shows each player's performance. In the
tabbed layouts, open **Advanced → Decision quality → Strength** for the
independent estimate. Click either number for details.

- **Performance** compares this game with games by similarly rated players.
  When the recorded rating is missing or there are too few peers, the review
  shows Strength for that player if possible.
  In Stockfish 19 Lite, an asterisk marks a lower-confidence comparison
  after a decisive mistake. Click the estimate to see how many decisions
  counted. If fewer than ten counted in such a game, the review shows
  **Limited** for that player.
- **Strength** estimates a Lichess blitz rating without using either account
  rating. One game can give a misleading estimate, especially for beginners,
  unusually strong play, bots and other time controls.

Estimates require ten nonforced decisions and are rounded to the nearest 50.
Changing the engine under **Settings → Engine** reanalyzes the open game and
uses the corresponding rating models. Existing engine choices are retained.
Stockfish 19 Lite reuses its analysis for both estimates. Stockfish 18 NNUE
may need extra searches the first time you open Advanced. See
[how the engine, scoring models and display interact](tools/calibration/PUBLIC_METHOD.md#following-a-rating-through-the-extension).

## Scoring and reproducibility

Chess Review is open source and uses local Stockfish analysis with documented
scoring models. The repository includes the fitting tools, public-data evidence
and reference results needed to inspect and reproduce the bundled numerical
models.

With Node.js 24 or later, reproduce the bundled coefficients and reference scores
offline:

```sh
node tools/calibration/reproduce-public.mjs
```

This check replays the included evidence without rerunning engine searches. The
[methodology](tools/calibration/PUBLIC_METHOD.md) documents the inputs,
calculations and limitations. Estimated ratings are approximate.

Move categories follow documented classification rules. See the
[special annotations guide](tools/calibration/BRILLIANT_MOVES.md) for their
definitions and sources, and the [repository guide](docs/REPOSITORY.md) for the
supporting files.

## Research and future methods

The separate [research workspace](research/README.md) investigates improvements
to accuracy, estimated ratings and move categories against our own documented
baseline. It records reproducible experiments, successful and unsuccessful
findings, evidence limits and implementation decisions. Research candidates
become part of the extension only through a documented promotion. See the
[research index](research/INDEX.md) for current state and next questions.
The [rating research overview](research/README.md#rating-research) separates
recorded-rating prediction from recognizing exceptional play in one game.

## Install

Install from the Chrome Web Store or Firefox Add-ons using the links above.
For a local Chrome installation:

1. Download or clone this repository.
2. Open `chrome://extensions` and enable **Developer mode** (top-right).
3. Click **Load unpacked** and select the project folder.


## Privacy

Games are fetched from the Chess.com website or the platforms' public APIs and analyzed locally
with bundled WebAssembly builds of Stockfish. Lookup requests include public player
usernames or game IDs. No games or analysis are sent to the developer or analytics services.
Firefox discloses the browsing activity and website content used for these requests.
Sharing a game copies an encoded, unencrypted PGN/metadata link to your clipboard;
anyone you send it to can read that information. See [PRIVACY.md](PRIVACY.md).

## Release packages

Run `npm ci`, `npm test`, `npm run verify:engines`, and `npm run build`.
The build creates separate Chrome and Firefox ZIPs under `web-ext-artifacts/`,
with browser-specific manifests and no development dependencies or tests. Each build
has its own release directory, source snapshot, and SHA-256 package checksums.
See [RELEASE.md](RELEASE.md) for store reviewer notes and validation commands.

## License & attributions

Chess Review's own code is licensed under the **GNU General Public License v3.0** (see
[`LICENSE`](LICENSE)), matching the bundled Stockfish engine. Bundled third-party assets (engine,
pieces, sounds, opening book, libraries) keep their own licenses — see
[`ATTRIBUTIONS.md`](ATTRIBUTIONS.md) and [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).
Some asset redistribution rights remain unresolved as documented in the attributions;
the project's GPL license does not grant rights to those assets.
Corresponding source for the GPL/AGPL components is available
from the upstream projects listed there.

> **Disclaimer:** Chess Review is an independent, unofficial tool. It is **not affiliated with,
> endorsed by, or sponsored by Chess.com or Lichess**. Those names are used only to describe the
> sites it reads games from (nominative reference); all trademarks belong to their respective owners.
