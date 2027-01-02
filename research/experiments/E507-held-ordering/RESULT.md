# E507 · Separate reference votes worsened safety predictions in all five folds

2027-01-02 · [Plan](plan.md) · [Aggregates](train-results.json) · D025 June fit

**Reject the vote adjustment.** The promising hindsight ordering
from [E506](../E506-group-sparsity/RESULT.md) did not translate into
better predictions with this rule. Timed Brier loss rose by 0.00393
[0.00143, 0.00666] over [E503](../E503-first-step-safety/RESULT.md).
Plain loss rose 0.00647 [0.00351, 0.00942]. Both worsened in all
five outer folds. Knowing which references were safe did no better
than using their positions with the group safety rate.

## What was held out?

Use all eligible players among the same 10,000 general June histories.
Compare a first 50-point displayed decrease from E414 rank R with the
exact blitz rating before game three. Safety requires no low start,
rounded tie or worsening on either scale. Exclude both reference
and query players from the common model fit. Inside each outer fold,
hold out a second partition for each query, keeping whole E404 cells
together. Only the remaining partitions of that same fold can supply
reference labels. Players rotate roles. This uses about 16% of the
population as the potential reference pool per query.

Compare within displayed R, base, increment and clock support. A safe
reference at or below all the player's E505 coordinates supports the
cut. An unsafe reference at or above them warns against it. Start
from E503 with weight eight. No vote leaves the score unchanged.
The geometry control uses the same favorable and unfavorable counts
with expected labels from the group rate.

| Coverage | Timed | Plain |
|---|---:|---:|
| Eligible | 3,519 | 3,566 |
| No matching group | 254 | 325 |
| Matching group but no comparable person | 1,211 | 876 |
| At least one comparable person | 2,054 | 2,365 |
| At least one vote | 1,450 | 1,764 |
| Both support and warning | 39 | 126 |
| Votes below 800 | 6 / 58 | 14 / 61 |
| Votes at 800–999 | 98 / 316 | 148 / 323 |

## Forecast and action checks

Lower Brier loss is better. Match each control to the vote rule's
count of scores above two thirds within outer fold, query part and
clock support. The controls' counts therefore differ from E503's
original fixed threshold. Gains are points saved against R per
eligible player, including holds.

| Timed predictor | Brier | Unsafe / 247 | Display worsened | Further cuts | Display / raw gain |
|---|---:|---:|---:|---:|---:|
| E503 | 0.240152 | 87 | 85 | 74 | 1.111 / 1.090 |
| Reference group rate | 0.259509 | 133 | 132 | 120 | −0.211 / −0.237 |
| Group rate blended with E503 | 0.246640 | 115 | 112 | 97 | 0.331 / 0.336 |
| Geometry control | 0.243528 | 101 | 97 | 82 | 0.793 / 0.681 |
| Reference votes | 0.244084 | 103 | 100 | 85 | 0.717 / 0.613 |

| Timed band | Votes selected | Unsafe | Vote display gain | Matched E503 display gain |
|---|---:|---:|---:|---:|
| Below 800 | 21 | 0 | 18.103 | 29.310 |
| 800–999 | 61 | 5 | 8.335 | 12.095 |
| 1000–1399 | 128 | 61 | 0.392 | −0.464 |
| 1400–1799 | 33 | 33 | −1.380 | −0.628 |

The timed rule lowered 32 already-low or equal displays at 1400–1799.
Of all 247 changes, 61 lacked comparisons and used the E503 score.
Versus E503 the displayed gain difference was −0.394 [−0.821, 0.023].
Versus random allocation at the same count within the finer groups,
the difference was +0.191 [−0.090, 0.487]. The geometry control had
0.00056 lower Brier loss [−0.00040, 0.00151]. Intervals resample
whole outer-fold by reference group clusters 5,000 times, conditional
on fixed fits and references. No independent month was evaluated.

Plain at 259 changes had 118 unsafe versus 97 for matched E503,
113 worsened displays versus 94, and a displayed gain of 0.499
versus 0.977. In the 1400–1799 group 51 of 52 selections worsened.

## Next and reproduction

Determine whether the remaining directional information helps at
all after E503, independent of the arbitrary strength of the vote.
Use a conditional comparison against geometry and a bound on the
best possible calibrated blend. Require evidence before adding a
reference table or predicting larger steps.

[Main](train.json) and [replay](train-replay.json) reproduced
the E506 aggregate, E503 prediction losses and safety counts.
Frozen revision `c8f0c61ab0907664bbf7dce62337c6069191f3e0`, run
`821dd48cc8384ef299119b39545b0f83`. One logical CPU for
72.299 and 72.372 seconds. [Receipts](train-receipt.json), results
and normalized records matched. The four JSON files total 183,638
bytes. All 795 tests and source and engine checks passed. No
deviations, production edits, engine calculations or July access.
