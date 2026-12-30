# Should we retire Stockfish 18?

2026-12-30 · [Plan](PLAN.md) · [Measurements](measurements.json) · [Engine guide](../../../engine/README.md)

**Keep 18 as the default and 19 Lite as the fast option for now.** Switching the default could materially reduce waiting time. Removing the 18 files gives no further speedup to a review already using 19. It saves installation space, but also removes a startup fallback and the engine used to tune practice opponents. Neither action fixes the underlying rating problem.

**Follow-up** — [larger paired results](../../../research/experiments/E310-engine-switch/RESULT.md)
and [release checks and responsibilities](MIGRATION.md).

## Waiting time on this PC

Unpacked extension in headless Chrome 159 on an i7-14700K, four active workers, cleared local storage, identical games and ratings. One observation per condition, from review navigation until both numerical results were available and main analysis had finished. The review can continue background work. This excludes fetching the game and does not time the first visible move.

| Game | Half-moves | Rating setting | 18 | 19 Lite |
|---|---:|---|---:|---:|
| Beginner | 88 | Use recorded rating | 17.86 s | 3.64 s |
| Intermediate | 81 | Use recorded rating | 14.82 s | 5.84 s |
| High | 82 | Use recorded rating | 18.92 s | 4.72 s |
| **Mean of the three games** | | **Use recorded rating** | **17.20 s** | **4.74 s** |
| Beginner rerun | 88 | Moves only | 12.92 s | 3.65 s |

Across the three paired reviews the wait fell by 72%. With four workers, all eight reviews agreed with their single-worker replays on every recommendation, first-pass label and rating method. Accuracy and rating differences from the corresponding replay were below 0.000001. Each build started successfully. No engine fallback occurred.

Treat these as examples on one desktop. The 18 rerun with additional searches finished faster than its first review. Browser warmup, caching outside extension storage, position costs and system load can mask small effects. There is no evidence that adding work speeds up the engine. [E300](../../../research/experiments/E300-browser-ratings/RESULT.md) timed different engine-generated games and cannot supply a paired speed ratio.

### Where the saving comes from

One worker in Node, timing cold best and played searches across the same 251 roots, excluding startup, UI and any final unplayed position. Hash is in MiB per worker.

| Search | Beginner | Intermediate | High | Total |
|---|---:|---:|---:|---:|
| 18 primary, depth 16, Hash 16 | 76.98 s | 60.35 s | 45.68 s | 183.02 s |
| 19 Lite primary, 20k nodes, Hash 32 | 9.26 s | 12.37 s | 10.79 s | 32.42 s |
| 18 separate rating scores, 20k nodes, Hash 32 | 6.21 s | 13.47 s | 6.88 s | 26.56 s |

The normal review selects **one** build. With supported peers, 18 needs only its primary pass. Moves only, unsupported ratings or a developer comparison can require additional fixed-node searches for eligible sides. The third row measured that work independently for both sides on every game, excluding hash changes. 19 reuses primary scores. At equal node budgets 18 was faster in aggregate here. The difference in search budgets explains much of the opportunity. The 18 fixed rating pass has no validation as a drop-in replacement for the depth-16 scoring protocol. At four workers the primary hash budget also rises from 64 to 128 MiB with 19. This is a configuration budget, not measured peak memory.

## What changed for a player?

This is the shipped scoring logic with the developer comparison off. Six sides from three previously exposed training games. Ratings below are rounded to the nearest 50, in White / Black order. The arrow shows **18 → 19 Lite** on identical play.

| Game | Accuracy, % | Use recorded rating | Moves only |
|---|---|---|---|
| Beginner | 47.51 / 57.13 → 46.72 / 55.40 | 100 / 450 → 850 / 1050 | 1150 / 1100 → 1150 / 1150 |
| Intermediate | 75.08 / 72.44 → 74.26 / 68.59 | 1700 / 1650 → 2200 / 2050 | 1750 / 1500 → 1750 / 1450 |
| High | 88.67 / 96.21 → 85.74 / 96.90 | 2250 / 2350 → 2950 / 3500 | 2250 / 2350 → 2050 / 2350 |

