# E435 · How selective must the final decision be?

2027-01-02. D025 June fit only. [E422](../E422-upward-repairs/RESULT.md)
bounded the number of restorations needed on displayed intermediate
means. [E434](../E434-defense-switch/RESULT.md) found little net
change after retraining. Measure how much room is left to protect
both beginner gains and both intermediate means with the same
decisions on raw and displayed estimates. Also quantify the additional
constraint of individual protection. This exercise cannot eliminate
earlier harms already present in the rank estimate.

## Evidence

Require E281 D001 D002 training permission, E416 admission and
E415 forecasts, E418 nested forecasts and E434 protected decisions.
Verify both records for each study, code and input lineage, caches,
all 10,000 general June histories in the same order, all previous
control metrics and paired transitions. Use the actual rating before
game three as target, 50-point rounded displays and raw estimates.
No new searches, downloads, evaluation months or fitting.

B averages E315 forecasts. R is E414 rank. For E418 protected
switches only, choose between retaining E321 H and restoring R.
Never add switches. Timed is primary and plain descriptive.

## Hindsight limits

For each beginner band, require at least half the positive H gain
against B over all players in that band, on each scale. Count
display-beneficial switches that must be kept, allowing free choice
on switches with zero or negative display gain. Report separately
the necessary fraction of total positive switch benefit that must
remain on each scale. Also measure how many arbitrary vetoes of
beneficial changes the unmodified model can withstand before the
targets could fail. Count changes that help raw error but tie or
hurt displayed error and vice versa.

For each intermediate band, require at least the better of R and B
mean absolute error on each scale. Minimize the number of vetoes
needed to meet both targets simultaneously. Confirm single-scale
counts by sorting. Repeat both analyses requiring every switch that
would cut a low or equal R (raw or display) or a rounded tie to be
vetoed. Record the union of mandatory vetoes without double counting.
Never trade intermediate harm against a different band.

Use a separate dynamic program per band with a state for number of
actions charged and a frontier of achievable total display and raw
gains. Retain nondominated pairs, including mixed signs. Keep a
witness and verify its two sums from the original observations.
Use tolerance 1e-7 in total points. Check exact minima against
exhaustive enumeration on small synthetic sets. Hindsight choices
are bounds, never usable decisions. Report the unavoidable further
cuts against B when all E418 decisions revert to R. Broader
protection, coverage and unchanged release gates still apply.

## Observed controls

Test vetoing an E418 switch when the E434 exposure control,
material model or either disagrees. Also show no veto and complete
veto. For each, reconcile the number of retained beneficial
switches, fraction of positive gains retained, further reductions,
ties and mean gains against B and R on both scales. No ranking or
selection of new thresholds. If observed vetoes cannot individually
protect R and preserve means, do not train a veto based on these
decisions. Use the size of the gap to prioritize the next investigation.

## Verification

~~~powershell
$d = 'research/experiments/E435-veto-budget'
node --test "$d/study.test.mjs"
& "$d/replay.ps1" -Revision <registration-commit>
~~~

E435_CACHE and E435_DECISIONS may point to relocated exact E415
and E434 caches. Restart from the registered revision. Two clean
exports, one logical CPU and 6 GiB Node heap. Estimate 1–3 minutes
each, limit 15 minutes and 4 MiB output per export. No production
changes.
