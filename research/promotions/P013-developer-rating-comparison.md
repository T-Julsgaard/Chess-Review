# P013 · Developer rating comparison

2026-12-30. Owner requested switching between the existing review and
research alternatives on their own games in Developer tools. **Authorized
for comparison only.** No change in default ratings, search settings,
calibration, library format, or scientific acceptance. No release or outreach.

## Scope

The baseline is the ordinary review at `ac918cf5`, including P012.
[How to compare](../RATING-REVIEW.md#compare-your-own-games).

- Preview follows [E305](../experiments/E305-rating-preview/RESULT.md)
  and [E307](../experiments/E307-rating-details/RESULT.md). Keep the
  rounded numbers except for the ten-decision minimum and the strict
  Stockfish 19 Lite peer warning. [E309](../experiments/E309-depth-context/RESULT.md)
  explains why that warning excludes Stockfish 18 depth-based peers.
- Model test ports inference only from [E283](../experiments/E283-performance-review/RESULT.md)
  and [E284](../experiments/E284-high-ratings/RESULT.md). Both gzip files in
  `data/developer/` are byte copies of the corresponding frozen
  `models.json.gz` files. The regression test pins their SHA-256 values.
  Source lineage, eligibility and splits are in those studies and
  [D006](../datasets/D006-high-ratings/README.md). No training or new game collection.
- E284 uses board features, aggregated opening patterns and optional
  clocks alongside fixed-node scores. Standard starts and at least ten
  nonforced decisions per player are required. If the time control is
  missing or unsupported, display the 3+0 assumption and ignore clocks.
  That assumption is a developer scenario, with no validation for bots
  or other rating pools. Missing or partial clocks use the untimed route.
- The strength target is recorded Lichess blitz rating. E284 still
  compresses extreme ratings. [E303](../experiments/E303-beginner-evidence/RESULT.md)
  found harmful changes to already low estimates. [E308](../experiments/E308-protected-corrections/RESULT.md)
  rejected a correction. Neither that correction nor any new peer model
  is included. This interface measures no improvement and provides no
  independent judgments of exceptional play.

## Implementation and rollback

`analysis.js`, `analysis.html` and `lib/rating-comparison.{js,css}`
provide the English developer controls and estimate details. The only new
preference is `devRatingView`, defaulting to `current`. It stays out of
the analysis key. Selecting Current restores the normal display. Removing
this integration leaves the extra preference inert.

`lib/developer-strength.js` and its 546,721 bytes of compressed parameters
load on demand for eligible comparisons. Inference is local. No new
permissions, network service, or permanent per-game storage. Stockfish 19
Lite and existing Moves only observations can be reused. For Stockfish 18
selecting Model test starts one cancellable worker when observations are
missing. Current and Preview retain the manual Calculate comparison action.
Both use the same 20,000-node protocol in `lib/calibrated-search.js`.
That worker keeps a separate copy of the roots for the open review.
Cancellation and search failure leave a Retry action and the ordinary
scores intact. The persistent Model test preference also applies when
opening a saved review. Bulk imports skip automatic comparison work.

Chrome 159 verification used the synthetic game below with WhiteElo changed
to 1802. Selecting Model test directly and reloading the saved review gave
2100 / 2050 on SF18 and 2150 / 2250 on SF19 Lite. The SF18 check also
cancelled the calculation, retried it from the review, then opened a fresh
game with Settings closed (WhiteElo 1840, append 13. a3 Re8). Both estimates
appeared automatically. These are synthetic checks of the interaction only.

## Reproduction

Run `node --test tests/rating-comparison.test.mjs tests/rating-fallback.test.mjs tests/public-calibration.test.mjs tests/exact-scoring-recovery.test.mjs tests/settings-navigation.test.mjs`.
The synthetic fixtures compare both engines with the archived predictors
with full, partial and absent clocks. They exercise view persistence,
unchanged evidence, unavailable scores, cancellation and warning scope.

For a Chrome check, use one worker, depth 16, default hash and skill,
Use recorded rating, and each engine in turn. Use this synthetic game.

```pgn
[White "Alice"]
[Black "Bob"]
[WhiteElo "1280"]
[BlackElo "1650"]

1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5
7. Bb3 d6 8. c3 O-O 9. h3 Nb8 10. d4 Nbd7 11. c4 c6 12. Nc3 Qc7 *
```

Open the comparison, calculate missing scores if prompted, toggle all
three views, open either player's details and return to Current. Check
the selected move, analysis key, search generation and underlying scores.
At 1680 × 1000 and 900 × 700 confirm readable controls and a scrollable panel.
On the synthetic example, White and Black respectively gave these rounded values.

| Reviewer | Current and Preview | Moves only | Model test |
| --- | --- | --- | --- |
| Stockfish 18 NNUE | 2150, 2400 | 1850, 1900 | 2100, 2050 |
| Stockfish 19 Lite | 1850, 2200 | 2200, 2050 | 2150, 2250 |

Chrome 159 passed both engine runs, including changing views without a new
batch, retaining the selected move, restoring Preview after reload and
returning focus on Escape while the first-run tour was open. The tour now
leaves Escape to the foreground dialog. The full suite passed 2,399 tests.
Source verification and engine hashes passed. Lint reported ten warnings
and no errors.

These are regression examples only. See the local commit introducing this
record for the implementation. No model replacement approved.

## Owner comparison check

2026-12-30. Replayed the developer controls in Chrome 159 at `d764e0be`. The two
Stockfish builds are reviewers. Current, Preview and Model test are views
of the estimates. To compare the two strength models, hold the game and
reviewer fixed and read **Moves only → Model test**.

| White's example | Reviewer | Current | Preview | Moves only | Model test |
| --- | --- | ---: | ---: | ---: | ---: |
| 3200 header, SF18 choices | SF19 Lite | 2600 | 2600 | 2600 | 2200 |
| Same game | SF18 NNUE | 3150 | 3150 | 3150 | 2450 |
| 3200 header, SF19 choices | SF19 Lite | 2900 | 2900 | 2900 | 2350 |
| Same game | SF18 NNUE | 2250 | 2250 | 2250 | 2050 |
| Early queen loss, 1500 | SF19 Lite | 1600 | Limited | 800 | 1100 |
| Same game | SF18 NNUE | 1300 | 1300 | 700 | 1100 |
| Two-move mate, 1500 | SF19 Lite | 300 | Too short | — | Too short |
| Same game | SF18 NNUE | 600 | Too short | — | Too short |

The table uses the regular recorded-rating setting. In the 3200 examples
both builds fell back to Moves only. E284 gave lower numbers even on the
reviewer's own perfect first-choice line. The 3200 headers are hypothetical,
so these examples test responsiveness and cannot measure prediction error.
For the queen loss on SF19, the panel's difference from Current is −500
but the strength-model difference is **+300**. They answer different questions.

**Coverage.** Reused the [E307 case matrix](../experiments/E307-rating-details/check.mjs)
and the [E300 beginner case](../experiments/E300-browser-ratings/cases.mjs)
on each build, one worker, depth setting 8, no clocks, E284 assumed 3+0.
The guarded loader checked the synthetic lines and receipt. Compared the
20 matching runs with the archived [E307 results](../experiments/E307-rating-details/test-results.json)
by PGN hash. Both sides matched raw baseline ratings, accuracy, decision counts,
methods, preview estimates, first-choice counts, sources, warnings and fallback
explanations. Across all 22 runs the three views preserved the review batch,
analysis key, selected move, raw ratings, rating method and presence of saved
fixed-node scores. Three SF18 reviews needed the separate calculation.

In eight pairs with identical games the Moves only row matched selecting
Moves only directly, and the experimental estimates did not depend on the
regular rating setting. On each reviewer's own line, substituting 700, 1500,
3200 or missing headers left both strength estimates unchanged. These checks
cover repeated inputs and settings, not 22 independent human games.

**Still outside the switch.** The expanded beginner peer proposal
([E292](../experiments/E292-peer-confirmation/RESULT.md)), exceptional-play
rankings ([E299](../experiments/E299-independent-ranks/RESULT.md)), multi-game
estimates ([E297](../experiments/E297-longer-history/RESULT.md)) and
downward corrections ([E308](../experiments/E308-protected-corrections/RESULT.md))
remain separate experiments. No replacement peer model passed all checks.
The [E303 results](../experiments/E303-beginner-evidence/RESULT.md#can-one-game-predict-strength)
are the appropriate reference for average strength error on real games.