* Both builds apply the same SF18-derived public accuracy formula to their own best and played scores. The average absolute gap was 1.80 percentage points here. [E281](../../../research/experiments/E281-paired-accuracy/RESULT.md) found 2.64 points across 250 sides on the larger development panel.
* The first two games used the peer method on both builds. All four displayed estimates rose by 400–750 points. SF18 compares accuracy with its 200 reference sides. SF19 compares mean retained expected points from win/draw/loss (WDL) scores with a different pool of 1,498 sides. The model weights nearby ratings and transforms the percentile into a rating adjustment. Small accuracy differences can accompany large percentile differences. The counts describe each entire pool, before weighting.
* The third game also **changed methods**. SF18 lacked sufficient effective peers and fell back to Moves only for both sides. SF19 still had peer support. Treat the 1,150-point difference for Black as a method switch, not a pure engine effect. See [eligibility and scoring](../../../lib/calibrated-review.js) and [peer weights](../../../lib/public-scoring.js).
* With Moves only forced for both builds, the mean absolute difference was 47 points before rounding. That is agreement, not error. [E303](../../../research/experiments/E303-beginner-evidence/RESULT.md) measured the shipped models against recorded Lichess blitz ratings on 1,200 general games. Mean absolute error was 290.4 on 18 and 292.7 on 19. Below 800 it was 443.4 and 467.2 respectively. Those results concern predicting strength, not judging a specific performance. No independent human labels establish whose peer estimate was better here.
* [E309](../../../research/experiments/E309-depth-context/RESULT.md) found that on selected games with a long lost ending, adding the remaining turns raised the peer estimate by at least 100 in 183/183 qualifying SF19 cases versus 71/171 qualifying SF18 cases. The groups were selected separately. Zero WDL loss in a lost position can inflate SF19's average even while SF18's score curve still registers mistakes. This is a known risk, not an asserted explanation for all three games.

## Do the suggestions hold up?

The top move changed on **85/251** roots. The full builds themselves differed on 53. Three roots changed whether or for whom a mate was reported. The first-pass move label changed on 92 roots, including 17 that crossed into or out of mistake, miss or blunder. Totals alone (36 serious labels on 18, 35 on 19) hide that churn. The [classifier](../../../analysis.js) uses a different outcome curve on 19 for annotations even though displayed accuracy shares a formula. No brilliant verification requests arose here. This leaves sacrifices, only moves and final multi-line labels unvalidated.

Each full build reviewed the whole panel at 200,000 requested nodes per search. A distinct proposed or played move received its own restricted search at the same root. We measured nonnegative drops from the reference best with the same public curve for both. Regret is the drop for the engine recommendation. A missed large loss means the reference measured a drop of at least 0.20 on the human move and the bundled build measured less. Extra is the reverse. These thresholds are diagnostics, separate from the UI labels.

| Reference | Bundled build | First choices matched | Mean regret | Regret ≥0.10 | Mean absolute played-loss difference | Missed / extra large losses |
|---|---|---:|---:|---:|---:|---:|
| Full 18 | 18 | 169 | .0042 | 3 | .0107 | 3 / 1 |
| Full 18 | 19 Lite | 173 | .0048 | 2 | .0143 | 6 / 1 |
| Full 19 | 18 | 173 | .0030 | 0 | .0135 | 0 / 11 |
| Full 19 | 19 Lite | 177 | .0043 | 0 | .0138 | 0 / 8 |

19 matched four more first choices against each reference. 18 had slightly smaller mean losses against both. Neither produced a recommendation that both judges marked down by at least 0.10. Neither missed a large played loss flagged by both. Each flagged one large loss that both judges put below threshold. Full 18 saw 17 large played losses and full 19 saw four, so conclusions depend on the judge. They share Stockfish code lineage, their score scales can differ, and finite restricted searches can return a better score than the unrestricted search. No reliable strength ranking follows.

## Migration inventory and decision gates

