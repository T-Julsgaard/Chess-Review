# P012 — Unsupported rating comparisons

2026-12-29. Production correctness fix requested after an uninstall report.
Baseline `79c17827`. Local implementation only. Numerical research remains paused.

## What failed

The default contextual model returns the recorded rating with `adjusted: false`
when its weighted sample has fewer than 20 effective player sides. The review
discarded that flag. Even perfect moves could therefore appear to have had no
effect. Rounding to 50 can also legitimately hide small changes.

For integer inputs from 1 through 5000, an exhaustive support check on the
bundled models found these ranges. They are consequences of the peer weights,
not constants used by the search planner.

| Model | Effective sample below 20 | Supported |
| --- | --- | --- |
| SF18, 200 peer sides | 1–467 and 2718–5000 | 468–2717 |
| SF19 Lite, 1498 peer sides | 3022–5000 | 1–3021 |

At 400 the old SF18 output stayed at 400 for synthetic quality inputs of
0, 60, 80, 90, 95 and 100. At 1500, quality 100 displayed about 2350.
The [bot importer](../../lib/computer-game.js) reconstructs the score sheet
without ratings. That route already used Moves only. Pasted games can include
ratings. The original game, version and settings are unknown, so attribution
to this particular path remains unresolved.

## Adoption

Keep the [published model](../../tools/calibration/PUBLIC_METHOD.md) and
its adjustment flag. [The review](../../lib/calibrated-review.js) accepts only
adjusted contextual estimates. Fallback uses the existing engine-specific
Moves only model with complete evidence and at least ten nonforced decisions
by the player. Otherwise show a dash. Leave the other player and the user's
setting alone. The interface identifies each method on hover and focus.

SF18 adds cold 20,000-node searches only for players needing the fallback or
selecting Moves only, skipping players with fewer than ten plies. Each extra
root usually takes one search plus a restricted search for a different played
move, with exact-score recovery as before. SF19 already collects the evidence.
Existing saved fields hold the extra observations. Reanalyze incompatible
reviews on open. No new permissions, services, cache schema or weight changes.
Reverting this change restores the prior selection and display behavior.

## Evidence and limits

* The active D001 research preflight refused the changed Chess960 parser in
  `lib/chess.js`. An isolated verification snapshot of `8be6edde` (before
  `be7bca47`) passed `npm run research:preflight -- D001 --purpose inspect`
  with 54 registered artifacts. Its registry, validator, D001 manifest,
  public calibration artifacts and bundled model match the production baseline.
  Guarded inspection used that snapshot. No new acquisitions, locked labels,
  fitting decisions or changes to the historical pins.
* Public reproduction passes. The [runtime replay](../../tests/public-calibration.test.mjs)
  preserves all 250 accuracies and all 246 supported SF18 comparisons.
  Four sides lack support and the depth-only fixture lacks fallback evidence.
  This convenience sample cannot estimate the fraction of affected users.
* [Synthetic regressions](../../tests/rating-fallback.test.mjs) cover both
  colors and engines, different quality levels, genuine equality, bot imports,
  minimum decisions, per-side search budgets, saved evidence and explanations.
  The [packaged browser test](../../scripts/browser-smoke.mjs) generates 20
  plies from cold 20,000-node Stockfish searches. Chrome and Firefox showed
  about 2700 for a recorded 400 on SF18 and 2600 for a recorded 3200 on SF19.
  These are checks of scoring and routing, not human strength benchmarks.

The fallback can produce large jumps across the support boundary. Moves only
predicts recorded Lichess blitz ratings, and its [single-game uncertainty](../findings/F005-single-game-rating-ranges.md)
is substantial. [Lichess explains the limits of comparing pools](https://lichess.org/page/rating-systems)
and [why high accuracy can reflect easy positions](https://lichess.org/page/accuracy).
[Chess.com describes its own rating-relative metric and bot limitations](https://support.chess.com/en/articles/10773754-how-is-game-rating-calculated-in-game-review).
No equivalence with that metric is claimed. Any future model change should
evaluate unseen players separately by pool, time control, length, difficulty
and rating band, including coverage and error near the fallback boundaries.
