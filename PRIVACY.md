# Privacy Policy — Chess Review

_Last updated: 2026-12-29_

Chess Review is a browser extension that reviews the chess games you play on
**Chess.com** and **Lichess**. This policy explains exactly what the extension
does with data. **Analysis runs locally. Game lookup requests go directly to the
chess platforms. No data is sent to the developer or to an analytics or advertising
service by the extension.** Sharing a game and answering the question shown after
uninstalling are explicit user actions described below.

Chess.com and Lichess process information when the extension contacts their
services, as described below. Their own privacy notices explain that processing.

## What the extension does

- In **Learn → Analysis**, the extension processes a board image you
  select entirely in your browser. It does not upload or save the image. Your
  setup and analysis lines stay in memory while Learn is open. Copying a FEN
  or PGN writes that text to your clipboard.
- When you open the extension on a finished game, it reads the game (the moves /
  PGN) and analyzes it locally using a **Stockfish chess engine that is bundled
  inside the extension** and runs in your browser. It then shows accuracy scores,
  move classifications, an evaluation graph, and an estimated rating.
- When an extension review button appears on a completed Chess.com or Lichess
  game, it automatically looks up that game and estimates move counts, grades and
  accuracy locally. This does not require opening the extension. It uses one
  bundled engine worker with a bounded runtime, and does not analyse an ongoing
  game. A saved full review can supply its move counts, grades and accuracy.
  Chrome uses a hidden extension document (`offscreen` permission) to host the
  worker; Firefox uses its extension background page. No new visible tab opens.
- Game lookup for full reviews and automatic post-game previews calls the
  **public Chess.com and Lichess APIs** (for example to retrieve the PGN by its id, or the
  games of players detected on the page or in local game history). These requests go directly from your
  browser to those chess platforms — the same services you are already using.
  If a finished Chess.com game is missing from the monthly archives, a review you
  start can also check up to two public archives by time control and recheck the current
  month for up to two players. Archive matches require the exact game ID.
  Automatic previews skip these extra lookups.
- On finished Chess.com live-game pages, automatic previews and reviews
  can send the numeric game ID to www.chess.com to request the game directly
  before checking the public archives. This website endpoint is outside the public
  API. The request omits cookies and the referring page. A review can reuse the
  preview’s download. The extension validates the result and moves locally.
- An optional developer diagnostic in unpacked builds shows the last live review’s
  source, status and elapsed time for this browser session. It contains no game ID,
  moves or player names. Store packages leave this diagnostic off.
- On Chess.com and Lichess, the extension reads game identifiers, player information
  and board orientation from the page to detect games and display review controls.
  On Lichess it also reads the available replay PGN and moves as a fallback if the
  export fails. For finished Chess.com bot games, it reads the main moves and
  result from the page to build a PGN locally for reviews and button previews.
  This requires no game lookup request. It does not read the Chess.com Share dialog.
- Lookup requests disclose the requested username/game identifier to the relevant
  platform, which also receives normal network information such as your IP address.
- Searching by username from an empty review requests the selected month's public games
  from that platform.
- **Player profile** (opened with **Playstyle**) builds a recap of a player's
  games. It fetches that player's public game archive (Chess.com monthly archives, or the
  Lichess game export) directly from the platform, replays the games locally and keeps a
  compact per-game summary on your device. It reuses cached archives and can recheck
  a recently ended month while late games appear. It can also include games already
  retrieved on this device for that player through the public Chess.com API. The
  optional **engine check** analyses a sample of those games with the bundled Stockfish at
  depth 8, only when you start it, in the same hidden extension document (Chrome) or
  background page (Firefox) used for previews. You can build a profile for any public username;
  the request discloses that username to the platform exactly like a game lookup.

## What is stored, and where

The extension stores the following **locally on your device only**, using the
browser's `chrome.storage.local`:

- Your preferences (board/piece theme, chosen coach, engine settings).
- Learning progress: lesson/exercise results, opening study progress and bookmarks,
  puzzle results, unfinished activities, and timed-challenge history and personal bests.
  Learning content is bundled for offline use. Choosing a source puzzle link opens
  Lichess in a new tab; progress is not sent with that link.
- Player names and identifiers from the 50 most recent distinct games opened for
  analysis on each platform. Together with your saved game library (up to 300
  games), these support automatic player and board perspective detection.
  Chess.com and Lichess evidence are kept separate. Previously saved usernames
  may still be used as archive lookup candidates.
