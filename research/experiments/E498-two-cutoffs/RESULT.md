# E498 · No pair of step thresholds preserves all four group means

2027-01-02 · [Plan](plan.md) · [Aggregates](train-results.json) · D025 June fit

**Close global threshold tuning for the two E497 scores.** Of
152,522,057 threshold cells evaluated across two arms, none met
both beginner targets while preserving the two intermediate means.
This failure occurs before imposing any individual protection or
minimum group size. The count describes settings applied to the
same 10,000 general June histories, with many cells producing
identical forecasts. It is not a count of independent tests.

## What was exhausted?

B averages the three E315 forecasts. R is the E414 rank forecast.
The earlier stage decides whether to descend from B to R when B
is higher. The later stage decides how far to go from R toward
E321 history when eligible. Keep the [joint step model](../E497-joint-steps/RESULT.md),
training, raw values, order and eligibility fixed. Use one common
threshold per stage. Include all scores, both extremes and exact
ties. Require the displayed and unrounded mean absolute error
criteria together, using the exact rating before game three.

| Requirement | Timed | Plain |
|---|---:|---:|
| Earlier threshold regions | 6,936 | 6,625 |
| Later threshold regions | 11,337 | 11,153 |
| All pairs of regions | 78,633,432 | 73,888,625 |
| Both beginner targets vs B | 61,746,727 | 54,522,922 |
| Both intermediate means no worse than R | 94 | 79 |
| Both beginner and both intermediate requirements | 0 | 0 |
| No player cut from a low or tied reference | 10 | 2 |

Intermediate means are evaluated separately at 1000–1399 and
1400–1799. The final row is an independent count without the mean
requirements. Individual protection checks whether an estimate
moves down from B or R when the reference was at or below target
on either scale or tied the rounded target. Each person counts
at most once. At the original thresholds 665 timed and 733 plain
players violated this protection. Even allowing any combination
meeting the beginner means, at least 511 timed or 624 plain
players would still be affected.

## How wide is the gap?

Highest possible 800–999 mean improvement versus B under each
condition, in rating points. Negative means worse than B. Each
column is optimized separately for diagnosis only.

| Condition | Timed display | Timed raw | Plain display | Plain raw |
|---|---:|---:|---:|---:|
| Minimum required | 67.47 | 68.73 | 67.47 | 68.73 |
| Preserve both intermediate means | 18.63 | 20.13 | 9.98 | 11.46 |
| Protect every individual | −19.91 | −19.73 | −22.37 | −21.61 |

The best timed display satisfying intermediate requirements
misses the 800–999 target by 48.84 points. This holds even
without a below-800 requirement, which itself has only 63
players against 100 required. It rules out this particular
two-threshold family on June. It says nothing about a new ordering
of decisions or performance on an unseen population.

## Verification and next action

Each allowed step requires all previous scores in its stage to
clear their threshold. A later step additionally requires every
earlier step. Index changes by the two running minima and add
increments in descending order. This visits every threshold region
using memory linear in the number of steps. Reconstructed training
fits matched both model hashes and predictions matched E497 for
every player at zero thresholds. Direct enumeration agreed on
the synthetic fixtures, including ties and overlapping protections.

[Main](train.json) and [replay](train-replay.json) at
`208a0e37d272f7807413854c65f5ec334776b4f5`, run
`03bbd94ab13545f799ab526e925ac7f9`, used 94.182 and 93.628 seconds
on one logical CPU. [Receipts](train-receipt.json), normalized
records and results matched. Four JSON files total 94,274 bytes.
All 735 tests and source and engine checks passed. No protocol
deviations, new searches, evaluation use or production changes.

Move away from changing these thresholds. Test whether a model
trained to distinguish the cost to each rating band can improve
the ordering of proposed changes. Separate earlier restoration
from later decreases, use only training-fold outcomes to assign
costs, retain the rank-only control and report every safety
failure. Keep the original groups and protections.
