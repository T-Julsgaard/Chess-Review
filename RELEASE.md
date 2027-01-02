# Release 0.7.1

Packaged builds now try the exact game ID for a finished Chess.com live game
before searching archives. The preview and full review can share the download.
The request omits credentials and the referrer. The extension checks completion,
game identity and legal moves before use. Browser permissions are unchanged.

**Distribution risk** — The website route /callback/live/game/{id} is undocumented.
[Chess.com’s extension rules](https://support.chess.com/en/articles/9650547-what-is-the-pubapi-and-how-do-i-use-it)
prohibit this access. Obtain an exception before publication and update the hosted
privacy policy and store disclosures to reflect the new request.

## Changes in 0.7.0

Engine explanations now follow the moves you explore in a variation. Hover
over a suggested move to preview it, or use Show threat to see the reply.
The original game and its accuracy stay unchanged.

Explanations fit within two lines, distinguish a sustained lead from a brief
evaluation swing, and better identify pins, mating defenses and draws.
This update keeps existing permissions and preferences.

## Changes in 0.6.5

The first install opens the review workspace and guides the player through
finding a game. Updates skip the tour. Recent Chess.com games can use both
players' public archives for the accuracy preview. If a review still cannot
find the game, the button explains how to retry or import a PGN.
The browser packages keep the existing permissions and exclude the local
experimental lookup.

## Changes in 0.6.4

Chess Review now checks both players' public archives sooner when a recently
finished Chess.com game is missing. A manual review can also look up the exact
game in a public archive by time control. If the game is still unavailable,
the review button explains when to retry or how to use a PGN.

Library and Playstyle can include recently reviewed games while the player's
archive catches up. This update keeps the existing permissions and settings.

## Changes in 0.6.3

0.6.3 includes localized extension names and short descriptions for all 16
interface languages in the Chrome, Edge and Firefox packages. English remains
the default. The language selector, saved preferences and permissions are unchanged.
See [Interface languages](docs/TRANSLATIONS.md) for the locale mapping.

## Changes in 0.6.2

0.6.2 adds Brilliant moves to the Library Sort menu and lets players share
brilliant moves as images. It also includes a Microsoft Edge Add-ons package.
The extension permissions, content-script sites and settings migrations are
unchanged from 0.6.1.

## Changes in 0.6.1

0.6.1 follows 0.6.0 and adds no new one-time settings step. Users updating from
0.6.0 keep all their settings, and its host permissions and content-script sites
are unchanged, so the browsers update it silently.

Updating users see no dialog on opening. The intro tour is for new installations
only. The background page saves
`introTour:newInstall` when the browser reports an install, and the tour, including
an Engine explanations card still waiting from a 0.6.0 tour, needs that marker. A
missed install event fails closed (no tour). The translations card appears only
when someone picks a language other than English from the flag beside Settings,
once per language.

## Earlier one-time steps

0.6.0 followed 0.5.1 (released November 9, 2026) and added no one-time settings
step either. The 0.5.0 step below keeps
0.5.0 as its minimum version and marker, so it still runs once for anyone updating
from 0.4.0 or older, or from an early 0.5.0 build. It returns every tab style in
**Settings → Visual → Tabs** to its default once (Evaluation, Engine, Accuracy
overview, Accuracy move quality, Move list and the Flat v2 Evaluation bar), using
the `tabStylesResetFor050` marker in `release-settings.js`. Nothing else changes:
panel placements, layout mode, the board, badges, sounds, engine settings and all
stored data are kept. A setup whose designs then differ from its preset (such as
Old) keeps its arrangement and is labelled Custom. The one exception to "nothing
else changes": a layout that is still exactly the untouched 0.4.0 Modern
arrangement gets the new Modern eval bar position, so it keeps matching Modern
and its responsive fit. Edited layouts are never touched. This check does not depend
on the tab-reset marker, so a 0.5.0 build that already reset the tab styles still
gets it once. Keep the 0.5.0 minimum version
and marker fixed: the step runs once, including for users who skip 0.5.0, and later
tab choices are never reset again. Users still on 0.3.0 or older receive the 0.4.0
reset and this step in a single write. The developer note keeps its once-only
markers and does not reappear. Retired choices also migrate on startup (the Flat
evaluation bar becomes Flat v2, and Move bars/Minimal Evaluation designs become
Default).

## The 0.4.0 settings migration

0.4.0 introduced the Modern interface, 50,000 puzzles and opening lessons.
Modern is the saved default for new installations and upgrades from 0.3.0 or older,
with the complete preset panel arrangement/designs and two engine panel lines.
Users can customise the interface afterward; later openings and updates retain
those choices.

The migration uses `settingsResetFor040`, independently of the older
`settingsResetFor030` marker. Keep the 0.4.0 minimum version and its marker fixed
in future releases: users who skip 0.4.0 migrate on their next update, while users
who have already migrated never reset again. New installations save the same
Modern defaults and completion marker.

Only settings and layout are replaced. Sound on/off, master and per-event volume,
sound selections, move animation on/off/speed and learning transition preferences
are preserved. Usernames, player history, saved games, favourites, stored analyses,
game caches, pending review jobs and any learning progress remain untouched.
Stored analyses can still be recalculated when incompatible with the default
engine or scoring settings, without removing the saved games.

Review startup waits for the migration under the same browser lock as the update
handler, before reading preferences or displaying the workspace. A missed or
failed update is retried at startup. Preferences and completion are written
together so a late update event cannot erase subsequent customisations.

The independent developer note (now the intro tour) appears once, and since 0.6.1
only for new installations. Updates open nothing. A blank workspace starts with
the username search and game selection. With a game open, the tour demonstrates
Engine explanations, points out Close game, then opens Learn and Playstyle.
The first two steps follow the search and game selection automatically. Next
advances the remaining steps and returns to Review after Playstyle. Settings
resets do not repeat the tour.

## Uninstall page

`background.js` sets a Tally form as the page a browser opens after removal. The form
asks one question and needs no sign-in; Tally also records visit statistics. Installed copies
keep this address until they update, so keep the form published. Update the hosted
privacy policy and store privacy forms to match PRIVACY.md in the same release.

## Packages and verification

The extension targets desktop browsers. Keep `browser_specific_settings.gecko_android`
out of the manifest: that key opts the Firefox listing into Android availability.
When updating an existing AMO listing, also check **Manage Status & Versions →
Compatibility** and remove any Android compatibility override on the currently
listed version. A local manifest change does not edit an already published listing.

Run `npm ci`, `npm test`, `npm run verify:engines`, and `npm run build`.
Each build creates a new `web-ext-artifacts/release-0.7.1-<unique>/` directory.
It preserves `chess-review-0.7.1-chrome.zip`, `chess-review-0.7.1-edge.zip`,
`chess-review-0.7.1-firefox.zip` and `chess-review-0.7.1-source.zip` alongside
staged copies. Existing packages are never overwritten.
`release-record.json` records SHA-256 checksums, source-file
hashes, the Git HEAD and working-tree status, Node version, and build time.
`web-ext-artifacts/latest-release.json` points to the newest completed record;
older records remain in their original directories. `release-sizes.json` is also
stored in each release directory.

The source snapshot contains the extension's readable code, assets, manifests,
dependency lockfile, tests, build scripts, repository guides and current calibration
fitting/evidence/reproduction files. It excludes Git history and local
dependencies. Engine upstream source/build references remain in engine/README.md;
the snapshot does not itself contain the upstream engines' complete build sources.
Only Cburnett and Merida pieces enter the browser/source ZIPs. Include
`content-button.css` in the source and browser packages, as enforced by the
build allowlist. Current asset credits are in ATTRIBUTIONS.md.
Build from a stable working tree. A dirty build is explicitly recorded and must
not be described as identical to its HEAD commit. Preserve the submitted source
snapshot and checksums with the actual store-upload record; do not invent tags
or reconstruct older releases from today's source.

The source snapshot retains the complete readable puzzle JSON. Browser packages
replace it with a small index and JSON parts below 4 MiB, generated locally by
`scripts/package-puzzles.mjs`. The index retains the library metadata; puzzle IDs,
order, positions, solutions and ratings are unchanged. Each package record includes
the source dataset hash and hashes of every generated part. This allows the actual
Firefox ZIP to pass the validator's 5 MiB per-file parsing limit without excluding
the puzzle library from validation.

For Microsoft Edge Add-ons, upload **`chess-review-0.7.1-edge.zip`** in
[Partner Center](https://learn.microsoft.com/en-us/microsoft-edge/extensions/publish/publish-extension).
Edge and Chrome share the staged Chromium directory and identical ZIP contents.
The build checks both ZIP hashes before recording the release.
Use [the translated descriptions](marketing/EDGE_DESCRIPTIONS.md) and
[the extension logo](icons/icon.png) for the separate store listing fields.

Run `node scripts/button-preview-browser.mjs --packaged` after building to test
the Chrome and Firefox button previews with the staged files. Add
`--archive-only` to check the direct preview, click, cache reuse and archive fallback in Chrome alone.

Run `node scripts/browser-smoke.mjs --review-only edge` for Edge alone or
`node scripts/browser-smoke.mjs --review-only chrome firefox edge` for all three.
With no browser names the script tests Chrome and Firefox. It checks real engine
startup and completed reviews in headless browsers. Override the Windows install
paths with EDGE_PATH, CHROME_PATH and FIREFOX_PATH where needed. It uses isolated
profiles and test-only extension copies with a loopback reporting endpoint; the
store ZIPs are never modified. It checks a fresh default-18 review and migration
from the old full-19 preference to Lite. Results are saved in
`browser-smoke-results.json` in the latest release directory.
It also simulates the one-time 0.4.0 migration against real browser storage, checks
that games/favorites/analyses survive, renders the default preferences, and
reopens a review after customization to check that the migration does not repeat.
It also checks Modern and the once-only intro tour for a fresh installation, and
that a simulated upgrade shows no tour.
Run `node scripts/learning-browser.mjs --announcement` for note geometry/dismissal.
The default audit (also available as `--puzzle-ui`) checks the current puzzle UI.
The dedicated `--openings` and `--statistics` modes check those learning flows.
The older combined learning audit was removed because it assumed retired tab
ordering, an empty statistics view and a fixed board top edge.

Run `npm run test:layout` for native Chrome window fitting, square-board and
overflow checks, 320/390-pixel responsive viewports, custom layout reload/reset,
the expanded popup, legacy preference migration, and concurrent library writes.
Screenshots and a JSON measurement report are saved in a `layout-<unique>/`
directory alongside the audited package record. The browser smoke script also
checks nine responsive fallback sizes in both browsers and reloads completed
reviews with both engines.

Validate the actual Firefox ZIP with:

```sh
npx web-ext lint --source-dir=web-ext-artifacts/release-0.7.1-<unique>/chess-review-0.7.1-firefox.zip
```

Chrome and Edge use an MV3 module service worker. Firefox uses an MV3 module event page.
Each store package includes only the appropriate background declaration. The
development manifest includes both for direct loading across browsers.

Before updating an existing listing, confirm 0.7.1 is greater than the latest
uploaded version in that store dashboard. Keep the Firefox extension ID from
`manifest.json`. Chrome and Edge use the `offscreen` permission for the local
engine preview. See Reviewer notes for the permission justification.
Keeping the existing extension identity preserves installed
users' storage across updates. This repository does not authenticate to or publish
to any store during build. Check that current screenshots match the two engine
choices, and use PRIVACY.md as the basis for the hosted privacy-policy URL.
[marketing/STORE_LISTING.md](marketing/STORE_LISTING.md) contains prepared
listing copy. It has not been submitted to either store. Update the
published description and privacy declarations together;
do not retain the unsupported numerical-agreement claims.

## Distribution review

Exact offline reproduction of the current numerical calibration is documented in
tools/calibration/PUBLIC_METHOD.md. This establishes reproducibility from bundled
evidence, not platform permission, independently validated move labels or rights
to third-party assets. ATTRIBUTIONS.md records current asset provenance and limitations. Platform integration and applicable terms still need review;
a generated ZIP is not legal clearance. Version 0.7.1 is a local release candidate.

## Reviewer notes

Chess Review analyzes finished games locally. For post-game previews and reviews,
the browser may send the game ID directly to www.chess.com without cookies.
Public API requests send player names or game IDs to api.chess.com or lichess.org.
There is no developer backend, telemetry, remote executable code,
or account/login service. Firefox's browsingActivity and websiteContent declarations
cover those requests; desktop minimum 140 and Android minimum 142 support the
built-in data consent. Android compatibility still needs device testing before
claiming Android support in the listing.

Permissions: storage and unlimitedStorage hold settings and game/analysis caches;
activeTab reads the selected game URL; host permissions add the review controls
and fetch public games. offscreen (Chrome and Edge) opens a hidden extension page,
preview.html, with the WORKERS reason to run the bundled engine for the accuracy
preview on the review button of a finished game. A Chrome service worker cannot
start that WebAssembly worker itself. The page shows nothing, sends nothing, and
closes when no preview is queued. The host and content-script sites are the same
as in 0.5.1 (Chess.com and Lichess only). A new site would count as a new permission,
and Chrome disables an updated extension until each user approves it, so the shared
profile page on GitHub Pages runs no content script. Update the Chrome privacy form to match PRIVACY.md; do not
claim that no lookup identifiers ever leave the device.

### Bundled libraries

Both engine pairs are original release assets from Nathan Rugg's Stockfish.js:

- 18 release: https://github.com/nmrugg/stockfish.js/releases/tag/v18.0.0
- 18 readable source/build instructions: https://github.com/nmrugg/stockfish.js/tree/v18.0.0
- 19 release: https://github.com/nmrugg/stockfish.js/releases/tag/v19.0.0
- 19 readable source/build instructions: https://github.com/nmrugg/stockfish.js/tree/v19.0.0

Exact original asset URLs and SHA-256 values are in engine/checksums.json. The 18
pair is renamed to stockfish-nnue locally; file contents are unchanged. Networks
are embedded in WASM. No engine compilation or minification is performed here.
Stockfish 19 Lite is the default. Stockfish 18 NNUE remains selectable.
On the first install or upgrade at 0.7.1 or later, `stockfish19LinesV1` selects
Stockfish 19 Lite and raises one line to two. Keep three-line selections.
Confirm that choosing 18 NNUE or one line afterward survives startup and future
updates. Confirm that the first completed review contains Great move evidence
and that reopening it reuses the saved lines.
Check a fresh installation, both engine
switches, saved games, and an upgrade from the old Strength selection.
Verify that Estimated rating shows Performance and that opening Strength
in Advanced leaves the overview unchanged. Check the engine named in the
rating details when a worker falls back.

lib/chess.js is derived from `dist/esm/chess.js` in Jeff Hlywa's chess.js **1.0.0**
official npm package:

- Original distribution: https://registry.npmjs.org/chess.js/-/chess.js-1.0.0.tgz
- Readable upstream source: https://github.com/jhlywa/chess.js/blob/v1.0.0/src/chess.ts
- Release/build instructions: https://github.com/jhlywa/chess.js/tree/v1.0.0

The initial bundled file matches that distribution after normalizing line endings.
Local changes replace every PGN comment brace and remove a no-op newline masking
helper while preserving regular-expression separators, and add Chess960 castling
(X-FEN and Shredder-FEN rights, castles written king-to-rook). The modified readable
JavaScript is included in the submitted source and copied without compilation or
minification during the extension build. Its BSD 2-Clause license notice is retained.
All other asset credits are in ATTRIBUTIONS.md.

### Functional checks

No test account is needed. Open the popup away from a chess site and:

1. Paste `1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 *` into Manual setup and review it.
2. Verify 18 NNUE is selected by default; switch to 19 Lite and re-analyze.
3. Choose Open Chess Review without a game: verify the welcome screen, learning
   and saved-game library work without starting an analysis. Open a saved game,
   reload the tab, then verify an independent blank tab still starts empty.
   A position-only PGN remains rejected. Review a game and verify alternative
   moves, engine output, and navigation.
4. On a finished public Chess.com/Lichess game, launch through the popup, keyboard
   shortcut, and in-page review button. A missing content script should produce
   a username prompt or use the saved username, never a TypeError.
5. Switch tabs during a retry: the review must remain attached to the original game.

Automated tests cover the API failures, retry tab identity, preference migration,
cache invalidation, and fallback in both directions. Run browser smoke checks
against the staged store packages, including real WASM startup and a completed review.

### Validator warnings

The combined development manifest deliberately contains both background types;
Firefox reports the ignored service_worker field. The Firefox ZIP omits it.
HTML/SVG assignments in analysis.js are limited to bundled icon/handle markup and
locally generated evaluation graph markup. Player names and PGNs use text nodes.
The remaining UNSAFE_VAR_ASSIGNMENT warning points to the shared `el()` helper's
`html` attribute. Its callers only pass the bundled icons/handles/brand and numeric,
locally generated graph markup. Arrows and injected review buttons now use DOM
nodes and attributes instead. The warning is documented, not globally suppressed.

Store references:
- https://developer.chrome.com/docs/webstore/update
- https://extensionworkshop.com/documentation/publish/third-party-library-usage/
- https://extensionworkshop.com/documentation/develop/firefox-builtin-data-consent/
