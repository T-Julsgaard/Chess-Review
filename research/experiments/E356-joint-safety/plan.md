# E356 · Can several safety signals protect the same players?

2027-01-01. June development only. No new searches or game acquisition.
No extension, defaults, Peers or accuracy changes.

## Rationale

[E336](../E336-direction-risk/RESULT.md) thresholded a single danger
estimate. [E347](../E347-safe-capacity/RESULT.md) showed why one
shared weight per group cannot safely retain the beginner gains on
June. Can a rule combining danger, forecast agreement and benefit
retain substantially more information without lowering estimates
already at or below target? Measure capacity and transfer separately.

Use the E336 training loader. Require D001 D002 train permission,
E325 frozen feature archive, matched receipts and replay records,
E321 plain H, E344 unadjusted P (persistent error model) and E336
danger and gain trees. Reconstruct the controls and calibration
rules before reporting. Trees were fitted outside the evaluated
2,317 natural D025 June calibration histories. Keep each triple
together. Use first pregame rating y and original inclusion weights
for reports. June outcomes have influenced study design. Do not
open July or August evaluation rows.

## One action and three safety signals

B averages E315 direct over three games. Both H and P must be visibly
below B on the E336 grid. E336 predicted normalized benefit of moving
to H must be positive. On eligible players only, move to the higher
of H and P (the smaller cut) or keep B. Do not change upward. A cut
is unsafe if B ≤ y or grid(B) ≤ grid(y), including ties. Any cut in
this pool is visible. Errors use unrounded y on both scales.

Define the ordered evidence vector in this order, higher considered
safer along each axis.

1. Negative E336 predicted danger of a displayed cut.
2. B minus the higher of H and P, in points.
3. E336 predicted gain per point toward H.

Use full precision. Treat these as scores only. They are dependent,
and their order need not match actual safety. For the primary rule
use all three. Diagnose only the first or the first two, keeping
exactly the same candidate set and action. Include accepting all
eligible players and B as controls. No combining or choosing winners.

## Rule and finite sample ceiling

Block a query if any eligible unsafe calibration player has at least
as much evidence on every included axis. An exact tie blocks. This
is the largest permitted acceptance set among policies that must
also accept every eligible stronger vector whenever they accept a
weaker one. Otherwise, accepting a blocked query would force
acceptance of the unsafe witness. Conversely every unsafe player
blocks itself and every stronger version of an unblocked query is
unblocked. No probability model or independence is needed for this
finite statement. It does not extend to different action sizes,
changing direction, different features, other populations or rules
that are not monotone in these scores.

Use all June calibration labels **only** for the descriptive capacity
diagnostic. Upper bound raw beginner gains by keeping only positive
individual improvements among unblocked cases, even if that would
break monotonicity. Separately compute the bound with any smaller
cut up to the agreed amount, optimistically stopping exactly at y.
Apply the same two optimistic sums to all eligible players to show
where information is lost. No oracle estimate enters prediction.

For transfer, use E344's five fixed player folds. Block each fold
using unsafe examples from the other four only. No evaluated y,
weight, identity, clock or result enters its predicted value.
Report the number of folds with unsafe cuts, fold-specific coverage,
and whether errors come from a single unsafe witness in the full
set or multiple witnesses missing in the same held-out fold.
This evaluation is conditional on the fitted models and repeated
use of June for research.

## Decisions and reproduction

Require the primary to pass the entire E336 development screen
both on the apparent fit and pooled held-out predictions. Require
each middle band to match or beat both B and current SF19 Moves
only on raw and displayed mean absolute error in both analyses.
Show raw and displayed harm, paired raw gain and descriptive 95%
intervals for transfer (5,000 fixed-mix player draws, E322 seed
322, no refitting), retained beginner fractions relative to H and
separate misses of half the H gain. A failure retains B. Passing
only motivates a separate confirmation.

One CPU per pass, no network. Commit first. Main and replay require
new exports of the same frozen revision, identical input, code and
result hashes, matching receipts, ≤30 minutes and ≤16 MiB per pass.
Check the first 36 calibration inputs before proceeding. No player
vectors, identities, witness sets or model coefficients are published.

~~~powershell
$frozen = git rev-parse HEAD
$study = 'research/experiments/E356-joint-safety'
node --test --test-concurrency=1 "$study/*.test.mjs"
& "$study/replay.ps1" -Stage main -Revision $frozen
& "$study/replay.ps1" -Stage replay -Revision $frozen
~~~