- The username you are signed in with on Chess.com or Lichess, read from those sites'
  pages while you browse them (up to 5 per platform, each kept for 90 days after it was
  last seen). It is used only to recognise your own games and is never sent anywhere.
  A saved review also keeps the account that was signed in when it was opened, for as long
  as that review stays in your library. Share links do not include it.
- A cache of public game/API responses, their source, PGNs, and computed analysis, so
  re-opening a game does not require re-downloading or re-analyzing it.
- Small summaries of accuracy, move counts and grade totals alongside completed saved reviews.
  Automatic estimates for the 50 most recently previewed finished games
  are also kept locally (game id, PGN, accuracy, move counts and grade totals for each side), so revisiting
  a game page does not rerun the preview engine. They are separate from
  full-review evidence and engine preferences.
- Chess.com monthly archive responses can contain other games and optional
  platform-provided accuracy fields. Those responses may be cached locally;
  displayed review scores are calculated by the extension, not read from those fields.

- Player profile data under `profile:v1:` keys: one summary row per game for each player you
  built a profile for (results, ratings, opponent name, opening, clocks, material swings,
  replay-derived habits, final position), engine-check estimates for up to 2,000 games, and the
  engine job status. **Delete profile data** in the gear menu of an open profile removes every
  one of these keys.

The cache, preferences, and computed analysis stay on your device. A public username
or game ID is sent to the relevant chess platform when needed for a game lookup,
as described above. You can clear local data by removing the extension or clearing
its storage in your browser.

## Sharing a game

Choosing **Share game** copies a link to your clipboard. Its URL fragment contains
the PGN and game metadata, including player information and your selected player
name/perspective. The payload is encoded, **not encrypted**. Anyone you give the
complete link to can decode it. Review the information before sharing private PGNs.

The extension does not upload that payload to a developer server. URL fragments
are normally not included in HTTP requests, but the complete link is visible to
its recipient and any messaging service you use to share it. Opening the link
visits the chess platform named in the URL.

## Sharing a player profile

Choosing **Share with a friend** on the last profile slide copies a link to
`https://t-julsgaard.github.io/Chess-Review/profile/`. Its URL fragment (after `#`) contains
the profile: the username, the numbers shown on the slides, and links to the games they
mention. A fragment is never sent to a server: the viewer page, served by GitHub Pages,
decodes it in the reader's browser. GitHub therefore sees the request for the page itself
(including the reader's IP address, under GitHub's own privacy terms) but not the profile.
Anyone you send the link to can read it. **Download card** saves a PNG on your device and sends nothing.

## After you uninstall

When you remove Chess Review, your browser opens a form hosted by Tally that asks why
you removed it. The form's address is the same for everyone and contains no information
about you, your games or your use of the extension. As with any page you visit, Tally
receives normal network information such as your IP address.

Tally counts visits to the form, even if you do not answer. It shows the developer
visit statistics: the visitor's country, city, device type, browser, operating system
and referring site, and how long visits last. The form page also saves a visitor
identifier and any unsent answer in your browser's storage for Tally's website.

Answering is optional and does not require an account. The form does not ask for your
name or email address. If you submit an answer, Tally stores it and the developer can
read it. Tally says it stores form data encrypted in Europe; see its
[GDPR page](https://tally.so/help/gdpr) and [privacy notice](https://tally.so/help/privacy-policy).

## What we do NOT do

- We do **not** collect, transmit, or store your data on any server operated by
  the developer. The extension has no backend. An answer you choose to send after
  uninstalling is stored by Tally, as described above.
- The extension does **not** use any analytics, telemetry, tracking, or advertising.
  The only visit statistics are those for the form described under "After you uninstall".
- We do **not** sell your data. Apart from the platform lookup requests above,
  the extension does not automatically send your games or analysis to third parties;
  you control whether to share a game link.
- We do **not** use your data to determine creditworthiness or for lending.
- We do **not** access any websites other than Chess.com and Lichess.

## Permissions

- **`storage` / `unlimitedStorage`** — to save your preferences and the local
  game cache described above.
- **`activeTab`** — only when you click the extension or press its shortcut, to
  read the current tab's URL and detect the Chess.com / Lichess game to review.
- **Host access to `chess.com` and `lichess.org`** — to add the review button to
  those game pages and to fetch games from Chess.com’s website and the platforms’ public APIs.
- **Firefox data permissions (`browsingActivity`, `websiteContent`)** — disclose
  the game identifiers and public player usernames used in those lookup requests.
  These permissions do not add tracking, telemetry, or a developer backend.

## Contact

Questions about this policy: [Thomas@Julsgaard.dev](mailto:Thomas@Julsgaard.dev)

Source code: <https://github.com/T-Julsgaard/Chess-Review>
