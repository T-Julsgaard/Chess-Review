# E401 · Three-game ordering and the cost of recalibration

2027-01-01. Development diagnostic. Freeze before measurement.
[E400](../E400-rating-drift/RESULT.md) showed that the beginner
improvement and middle losses survive all observed label choices.
[E386](../E386-order-scale/RESULT.md) dealt with a different
single-game penalty. This study compares two prefit three-game
forecasts, then tests the scope for any monotone scale change.

## Population and controls

Use E400 June D025 fit admission, D001 D002 training permission and
the E281 verified source. Match the fixed E400 input projection,
receipts, artifacts and reproduced results before analysis. No
new training or searches. Use the 10,000 general players, excluding
445 targeted histories from every diagnostic. As a result any
impossibility from the general safety constraints also applies
if the same targets are retained and supplement checks added.

B averages E315 direct forecasts across the three games before
rounding. H is the E321 plain history estimate. Compare both against
the game-three pregame rating y. Keep the six E400 bands. Use
unrounded predictions for ordering. D rounds to the 50-point grid,
clipped at 0 and 5000. Displayed error compares to exact y.

## Does H improve the ordering?

* For each of the two beginner groups against each intermediate
  group, estimate the fraction of all cross-group pairs correctly
  ordered, giving ties half credit. Report B and H, the paired
  difference, and its 2.5% and 97.5% percentile limits with 5,000
  player bootstraps within each group. Use identical frequencies
  for B and H, E322 generator with initial seed 401 for each contrast.
  Do not resample pairs. Check raw point estimates by enumeration.
  These intervals are descriptive without multiplicity adjustment.
* Exchange the two sets of raw scores over all 10,000 people with
  E386's deterministic ordinal hash for any exact ties. Report tie
  counts. Apply D only after exchange. Reuse E386's symmetric
  attribution and 5,000 player draws with seed 322 for raw and
  displayed MAE. Compare introducing H's order first and second,
  and average the two effects. The rest of the change comes from
  assigning different values to ranks. Resampling conditions on
  these fixed ranks and values. Report further cuts of low or tied
  B, including on both exchanged score sets. These exchanges
  need a whole cohort and do not define a deployable forecast.

## Can any nondecreasing scale of H work?

Use independent, optimistic displayed constraints. A full replacement
predicts f(H), and a cap predicts min(D(B), f(H)), for any nondecreasing
grid-valued f. Pool equal H. A further cut is a displayed reduction
when D(B) ≤ y, including equality. Do not require raw protection,
rounded-account tie protection, intermediate non-regression, or
other release checks for this necessary condition. Additional checks
could only restrict the set further.

For each family compute the exact maximum displayed absolute-error
gain over B for each beginner band separately with zero further cuts
across the entire general sample. Also maximize their combined sum.
Use a dynamic program over distinct ordered H levels and the 101 grid
values. At the next level add local gain to the largest attainable
value at any previous grid value no higher than the new one. Forbid
levels that violate protection. Include people outside the gain
objective in the protection cost. This is hindsight using all labels.
The separate optimal maps need not be the same.

For each objective require half the positive H gain over B per
beginner group (sum the two requirements for the combined objective).
For each integer penalty p = 1, 2, 4, …, 65536, allow further cuts
and maximize gain minus p times their count using the same recursion.
If the resulting optimum is V and required total gain is G, reaching
G requires at least ceil((G−V)/p) further cuts. Take the largest
nonnegative lower bound over penalties and objectives, without
adding potentially overlapping counts. Report the unrestricted gain
at zero penalty too. A positive bound rules out this family for the
joint goal on these players. A zero bound does not establish safety.
No per-player maps will be retained. No production changes.

## Reproduction

~~~powershell
$d = 'research/experiments/E401-history-order'
node --test "$d/study.test.mjs"
& "$d/replay.ps1" -Revision (git rev-parse HEAD)
~~~

Compare optimization against exhaustive small monotone grids.
Run two independent sequential clean exports, one logical CPU,
6 GiB Node heap and 15 minutes each. Expect 1–3 minutes per export.
Interrupt by stopping the command and rerun both at the frozen
revision. Require matching receipts, results and scientific records.
Retain only aggregates and digests, under 8 MiB.