| Area | What a change would require |
|---|---|
| Reviews and settings | Keep the current explicit choice. Test a new-install default separately from migrating saved settings, resets and legacy `sf19`. In [analysis.js](../../../analysis.js) handle build warnings, the active engine name, fallback order, startup failures, Retry and single-build worker pools. Separate fixed scoring settings from live analysis, helper lines, panel depth, variations and Chess960. |
| Saved work | Exercise `analysisSettingsKey`, `reusableSf19Analysis`, partial resume, archives, imports and rating-mode changes. Preserve PGNs and historical results with their original method. Never retag 18 scores as 19. Explicitly reanalyse on a requested switch. Keep [library import timing](../../../lib/library-import.js) estimates build-specific. |
| Ratings | Keep the engine-specific versions and evidence requirements in [calibrated search](../../../lib/calibrated-search.js) and [developer comparison](../../../lib/rating-comparison.js). Test external ratings, missing ratings, bots, unsupported peers and short games. A saved 18 review without fixed evidence cannot run its 18 Model test if that worker is gone. Offer explicit reanalysis or an explanation. Show the method actually used. Do not copy model coefficients across engines. |
| Other entry points | [Quick previews](../../../lib/preview-analysis.js), [profile samples](../../../lib/profile/engine-sample.js) and the [UCI constructor](../../../engine/uci.js) explicitly default to 18. Retest timeouts, depths, estimate accuracy and cached versions (`BUTTON_PREVIEW_VERSION` and `ENGINE_ENTRY_VERSION`). The [public profile viewer](../../../profile/viewer.js) already requests 19 Lite. |
| Practice | [Coaches](../../../lib/learning/coaches.js) request 18 via the [workspace](../../../lib/learning/workspace.js). Four levels below 1320 use error frequencies tuned against 18. Run paired matches with reversed colors and balanced openings, check ordering and spread at every level, and recalibrate before changing the practice engine. |
| Packaging | Removing the loader and WASM saves 7,316,081 raw bytes, about 5,622,719 bytes using separate raw DEFLATE streams. This is not a measured store download. Keep [checksums](../../../engine/checksums.json), [release instructions](../../../RELEASE.md), notices, licenses, translations, test fixtures and browser smoke checks consistent. Preserve pinned engines for offline reproduction outside the shipping package. |

### Recommended sequence

1. Keep both options. Recheck the two peer calculations on a larger paired set below 2500, with separate beginner, intermediate, bot and short-game groups. Report actual-method switches separately. Measure Moves only against recorded ratings with already-underestimated players protected. Use blind assessments for exceptional performances. Neither comparison is answered by reproducing a player's own rating.
2. Before changing the default, compare a fixed-budget fast review with a targeted verification pass for disputed tactical moves. Keep those checks separate from calibrated scoring unless the new scoring protocol is validated. Compare sacrifices, forced lines, mates and long lost endings with stronger references and independent reviewers. Measure total waiting time, peak memory, startup failure and cancellation on lower-memory machines, Chrome, Edge and Firefox.
3. If quality and reliability pass review, try the default for new installs with explicit opt-out. Keep a rollback to 18 and preserve existing preferences. Only consider deleting 18 after the dependencies above have migrated, historical reviews are safe and a single-engine failure path is tested.

## Reproduction

Run from the repository root with the development dependencies installed. Use the existing verified D001 source root at revision `8be6edde` via `E281_SOURCE` or the default in [the permission helper](../../../research/experiments/E284-high-ratings/source.mjs). Run the D001 inspect preflight in that root first. Both scripts check data admission and retain receipts locally. The calibration JSON is the shipped software under test. No fitting or test split selection occurs.

Obtain [Stockfish.js 18.0.0](https://github.com/nmrugg/stockfish.js/tree/v18.0.0) and [19.0.0](https://github.com/nmrugg/stockfish.js/tree/v19.0.0) via `npm pack stockfish@VERSION --ignore-scripts --pack-destination scratch` in a trusted environment. Verify package integrity and extract only the single-threaded full JS and WASM pairs under `scratch/stockfish-reference`, retaining the archive paths `package/src/stockfish-18-single.*` and `package/bin/stockfish-19-single.*`. The CLI verifies all four reference files and both shipped pairs before execution. These are local benchmark tools only.

```powershell
node scripts/bench/engine-retirement.mjs
# Use the output directory printed by the first command.
node scripts/bench/engine-retirement-chrome.mjs scratch/engine-check-<run>
```

[CLI](../../../scripts/bench/engine-retirement.mjs) and [Chrome](../../../scripts/bench/engine-retirement-chrome.mjs) accept `--pilot` for a short plumbing check. Chrome uses a fresh extension copy and profile under ignored scratch storage. The full run checks the build, main settings and observed worker count, then compares per-side results, recommendations and labels. Keep other CPU-heavy work idle when timing. The CLI uses up to ten workers for untimed reference searches after the serial searches. Exact-score recovery or early termination can change actual node counts. See the [measurements](measurements.json) for the application revision, run-time source hashes, recoveries and raw timing totals. The scripts were added alongside this report after testing against that application revision.
