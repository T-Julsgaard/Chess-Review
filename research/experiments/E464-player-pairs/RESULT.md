# E464 · The gain persists overall and weakens on some beginner pairs

2027-01-02 · [Plan](plan.md) · [Results and checks](train-results.json)
· D025 June development · Pair choice affects several subgroup checks

All six formulas improved on RMS overall using either the original
choices or every qualifying comparison. None passed all direction
checks across both general samples under either view. No change to
prior decisions. Other pairs can share one game with the original
comparison and cannot independently validate it.

## Equal weight per player

Of 9350 general histories, 4173 had no eligible pair, 1279 had one,
3500 had two and 398 had three. Each of the 5177 qualifying players
contributed the same total weight, even with multiple pairs.
The E324 comparison was recovered exactly for each. The 3898
players with alternatives supplied 4296 other pairs. Of these, 1401
were tied for the widest gap and 2895 had smaller qualifying gaps.
No missing scores. Extra beginners are outside these totals.

| Display | Chosen 5177 | All 9473 | Chosen on 3898 | Remaining on 3898 |
|---|---:|---:|---:|---:|
| Peers RMS | 65.08% | 62.90% | 65.73% | 60.34% |
| Peers learned | 67.53% | 65.25% | 68.19% | 62.53% |
| Peers half | 66.85% | 64.57% | 67.50% | 61.85% |
| Peers pooled | 66.80% | 64.48% | 67.36% | 61.65% |
| Percentile RMS | 65.29% | 63.02% | 65.96% | 60.35% |
| Percentile learned | 67.90% | 65.70% | 68.59% | 63.15% |
| Percentile half | 67.19% | 64.85% | 67.71% | 61.90% |
| Percentile pooled | 67.14% | 64.84% | 67.65% | 61.96% |

Agreement measures the order of the legal tactical error rates with
half credit for ties. The account-free percentile is a performance
diagnostic. These percentages do not measure error in predicted Elo.
On the alternative pairs tied for the maximum, pooled Peers gained
1.53 percentage points versus RMS. On the smaller gaps it gained
1.19. The pooled percentile gained 2.61 and 1.06 respectively.

## Where the conclusions change

The table shows percentage point changes versus RMS. Keep each
original cohort fixed when adding comparisons. Incomplete means at
least one chosen game lacked E377 support. Other pairs for that
player can be complete.

| Original cohort | Players / pairs | Peers pooled, chosen → all (95% on all) | Percentile pooled, chosen → all |
|---|---:|---:|---:|
| Calibration below 800 | 38 / 76 | 0 → +1.97 | −3.95 → −0.88 |
| General fit below 800 | 48 / 100 | −3.13 → −2.43 (−7.64 to +2.78) | 0 → +0.35 |
| Calibration 800–999 | 232 / 450 | +2.80 → +2.16 (−0.22 to +4.53) | +2.80 → +2.44 |
| General fit 800–999 | 255 / 506 | +2.75 → +2.03 (+0.10 to +3.99) | −0.20 → +0.72 |
| Calibration incomplete 1400–1799 | 64 / 117 | −1.56 → +0.78 (−4.69 to +6.25) | −3.13 → −0.39 |
| General fit incomplete 1400–1799 | 388 / 716 | +0.52 → +0.73 (−1.14 to +2.60) | +0.64 → +0.47 |

For the 188 calibration players at 800–999 with other comparisons,
pooled Peers gained 3.19 points on chosen and 1.33 on remaining
pairs. The paired difference was −1.86 (−5.72 to +1.99). For the
216 analogous general fit players it gained 2.08 and 0.46, with
difference −1.62 (−5.21 to +1.85). Neither rules out no change.
The half blend also gained less on remaining comparisons, with
differences of −2.93 and −2.78 and both intervals crossing zero.

In the 64 incomplete 1400–1799 calibration histories, 49 had another
qualifying comparison. Their pooled Peers effect changed from −4.08
to +2.04 points, a difference of +6.12 (−4.08 to +16.33). Applying
the incompleteness filter to each pair separately included 78
players and gave +2.88. It changed the population. Expanding the
original incomplete 1000–1399 calibration group went the other way,
from +1.12 to −0.25. Below 800 the general fit decline persisted.
No pair selection supports dropping a protection. Intervals are
descriptive over repeated June analyses with fixed trained models.

## Verification and next action

Freeze `628978a5fe52c699806b608b2569c96e54a991c6`, ignored run
`6cccee293bc74f4ebf79b07124e4689c`. [Main](train.json) and
[replay](train-replay.json) took 93.598 and 93.987 seconds on one
logical processor. [Receipt](train-receipt.json), results, normalized
records and E452–454, E460 and E462 aggregate hashes matched. Four
tracked JSON files total 587,559 bytes. No new searches or protocol
changes. No production edits.

Next train the E454 loss curve on all qualifying comparisons with
one total unit of weight per player. Keep E462's pooled scoring,
all original evaluation checks and these expanded diagnostics fixed.
