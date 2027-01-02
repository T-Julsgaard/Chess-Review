# E417 · Targeting the beginner range protects averages but misses 800–999

2027-01-02 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json)

**Keep the rule out of scoring.** The timed hybrid beat the
three-game research baseline in both intermediate bands and cleared
the target below 800. At 800–999 it saved only 35.29 of the 67.47
required. It lowered 1,671 already-low or tied displays. The gain
below 800 is imprecise with only 63 players in that band.

## Which estimate to use

Start with B, the three-game mean of E315. Use H, the E321 plain
history forecast, when it displays below 1000 and both H and the
E414 plain rank estimate are strictly below B before rounding.
The timed rule also requires the E414 pace estimate below B.
Otherwise the restricted rule retains B and the hybrid uses the
corresponding rank estimate. Neither uses recorded rating for
selection. We compare to each player's exact rating before game
three in 10,000 general June histories.

Positive numbers are points of displayed mean absolute error saved
versus B. Limits use paired player draws holding forecasts fixed.
The last column isolates what switching away from E414 pace adds.

| Rating | Plain restricted | Plain hybrid | Timed restricted | Timed hybrid [95% limits] | Timed hybrid vs E414 pace [95% limits] |
|---|---:|---:|---:|---:|---:|
| Below 800 | +102.25 | +89.56 | +98.29 | +94.32 [58.73, 128.86] | +68.13 [46.44, 90.48] |
| 800–999 | +34.09 | +30.31 | +31.10 | +35.29 [24.58, 46.19] | +16.66 [11.07, 22.47] |
| 1000–1399 | −7.64 | +0.93 | −6.41 | +5.13 [2.16, 8.08] | −6.67 [−8.08, −5.35] |
| 1400–1799 | −1.20 | +6.49 | −0.79 | +9.75 [7.67, 11.83] | −0.64 [−1.06, −0.27] |
| All | −0.85 | +6.76 | −0.46 | +9.82 [8.37, 11.26] | −1.19 [−1.69, −0.70] |

The timed hybrid also gained 7.82 at 1800–1999 and 12.00 at
2000–2499 versus B. Before rounding its first four gains were
95.11, 36.35, 5.24 and 9.54. Both hybrid rules met the intermediate
mean conditions on both scales. Both gave up some of E414's
intermediate benefit. Neither retained enough at 800–999.

## Who gets the larger change?

The timed switch selected 225 people. All 225 received a lower
display than both B and E414 pace. Just 93 were beginners. Of the
other 132, 120 were at 1000–1399, 11 at 1400–1799 and one at
1800–1999. Compared directly with B, the switch alone worsened
104 of the 120 and all 12 higher-rated players.

| Rating | Selected / people | Worse vs B on selected | At least 100 worse vs B on selected | Lowered already-low E414 display |
|---|---:|---:|---:|---:|
| Below 800 | 26 / 63 | 0 | 0 | 0 |
| 800–999 | 67 / 363 | 8 | 2 | 1 |
| 1000–1399 | 120 / 2,902 | 104 | 88 | 77 |
| 1400–1799 | 11 / 4,118 | 11 | 11 | 11 |
| 1800–1999 | 1 / 1,496 | 1 | 1 | 1 |
| 2000–2499 | 0 / 1,058 | 0 | 0 | 0 |
| All | 225 / 10,000 | 124 | 102 | 90 |

Relative to B, E414 pace made 1,654 further cuts. The timed hybrid
introduced 17 more and resolved none. Relative to the E414 estimate
itself, the switch lowered 90 estimates at or below target. Those
are distinct comparisons. In all, 959 timed hybrid errors rose by
at least 100 versus B, up from 870. Gross harm rose from 20.48 to
22.53, averaging adverse changes alone over all players. At 1000–1399
that cost was 27.09. The plain hybrid lowered 1,696 displays at or
below target, with 897 severe losses across all directions.

## How much room is left?

Allow an oracle to pick anywhere between B, plain and pace, with H
available only on the indicated rows. Even this generous choice
under timed agreement reaches just 65.55 at 800–999 on the display
and 68.56 before rounding, short of 67.47 and 68.73. Plain agreement
allows 69.11 and 72.36. Allowing H whenever it displays below 1000,
regardless of agreement, raises these bounds to 102.66 and 107.65.
This suggests evaluating a learned decision about H, including people
missed by the rank agreement test. Do not select a new threshold
from these results. Future comparisons should charge the extra harm
relative to E414 as well as the original baseline.

## Verification

Two clean exports of `a86b5a45` reproduced E415 and E416 before
computing the new results. Receipts, input and result hashes matched.
Five synthetic tests passed per export. Times were 34.92 and 34.93
seconds on one logical CPU. Four JSON files total 156,185 bytes.
[Rerun](plan.md#reproduction) with the verified E415 cache. The
5,000-draw limits omit refitting and repeated development on June.
No training, July evaluation, engine work or production changes.
