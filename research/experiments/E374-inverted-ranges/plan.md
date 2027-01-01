# E374 · Can a rating range protect beginners without moving the estimate?

2027-01-01. Development only. [E357](../E357-strength-ranges/RESULT.md)
missed 25 of 45 players below 800 while covering almost 90% overall.
[E317](../E317-beginner-intervals/plan.md) considered applying the
worst group's correction to everyone. Instead check each possible
rating against the error budget for its own band. Apply **all six**
checks to everyone. A player's actual rating never picks a band
when computing their range. Keep B unchanged and inside it.

## Population and controls

Use the identical E357 D025 June sources, labels, receipt and frozen
forecasts via E336. Require D001 D002 training preflight and all
original control and forecast tables to reproduce exactly, including
the E357 aggregate digest and matched main/replay records. Use only
2,317 general June calibration histories, no fitting on those players
of the original tree models. No engine work, additional data, clocks,
rating or outcome inputs to prediction. Prior use of June for many
comparisons precludes an independent claim. Retain the 10,445 June
fit histories in the integrity checks only.

Use E321's plain three-game estimate H as the sole center for the
new ranges. It reduced beginner point error but hurt intermediate
point estimates. Use it to quantify plausible errors only. B remains
the mean of the three E315 direct forecasts. Compare the candidate
with a pooled H range using the same inputs and with the entire
E357 disagreement-based candidate. The former isolates calibration,
the latter compares usable alternatives and does not isolate a cause.

## One inversion

For each E344 ordinal fold of players, calibrate on the other four.
No shape estimation. Score calibration players by |H − y| with y
their recorded rating before game one. The pooled control uses
E357's weighted 90th percentile with one maximum weight reserved.
For the primary, separately within bands split at 800, 1000, 1400,
1800 and 2000, use rank ceil(0.90 × (n + 1)) starting at one. Require
at least nine calibration players per band and a constant inclusion
weight within each band. Abort if unsupported. Pooling is a control
only. No adaptive selection or smoothing.

Given H, intersect [H − radius, H + radius] with the corresponding
half-open band for **every** radius. First and last bands extend
to infinity. Omit empty pieces. Return the smallest closed interval
containing all pieces and B. This fills gaps and can extend bounds,
never dropping a plausible value to fit a width cap. Report the
unweighted frequency and mean added width over all 2,317 histories
from filling gaps and from including B. Apply the same B extension
to the pooled control. Round both limits outwards to 50. Withhold
rounded widths over 800 but still include them in all-player metrics.

## Evaluation and limits

Apply [E357's audit](../E357-strength-ranges/plan.md) unchanged to
each comparison. Check raw, rounded and displayed coverage ≥85%,
availability ≥50%, average rounded width ≤800 across all attempts,
and 100 actual displayed histories for each required group. Use
sample and design weights, both intermediate bands separately.
Below 800 cannot satisfy the support requirement. Record measurable
failures anyway. Report both tails, including cases with y below
1000 but rounded B at least 1000. Require positive mean reduction
in width plus 20 times distance outside the raw interval below
2000, and no loss in either intermediate band against **both**
controls. Use 5,000 fixed-mix paired player draws with seed 322.
Predictions stay fixed. These intervals omit refitting, overlapping
folds and the effects of earlier exploration. No guarantee for new
players, individual users, selective display or other platforms.
No promotion or change to the point estimate regardless of results.

## Reproduction

Run [replay.ps1](replay.ps1) twice at the same frozen revision
from the repository root. One CPU, 6 GiB Node heap, 30 minutes per
measurement and less than 16 MiB retained per pass. E357 took about
21 seconds. Compare receipts, all scientific provenance except
stage, command and duration, and identical aggregate bytes before
reporting. The two comparisons are under `pooled` and `priorRange`.
In both cases `candidate` means inversion.

~~~powershell
$study = 'research/experiments/E374-inverted-ranges'
$frozen = git rev-parse HEAD
& "$study/replay.ps1" -Stage main -Revision $frozen
& "$study/replay.ps1" -Stage replay -Revision $frozen
~~~
