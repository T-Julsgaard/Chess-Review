# E409 · Two warnings still miss the beginner targets

2027-01-02 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json)

**Reject the adjustment.** Directly predicting whether a display
already matches or understates the rounded rating changed 41 of 10,000
June estimates in combination with the existing warning. Six displayed
errors grew, including five intermediate players whose estimates
were already at or below the literal rating. Neither beginner target
passed. Keep the two signals out of scoring.

## What we learned about timing

B is the average of three E315 direct estimates. H is the E321
history estimate. We compare to the game-three pregame blitz rating,
a noisy proxy for strength. Of 4,241 possible visible reductions,
4,207 had timing support. Of these, 2,148 needed protection including
rounded ties. Of the rest, a full drop would overshoot and worsen
360 displays, leave eight errors unchanged and help 1,691.

For two players with the same displayed B and H and time control,
how often did the warning identify the one needing protection?
The 25,269 matched pairs included 1,573 disjoint pairs in 244
informative groups. Intervals use 5,000 resamples of whole groups
within the five held folds, conditional on fitted models.

| Comparison for the protection target | Control | Direct with timing | Change in percentage points, 95% interval |
|---|---:|---:|---:|
| Add timing | 61.66% | 65.94% | +4.28 [2.99, 5.58] |
| Replace the existing timed full-drop warning | 66.29% | 65.94% | −0.35 [−1.14, 0.41] |

Timing reduced Brier error from 0.23505 to 0.22591. Changing the
target failed the ordering test even though its Brier error was
lower than the full-drop proxy's 0.23855. Those warnings predict
different outcomes. Restricting both raw differences to ten points
left 3,533 pairs and the same conclusion.

## Fixed changes on the full sample

The direct warning must be at most 5% for any change. Use H if the
older warning is also at most 5%, otherwise lower B by at most 50
towards H. Unchanged players count in each group's mean. Gains are
reductions in mean absolute error against the exact rating.

| Third rating | People | Cuts | Display gain | Raw gain | Displays worse | Further cuts from at or below rating |
|---|---:|---:|---:|---:|---:|---:|
| Below 800 | 63 | 10 | 9.52 | 9.88 | 0 | 0 |
| 800–999 | 363 | 15 | 1.90 | 1.93 | 1 | 0 |
| 1000–1399 | 2,902 | 15 | 0.19 | 0.18 | 4 | 4 |
| 1400–1799 | 4,118 | 1 | −0.012 | −0.012 | 1 | 1 |
| 1800–2499 | 2,554 | 0 | 0 | 0 | 0 | 0 |
| All | 10,000 | 41 | 0.18 | 0.18 | 6 | 5 |

One lowered display also tied the rounded account. The below-800
sample fell short of 75. Five raw errors grew, all starting too
low or tied. The small 1400–1799 mean loss comes from one person.
It is a failed safety check, insufficient evidence of systematic
harm to that whole group.

## Could another threshold rescue the result?

Suppose a rule lowering a score must also lower every eligible score
with equally low or lower risks in all selected coordinates in its
group. Allow perfect hindsight to pick amounts between B and H.
With zero cuts to protected displays, the best possible displayed
gains must reach 87.63 below 800 and 67.47 at 800–999. Raw targets
are 90.05 and 68.73. The last column is an optimistic lower bound
on protected cuts required across both scales. It ignores the harm
from those cuts and the need to combine different sets of people.

| Risk ordering | Safe eligible people | Below 800 | 800–999 | At least this many protected cuts |
|---|---:|---:|---:|---:|
| Direct with timing | 7 | 10.32 | 1.90 | 198 |
| Both timed warnings | 19 | 16.67 | 4.28 | 154 |
| Both plus direct without timing | 29 | 23.81 | 5.52 | 116 |
| All three, separate by fold | 65 | 36.51 | 10.00 | 24 |
| All three, separate by fold and B display | 368 | 88.10 | 45.49 | 1 |

Even the last hindsight case misses the 800–999 target. This finding
applies only to these orderings, these reductions and this development
sample. Stop tuning thresholds on them. The next decision is whether
the history signal can flag a plausible lower range while leaving the
point estimate intact. First assess the required extra width and
intermediate false alarms before training anything else.

## Verification

Two clean exports of `1adf327a` reproduced E400 and E404, inputs,
fits, forecasts, receipts and result hashes. Each passed six synthetic
checks including exhaustive small-set comparisons and changing a held
label. Computation took 55.4 and 55.2 seconds on one logical CPU.
Four retained JSON files total 102,928 bytes. [Rerun](plan.md#verification)
with the pinned E404 timing cache. No new searches, July observations,
production changes or deployment.
