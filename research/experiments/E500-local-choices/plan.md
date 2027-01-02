# E500 · Choose a rating change using comparable training histories

2027-01-02 · D025 June fit · research only

[E499](../E499-band-cost/RESULT.md) used linear regression scores
for each action. Test whether a local distribution of observed
training ratings helps instead. Score every candidate against the
same set of training outcomes. This allows nonlinear dependencies
between the forecasts and avoids extrapolating separately for each
movement size. [E412](../E412-paired-endpoints/RESULT.md) used pooled
residuals for interval placement. Here evaluate point choices only.

## Training and choice

Reproduce the E499 forecasts and all earlier checks. Keep identical
10,000 general June histories, held folds, B, R and H definitions,
E499 candidate values, exact rating before game three, combination
of raw and display error, and action tie rules. All inputs to
prediction come from one history and a training-only reference
table. No other held history is used in scoring.

* Rebuild both training tables for each held fold using only
  clock-supported training players as in E499. Use E489 scores
  excluding the held fold and the training player's own fold.
  Retain the plain fallback. Query using only unrounded forecasts.
* For each player take the 128 closest training histories by
  squared Euclidean distance on B, R and H (all in rating points).
  Resolve exact ties by lower input ordinal. Use no rating, band
  or outcome when finding neighbors. Fix the neighborhood size
  before evaluation. No retuning.
* Compare the player's own R with each permitted upward or downward
  estimate. Compute its E499 point gain as if each neighbor's exact
  pregame rating were the target in turn. Use each training player's
  half population and half equal-band weight computed before the
  neighbor search, then normalize inside the neighborhood. Double
  negative changes for intermediate neighbors exactly as in E499.
  Choose the highest positive mean point gain or hold at zero.
* Controls remove the extra intermediate harm penalty, use only
  distance on R with the penalty, or give all neighbors equal
  weight with the penalty. A single shared neighborhood per query
  evaluates both directions, including candidates the neighbor
  might not have had. No use of the held rating to identify the
  neighborhood or choose a candidate. Compare exact neighbor sets
  to a direct full sort on the first two queries in each held fold
  and branch, and recheck held-label invariance.

## Evaluation

Compare mean error from each policy versus B, R, and the penalized
E499 forecast. Track action gains and losses, earlier and new
already-low reductions, severe losses, and cuts from rounded ties.
For the primary use E386 within-band paired player intervals against
E499 on display with 5,000 draws and forecasts held fixed. Repeat
E499 matched reassignment with its 100-change support floor.
Measure the 128th training distance, effective counts after weighting,
and share of neighbors below 1000 by actual band for diagnosis only.
Require E418 average gates, both intermediate means no worse than R,
zero further and rounded-tie cuts from R and B, and 100 players per
group on both scales. Timed primary, plain secondary. The known
sparse below-800 group prevents release. No training data will
be packaged in the extension.

## Replay

Run ./research/experiments/E500-local-choices/replay.ps1 -Revision
with frozen hash, E281_SOURCE and ignored E415 and E489 paired caches.
One logical CPU, 6 GiB heap, target four minutes per export, 15-minute
limit. Restart from caches. Require identical receipts, normalized
records and results in two clean exports. Aim below 4 MiB tracked
JSON, aggregated diagnostics and prediction digests only. No new
searches, downloads, July inputs or production changes.
