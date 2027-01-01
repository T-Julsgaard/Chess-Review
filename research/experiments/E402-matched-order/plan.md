# E402 · Train on players who received the same display

2027-01-01. June development only. Register before training.
[E401](../E401-history-order/RESULT.md) found limited improvement
in player ordering behind the beginner gains. A large change in
assigned scores also worsened intermediate estimates. Train a
comparison directly on the ambiguous cases, independently of
the earlier fits. No production changes or new engine work.

## Cohort and blinding

Repeat E400's admission and aggregate on D025 June fit only under
D001 D002 training permission with the verified E281 source. Match
the input, label, estimate, receipt and artifact hashes. Use the same
E400 game-three reference, 10,000 general histories and 445 targeted
histories. B averages three E315 forecasts and H is frozen E321 plain.
D rounds to the nearest 50 clipped to 0–5000. D(B) defines an exact
match. E400 confirmed all histories and opponents disjoint. No
ratings, labels, identities, results or sampling flags as inputs.

Use five folds from the first eight hex digits of SHA-256 of
`E402:` followed by the zero-based June fit ordinal, modulo five.
For held fold k use (k+1) mod 5 for guard calibration and the
remaining three for fitting. Include supplemental histories in
their assigned roles. Keep all supplemental held results separate
from general estimates and pair comparisons.

## Prespecified training

In each fitting split include every pair with the same D(B), one
person below 1000 and the other 1000–1399 by game three. Weight
each pair equally. Predict higher scores for the latter. Minimize
mean squared error of the pair score difference from 1, plus
0.25 times the sum of squared coefficients. Divide each feature
by the RMS within-pair difference from the training split only,
ignoring constant columns. Center inputs at their participating
players' mean for scoring. Compute the normal equations from
within-group scatter and outer products of group mean differences.
Check on a small exhaustive pair list. This is a relative score,
never reported as a player's rating.

* Control comparisons use raw B and H. A trained two-feature
  control uses B and H together.
* The primary model uses both plus the span and median of the
  three E315 forecasts and the 179 frozen E321 rich features
  from E325. This asks if pooled move and tactical evidence adds
  information beyond the two forecasts.

Record feature and per-fold fit digests and held prediction hashes.
Rebuild all tiny fits from the frozen source and training inputs.
Do not store player-level scores or deployable weights.

## Test of separation

Compare only general players with the same D(B) and the same held
fold. Use 800–999 versus 1000–1399 as primary and below 800 versus
1000–1399 as secondary. Count half for tied raw ranking scores.
Pool pairs across cells. Report paired percentage-point differences
against all three controls. Use 2,000 draws of players with
replacement within held fold and side of each comparison. Keep
each player's predictions together. Recompute the denominator.
Use seed 402 and the E322 generator for each comparison. Report
descriptive 95% percentile limits conditional on fixed fitted
scores. Shared training players across folds and model selection
uncertainty are outside these intervals. Require positive lower
limits versus both H and the two-feature fit on the primary
comparison to justify another study of these extra features.

## Guarded adjustment

For each scoring rule and held fold consider lowering from B to H
only where D(H) < D(B). In each exact D(B) cell of the calibration
fold, consider the same eligible rows. Require at least 20 eligible
people and at least one whose B is protected. A protected row has
B ≤ y or D(B) ≤ D(y), where y is the recorded pregame rating. For
a held eligible person act only if the score is strictly below
the smallest score among protected eligible calibrators. No other
changes. Missing support always keeps B. This rule cannot promise
protection on unseen players.

Report raw and grid errors, gains, further cuts at or below y,
cuts of ties with D(y), and worsening cases for all six general
bands, below 2000, overall and both targeted groups. Ask for
positive gains and at least half the positive H gain versus B in
each beginner group, no average loss in either intermediate band,
1800–1999, under 2000 and overall, and zero further cuts or lowered
rounded ties including supplements. Fewer than 75 general people
in any band below 2000 leaves safety unresolved. Even a development
pass is insufficient for promotion. No threshold tuning.

## Verification

~~~powershell
$d = 'research/experiments/E402-matched-order'
node --test "$d/study.test.mjs"
& "$d/replay.ps1" -Revision (git rev-parse HEAD)
~~~

Run two sequential clean exports, one logical CPU and 6 GiB Node
heap. Expected 1–3 minutes per export, hard study budget 15 minutes
each. Interrupt by stopping the command. Rerun both from the frozen
revision. Require matching receipts, inputs, fits, scientific
records and aggregates. Retain under 8 MiB of aggregate evidence.
