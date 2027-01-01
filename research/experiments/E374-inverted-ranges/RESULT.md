# E374 · Wider ranges cover beginners but often disappear

2027-01-01 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json)

**Withhold the ranges.** They covered 41 of 45 ratings below 800,
up from 20 with [E357](../E357-strength-ranges/RESULT.md). A simpler
range around H also covered 41. The new ranges averaged 849 points
wide after rounding. The 800-point width limit would leave them
visible in just 30.6% of the weighted general sample. At 1400–1799
the new method would show 246 ranges among 750 players. The old
approach showed 719.

## Comparing the same June players

B, the three-game mean of E315 direct, remains unchanged and is
inside every range. H uses the E321 plain model trained on triples.
Pooled H uses one allowance for errors around H. Inversion tests
every possible rating against its own band's error allowance and
fills gaps. E357 used the disagreement among models to estimate
bounds locally. Comparing to pooled H isolates what inversion adds.

Coverage means the recorded rating before game one fell inside
the range. Results use June design weights. Raw includes every
attempt before rounding. Displayed coverage uses only attempts
meeting the width limit after rounding outwards. Shown counts
are unweighted people, mean width includes withheld ranges.

| Group | E357 raw | Pooled H raw | Inverted raw | Inverted displayed | Shown / players | Mean width |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| General | 89.9% | 89.9% | 90.6% | 88.9% | 792 / 2,317 | 849 |
| Below 800 | 44.4% | 91.1% | 91.1% | 93.1% | 29 / 45 | 812 |
| 800–999 | 68.9% | 90.1% | 90.7% | 87.7% | 155 / 322 | 831 |
| 1000–1399 | 92.1% | 93.3% | 90.9% | 95.1% | 326 / 750 | 832 |
| 1400–1799 | 95.5% | 89.3% | 90.4% | 88.6% | 246 / 750 | 843 |
| 1800–1999 | 91.0% | 91.7% | 90.6% | 62.1% | 29 / 266 | 877 |
| 2000–2499 | 71.2% | 79.3% | 90.8% | 0% | 7 / 184 | 895 |

At 2000–2499 all seven displayed ranges missed. That group is too
small for a reliable estimate. It shows why checking all attempts
alone is insufficient. Every required group failed at least one
numerical check. Below 800 and in both bands above 1799 the
display sample was also below the 100-person minimum.

## What made these ranges so broad?

In 455 histories the accepted ratings had a gap. Filling gaps added
7.74 points averaged over all 2,317 sampled players. Extending to
include B added just 0.26 points on average (26 histories). Neither
explains most of the excess. The 90% error allowances themselves
reached 355–471 points below 800 and 451–485 above 1999 across
the five folds. An allowance can affect both endpoints.

Charging one unit per point of width and 20 per point outside
the raw range, the cost below 2000 increased by 189.07 against
E357 [159.91, 220.55] and 42.85 against pooled H. Relative to E357
the cost fell by 1,059.74 below 800 and 204.19 at 800–999 but rose
by 106.03 at 1000–1399 and 289.27 at 1400–1799. These are interval
score units. The point estimate never moved.

Two one-CPU exports at `04d8d996` took 21.58 and 21.04 seconds.
Both reproduced the E357 controls, five synthetic checks, paired
receipts and aggregate SHA-256 starting `966dc16e`. The 5,000
paired draws keep predictions and band sizes fixed. Prior June
exploration, correlated folds and selective display limit inference.
No engine searches or new players, no change to production.
