# E423 · Joint upward choice at both decision stages

2027-01-02. [E422](../E422-upward-repairs/RESULT.md) found that even
perfect reversal of the final switch leaves 1,654 further low displays
versus the original three-game mean. Test a learned choice of how far
to move back toward the higher of the two references, including people
missed by the first-stage rank forecast.

## Data and validation

D001 D002 training permission through verified E281. Reconstruct the
E421 June pipeline and both records. Require E418, E420, E421 and
E422 cache or full report agreement as applicable. D025 general June
fit only, 10,000 players. Keep the same five outer folds, entire cells
and nested E414 conversions. Exclude outer players from all fits and
training features. No test panel, supplements, fitting on outer
scores, new searches or production changes.

B is the mean of three E315 forecasts. R is E414 rank. S is E418
weighted choosing between R and E321 history H. The upper endpoint
U is max(B,R). Fit two conditional sets of predictions within each
outer training set on the same inner held R used to train E418.

* From R use every case with R below B.
* From H use every E418 opportunity, where H displays below B and R.

Never condition training on in-sample E418 decisions. At scoring time
use only the applicable set for the observed E418 choice. The risk
probabilities from E421 are excluded. Both models train on the
supported timing population with plain fallback for missing clocks.
Use E418 columns, training standardization and ridge penalty 0.05.

## Actions

For each starting point L and fraction f in 1/4, 1/2, 3/4, 1, predict
the reduction in mean loss for moving to L + f(U−L) versus staying.
Use exact U at 1. Loss is the equal average of raw and display
absolute errors against the exact rating before game three. Normalize
by the full gap G, the average of U−L and D(U)−D(L), D rounding to 50.
Use weight G. Tiny gaps without a display change remain measurable.

Compare natural training with the primary weighted version using the
E418 multiplier 0.5 + n/(12 n_band), with counts among all supported
inner training predictions. The weighted version also credits reduction
in the gap to each already-low reference, averaged over B and R and
both scales. Only give credit up to the reference, with no credit for
a reference above target. This reward is at most the action distance.
No actual ratings or bands at inference. Choose the largest predicted
normalized saving if positive, retaining the smaller action on ties.
Include keep S and restore all to U as fixed controls.

## Evaluation

Use E422's definitions for initial harm, repair, remaining excess error
and new harm. Report E418 means, further reductions and rounded ties
against B and R on both scales. Report players whose error rose versus
S, including increases of 100 or more. Split contributions from
repairs and other players for both intermediate groups. Use E386's
5,000 fixed-mix paired draws for display gains relative to B, R and S,
conditional on predictions. Keep other arms descriptive.

Primary is timed weighted. Require positive beginner improvements over
B retaining at least half the H gain, preserve B's intermediate,
1800–1999, under-2000 and overall means and preserve R in both
intermediate bands, all before and after rounding. Keep full prior
individual protection against B and R and at least 100 players per
band. Report average success separately. No cutoff or arm selection.

## Reproduction

~~~powershell
$d = 'research/experiments/E423-joint-restoration'
node --test "$d/study.test.mjs"
& "$d/replay.ps1" -Revision <registration-commit>
~~~

Two independent clean exports with one logical CPU and 6 GiB Node heap.
Estimate 3–7 minutes per run. Limit 25 minutes, 8 MiB each. Interrupt
and restart from the pinned revision using E423_CACHE for an identical
E410 timing cache. Retain the joint held predictions under ignored runs.
