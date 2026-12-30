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
the user can explicitly run a cancellable worker to obtain missing
observations with the same 20,000-node protocol in `lib/calibrated-search.js`.
That worker keeps a separate copy of the roots for the open review.
Failure leaves the comparison unavailable and the ordinary scores intact.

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
