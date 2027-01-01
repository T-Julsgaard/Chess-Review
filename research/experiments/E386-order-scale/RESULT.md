# E386 · Most of the average improvement came from changing the scores assigned to ranks

2027-01-01 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json)

**Stop developing this penalty.** Against E315, 3.83 of the 5.20
points saved below 2000 came from a different distribution of
predictions. The contribution from ordering was 1.36 points. Against
the two controls that received the same inputs and a fresh fit,
the ordering contribution was negative. We found no evidence that
the penalty helped distinguish beginners from 1000–1399 players.

## Separating two effects

For each held group, keep the same people, sort the forecasts
and exchange the two lists of numbers while retaining each model's
ordering. This answers two questions. How much does it help to put
the players in a different order? How much does it help to assign
different values to the same ranks? Average the two possible orders
of introducing the changes. The distribution includes location,
width and shape. No actual ratings entered the exchanges.

| Below 2000 vs control | Total gain | Ordering | Distribution | Distribution minus ordering |
| --- | ---: | ---: | ---: | ---: |
| E315 | +5.20 | +1.36 [0.55, 2.15] | +3.83 [2.46, 5.20] | +2.47 [0.90, 4.07] |
| Independent training | +1.33 | −0.48 [−1.00, 0.05] | +1.81 [1.07, 2.53] | +2.30 [1.37, 3.19] |
| Unrelated triples | +1.05 | −0.78 [−1.33, −0.21] | +1.83 [1.08, 2.55] | +2.61 [1.66, 3.53] |

All 10,000 general players entered the exchanges within their
own folds. The table evaluates 8,960 of them. Gains are reductions
in first-game mean absolute error. Components add before rounding.
The 95% limits use 5,000 paired fixed-mix player draws, conditional
on the existing fits, observed players, rankings and score sets.

| Against E315 | People | Total gain | Ordering | Distribution |
| --- | ---: | ---: | ---: | ---: |
| Below 800 | 63 | −176.33 | −1.24 | −175.09 |
| 800–999 | 358 | −135.70 | +1.42 | −137.12 |
| 1000–1399 | 2,903 | −29.47 | +0.91 | −30.38 |
| 1400–1799 | 4,159 | +40.02 | +1.47 | +38.55 |
| All | 10,000 | +4.11 | +1.84 | +2.27 |

## Did it at least separate similar players?

Among pairs of distinct ratings below 2000 within a fold, correct
ordering rose from 69.19% to 69.35%. Of 8,019,202 such comparisons,
263,473 improved and 251,348 worsened. Below 800 versus 1000–1399
it fell from 84.24% to 84.22%. At 800–999 versus 1000–1399 it fell
from 70.86% to 70.81%. Pairs reuse players. These are descriptive
fractions without an independent-pair significance test.

On the displayed grid, assigning E315's sorted values in the new
order lowered 1,694 already-low or tied estimates. Assigning the
new values in E315's order lowered 537 such estimates. The repeated
model lowered 886. All three comparisons use all general players.
Neither swap describes an available scoring method for one person.

## Verification

The two committed exports at `09e06631` took 31.67 and 31.12 seconds.
Both verified the two retained [E383](../E383-repeat-training/RESULT.md)
training archives and reproduced individual forecast digests, the
full E383 aggregate and uncertainty checks before attribution.
Seven synthetic checks passed in each export. No new searches,
training, evaluation panels or extension changes.
