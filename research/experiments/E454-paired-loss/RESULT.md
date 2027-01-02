# E454 · Better average order, incomplete protection

2027-01-02 · [Plan](plan.md) · [Results and coefficients](train-results.json)
· D025 June development · Neither candidate passes

The learned curve improves the overall tactical order in both
displays. The 800–999 intervals do not establish an improvement.
Peers also loses ground below 800. Both displays lose ground on
incomplete 1400–1799 calibration pairs. Keep RMS as the reference.
No deployment or independent test of the new curve.

## Pairs by starting rating

One contrast per player. Each cell gives the percentage of cleaner
games placed first with half credit for ties. Both comparisons start
with the same RMS formula. Peers uses the recorded rating. The
percentile uses only move evidence and a general reference. It is
a research aid for Moves only, with no Elo interpretation.

| Sample | Pairs | RMS Peers → learned | Δ points (95%) | RMS percentile → learned | Δ points (95%) |
|---|---:|---:|---:|---:|---:|
| Calibration below 800 | 38 | 64.47 → 63.16 | −1.32 | 64.47 → 64.47 | 0.00 |
| General fit below 800 | 48 | 59.38 → 57.29 | −2.08 (−10.42 to +6.25) | 57.29 → 59.38 | +2.08 (−8.33 to +12.50) |
| Extra below 800 | 61 | 63.11 → 59.02 | −4.10 (−13.93 to +5.74) | 58.20 → 60.66 | +2.46 (−9.02 to +14.75) |
| Calibration 800–999 | 232 | 70.47 → 72.84 | +2.37 (−1.72 to +6.68) | 70.04 → 73.28 | +3.23 (−1.72 to +8.19) |
| General fit 800–999 | 255 | 69.22 → 71.37 | +2.16 (−0.78 to +5.29) | 70.78 → 70.78 | 0.00 (−3.92 to +3.92) |
| Extra 800–999 | 260 | 63.46 → 67.50 | +4.04 (+0.77 to +7.50) | 64.42 → 68.85 | +4.42 (+0.38 to +8.65) |
| Calibration 1000–1399 | 459 | 68.08 → 71.02 | +2.94 (+0.11 to +5.77) | 68.52 → 71.46 | +2.94 (−0.22 to +6.32) |
| General fit 1000–1399 | 1,759 | 64.21 → 66.83 | +2.62 (+1.14 to +4.06) | 64.89 → 66.86 | +1.96 (+0.20 to +3.61) |
| Calibration 1400–1799 | 349 | 62.89 → 67.48 | +4.58 (+1.29 to +7.88) | 63.18 → 67.05 | +3.87 (0 to +7.88) |
| General fit 1400–1799 | 2,037 | 64.53 → 66.59 | +2.06 (+0.61 to +3.49) | 64.24 → 67.43 | +3.19 (+1.52 to +4.81) |

No interval below 40 players. The intervals condition on the fitted
curves. Extra beginners cannot rescue the two general comparisons.
Incomplete means that E377 abstained on at least one game. In these
pairs at 1400–1799 in calibration, Peers lost 2.34 points and the
percentile lost 1.56. In general fit at 800–999 the percentile lost
2.00 points on incomplete pairs. No score was missing.

## Descriptive totals and risk

Totals include extra beginners and are not estimates of prevalence.
Training uses material events. The mate comparison uses separate
labels but can involve the same games. Grid widths differ across
methods. Moves only and Direct are unchanged benchmarks.

| Selection | Pairs | Current Peers | RMS Peers | Learned Peers | Current Moves only | Direct | RMS percentile | Learned percentile |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| All | 5,498 | 58.79 | 64.98 | 67.43 | 65.39 | 65.96 | 65.17 | 67.86 |
| Exceptional | 1,034 | 60.74 | 69.29 | 72.82 | 73.26 | 74.81 | 69.44 | 72.49 |
| Mate | 1,386 | 56.82 | 66.49 | 68.65 | 66.20 | 57.40 | 67.53 | 69.70 |
| Early loss on cleaner only | 506 | 43.97 | 40.61 | 34.68 | 24.51 | 47.04 | 41.01 | 35.97 |
| Early loss on worse only | 1,110 | 66.35 | 80.50 | 86.80 | 90.36 | 80.77 | 81.08 | 87.61 |

Peers gained 467 strict wins over RMS and lost 324, including 149
reversals. The percentile gained 456 and lost 311, with 281 reversals.
The full curve learned from 4,099 general pairs puts about 92.6% of
its normalized pre-square-root penalty range in the segment above
80 quality points of deficit. RMS allocates 36%. This describes the
function, not the share contributed by actual moves.

Replacing the largest positive-weight quality deficit with perfect
evidence raised continuous quality on all 29,385 games, with 27,096
visible Peers increases and 28,349 percentile increases. None fell.
Across all three games, identical Peers displays rose from 84 to 104
players out of 9,795. Identical percentiles fell from four to three.
The fixed-board substitution cannot establish behavior after a real
alternative continuation.

## Reproduction and follow-up

Freeze `e691dd32310c04be2dd0a8d5608ad215cdc0c7ca`, ignored run
`cb817db12f3645bebcfd5c9d6fe62b82`. [Main](train.json) and
[replay](train-replay.json) took 53.353 and 53.943 seconds on one
logical processor. [Receipt](train-receipt.json), normalized records
and results matched. Four tracked JSON files total 283,874 bytes.
All six fits converged in 470–660 steps. E452 and E453 aggregate
hashes reproduced from the paired caches. No changes to the protocol,
engine, shipped analysis, accuracy or strength estimates.

Next measure actual single-decision contributions and identify where
the two displays disagree on gains, especially below 800. Separate
the effects of the curve, account changes and display rounding before
considering any limit on single-move influence.
