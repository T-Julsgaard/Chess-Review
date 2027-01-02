# E456 · Relative performance changes few rankings

2027-01-02 · [Plan](plan.md) · [Results and controls](train-results.json)
· D025 June development · Neither signed display passes

A signed 50-point difference from the recorded rating adds 0.09
percentage points with RMS and 0.37 with the learned curve across
5,498 selected pairs. This combines separate June groups including
extra beginners. In both general 800–999 samples the paired intervals
include zero. Both curves fail intermediate protection in both samples.
Keep absolute Peers as the reference. No new display is authorized.

## Agreement relative to each curve's existing display

The E324 tactical audit selects at most one pair per player. Credit
a point for placing the cleaner game higher and half for a tie.
Compare the existing absolute estimate with the signed difference
from the exact pregame rating rounded once, using the same formula
for both games. Below 40 players withhold intervals.

| Sample | Pairs | RMS absolute → signed | Δ points (95%) | Learned absolute → signed | Δ points (95%) |
|---|---:|---:|---:|---:|---:|
| Calibration below 800 | 38 | 64.47 → 64.47 | 0.00 | 63.16 → 59.21 | −3.95 |
| General fit below 800 | 48 | 59.38 → 61.46 | +2.08 (−2.08 to +6.25) | 57.29 → 59.38 | +2.08 (−3.13 to +8.33) |
| Extra below 800 | 61 | 63.11 → 59.84 | −3.28 (−7.38 to 0.00) | 59.02 → 61.48 | +2.46 (−1.64 to +6.56) |
| Calibration 800–999 | 232 | 70.47 → 70.47 | 0.00 (−2.16 to +1.94) | 72.84 → 73.92 | +1.08 (−1.08 to +3.45) |
| General fit 800–999 | 255 | 69.22 → 68.63 | −0.59 (−2.75 to +1.37) | 71.37 → 71.96 | +0.59 (−0.98 to +2.16) |
| Extra 800–999 | 260 | 63.46 → 64.62 | +1.15 (−0.58 to +2.88) | 67.50 → 69.81 | +2.31 (+0.38 to +4.42) |
| Calibration 1000–1399 | 459 | 68.08 → 67.54 | −0.54 (−1.96 to +0.87) | 71.02 → 70.59 | −0.44 (−1.85 to +0.98) |
| General fit 1000–1399 | 1,759 | 64.21 → 64.84 | +0.63 (−0.06 to +1.31) | 66.83 → 67.00 | +0.17 (−0.48 to +0.82) |
| Calibration 1400–1799 | 349 | 62.89 → 63.32 | +0.43 (−1.29 to +2.15) | 67.48 → 67.19 | −0.29 (−1.86 to +1.29) |
| General fit 1400–1799 | 2,037 | 64.53 → 64.26 | −0.27 (−0.91 to +0.39) | 66.59 → 67.03 | +0.44 (−0.22 to +1.10) |

With the learned curve, incomplete pairs at 800–999 lost 1.00 point
in general fit. Exceptional pairs at 1000–1399 lost 3.40 and 1.81
points in calibration and general fit. Extra 800–999 players cannot
rescue the registered screen. Neither path lost coverage.

## How a number can appear stuck

| Count | RMS | Learned |
|---|---:|---:|
| Signed zero in 29,385 games | 2,126 | 2,140 |
| Absolute estimate equals rounded account | 2,174 | 2,049 |
| Difference of displayed buckets differs from rounded raw difference | 7,383 | 7,388 |
| Signed zero despite different displayed buckets | 515 | 581 |
| Nonzero despite matching buckets | 563 | 490 |
| Three identical absolute displays in 9,795 histories | 84 | 104 |
| Three identical signed displays | 83 | 95 |
| Three identical whole peer percentiles | 5 | 6 |

The two ways of subtracting disagree in about a quarter of games.
Any future display must define its baseline and rounding explicitly.
A percentile moves more often, yet the learned whole peer percentile
achieved 67.81% agreement against 67.80% signed and 67.43% absolute.
RMS absolute ties split into 102 correct resolutions, 81 wrong and
282 still tied with the signed display. Learned ties split into 110,
77 and 262. Learned signed gained 131 strict wins and lost 105,
including 12 reversals. These samples cannot diagnose a browser
cache issue or a specific bot game. Current Moves only and Direct
remain unchanged comparison columns.

## Chronology

In 19,590 adjacent sampled transitions the next observed pregame
rating rose after 7,872 of 9,730 wins and fell after 7,126 of
9,011 losses. Other games may intervene. In 2,255 selected pairs
where the cleaner game started at a higher rating, learned agreement
fell from 63.37% to 60.93% on signed display. In 2,987 with the
opposite ordering it rose from 69.84% to 72.38%. The 256 equal
anchors moved from 75.20% to 74.80% due to different rounding
boundaries. On 2,539 same-outcome pairs the learned gain was only
0.06 points. These are associations and depend on conditioning.

## Verification and next action

Freeze `19c87eecbe9e837b07b0fbaf0508787e0e7a28e2`, ignored run
`1b131eb31fbe45e393b45c4ceb58386d`. [Main](train.json) and
[replay](train-replay.json) took 61.320 and 61.013 seconds on one
logical processor. [Receipt](train-receipt.json), normalized records
and results matched. Four tracked JSON files total 419,739 bytes.
Earlier E452–454 aggregate hashes reproduced. No new searches or
production changes.

Next check where agreeing performance signals can distinguish games
with tied absolute ratings without changing any existing strict
ranking. Measure how often consensus is wrong, withhold judgment
on disagreement and retain both intermediate bands separately.
