# E465 · More training pairs changed six net points of Peers agreement

2027-01-02 · [Plan](plan.md) · [Results and coefficients](train-results.json)
· D025 June development · Hold both refits

Increasing training from 4099 to 7477 pairs from the same 4099
players gave pooled Peers 31 better and 19 worse comparisons versus
[E462](../E462-pooled-ranks/RESULT.md). With half credit for ties
the net gain was six points in 5177 comparisons, or 0.12 percentage
points. The account-free percentile gained 4.5 points, or 0.09
percentage points. Neither passed. Keep the existing research
references. Do not spend another fit on changing pair weights alone.

## Same games, more training contrasts

Only the training objective changed. Each player had unit total
weight across all their qualifying pairs. The held-player splits,
RMS baseline, scoring and evaluation comparisons were unchanged.
Chosen uses E324's largest gap. Expanded averages eligible pairs
within each player. Remaining omits the chosen pair and therefore
only covers players with multiple comparisons.

| Comparison | Players | RMS | E462 | Refit |
|---|---:|---:|---:|---:|
| Peers chosen | 5177 | 65.08% | 66.80% | 66.91% |
| Peers expanded | 5177 | 62.90% | 64.48% | 64.61% |
| Peers remaining | 3898 | 60.34% | 61.65% | 61.86% |
| Percentile chosen | 5177 | 65.29% | 67.14% | 67.23% |
| Percentile expanded | 5177 | 63.02% | 64.84% | 64.93% |
| Percentile remaining | 3898 | 60.35% | 61.96% | 62.03% |

Differences are computed before rounding the percentages in the table.
Ten strict E462 Peers wins and eight percentile wins became ties.
No previous strict win became a strict loss. Neither display reversed
a comparison both new endpoint displays got right. The learned curve
still assigned most of its normalized penalty range to quality deficits
above 80. The last segment rose from 92.55% to 93.51% in the full
fit and increased in every held-player fit. This measures the shape of
the curve, not the share of penalties in actual games.

## Beginner and intermediate checks

Percentage point changes versus RMS. The interval column uses the
chosen Peers comparisons. Expanded comparisons retain the same
players. Intervals use 5000 whole-player draws, conditional on the
fit. No intervals below 40 or for degenerate limits. These are
repeated June development checks.

| Group | Players | Peers chosen (95%) | Peers expanded | Percentile chosen |
|---|---:|---:|---:|---:|
| Calibration below 800 | 38 | 0 | +1.97 | −3.95 |
| General fit below 800 | 48 | −3.13 (−9.38 to +3.13) | −2.43 | 0 |
| Extra below 800 | 61 | −1.64 (−9.02 to +5.74) | −0.14 | +1.64 |
| Calibration 800–999 | 232 | +3.02 (0 to +6.25) | +2.66 | +2.59 |
| General fit 800–999 | 255 | +2.75 (+0.39 to +5.29) | +2.12 | +0.20 |
| Extra 800–999 | 260 | +3.65 (+1.15 to +6.15) | +3.27 | +2.88 |
| Calibration 1000–1399 | 459 | +1.96 (−0.11 to +4.03) | +1.31 | +1.96 |
| General fit 1000–1399 | 1759 | +2.39 (+1.34 to +3.38) | +2.39 | +2.13 |
| Calibration 1400–1799 | 349 | +3.30 (+0.86 to +5.73) | +2.44 | +2.15 |
| General fit 1400–1799 | 2037 | +0.98 (0 to +1.99) | +1.04 | +2.04 |

The Peers change at 800–999 versus E462 was +0.22 in calibration
(−0.43 to +1.08) and zero in general fit (−0.59 to +0.59).
The calibration lower limit against RMS was exactly zero. The
below-800 general fit deficit remained. In the 64 incomplete
1400–1799 calibration pairs, Peers still lost 1.56 points versus
RMS (−7.81 to +4.69) and the percentile lost 3.13 (−9.38 to +3.13).
These estimates do not establish population harm. The same 64
players gained 0.78 points for Peers on the expanded view. Applying
the incompleteness filter directly to every qualifying pair admitted
78 players and gave +3.21 (−1.92 to +8.97). The latter two analyses
cannot replace the original comparison.

The percentile turned the general fit 800–999 change from −0.20 to
+0.20, but lost 0.22 against E462 in calibration. It failed the
incomplete 800–999 general fit check and kept the below-800
calibration decline. This percentile cannot predict a player's Elo.

## Displays and verification

Across 28,050 general games Peers rose on 514 and fell on 464 versus
E462. Rounded account matches were 2048 versus 2036 under E462 and
2075 for RMS. In the two beginner bands combined they were 165 versus
160 and 151. Identical Peers estimates in all three games affected
71 players versus 74 and 82. The percentile rose on 3874 games and
fell on 3446. Three flat histories versus two for RMS missed its check.

Freeze `98144845e31036f523a363dd3c32b03b7ea4f997`, ignored run
`9e5e13452237463bbce742b69e0c11b5`. [Main](train.json) and
[replay](train-replay.json) took 147.975 and 147.932 seconds on one
logical processor. [Receipt](train-receipt.json), results, normalized
records and E452–454, E460, E462 and E464 aggregate hashes matched.
All six selected-only fits reproduced E454 coefficients, objective
and convergence statistics. All E462 control scores reproduced before
substitution in each fold. The new fits converged in 490–590 steps.
Four tracked JSON files total 405,763 bytes. No new searches,
later-month data, deviations or runtime edits.

Next distinguish robust tactical events from vulnerable proxy
labels. Preserve the full original comparison and measure how often
a single extra or missing adverse decision could change eligibility
or order, including exceptional pairs and the protected intermediate
cohorts. Test the scoring evidence against actual mate or material
events separately before considering a different loss target.
