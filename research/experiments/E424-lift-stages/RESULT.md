# E424 · Most lower intermediate losses came from raises on unchanged rank

2027-01-02 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json) · [Permission](train-receipt.json)

**Stop mixing the existing upward decisions.** In the 1000–1399 band
the timed weighted rule raised 470 estimates previously left at rank.
Of these, 450 became less accurate (95.7%). Requiring support from two
of three games still left 377 losses in 394 raises (95.7%). The
three game estimates share a model. A single high outlier cannot
explain the pattern by itself.

## Which raises hurt?

B averages the three E315 direct forecasts. R is E414 rank. S keeps
R or takes the lower E321 history estimate H according to E418.
The [E423](../E423-joint-restoration/RESULT.md) model could raise
either result toward the higher of R and B. Gains below are reductions
in displayed mean absolute error against the exact rating before game
three. All contributions use the whole band as denominator.

| Rating | Starting at R, worse / raised | Gain there | Starting at H, worse / raised | Gain there | Total gain vs S |
|---|---:|---:|---:|---:|---:|
| 800–999 | 15 / 15 | −2.62 | 46 / 63 | −5.34 | −7.96 |
| 1000–1399 | 450 / 470 | −9.37 | 20 / 126 | +2.35 | −7.03 |
| 1400–1799 | 520 / 1,203 | +1.63 | 0 / 23 | +0.38 | +2.00 |
| All | 1,010 / 2,473 | +2.77 | 75 / 221 | +0.57 | +3.34 |

Only one timed weighted change from H went visibly above R, helping
that player. Capping the final step at R cannot remove the loss.
At 1000–1399 the natural fit also lost on unchanged R (298 worse
out of 316, −5.53) while recovering 5.03 on H. These comparisons
condition on actual ratings for evaluation. An extension cannot use
the true band to choose between actions in Moves only.

## Do two supporting games help?

Keep S unless the median direct forecast exceeds R. This reduced the
timed weighted gain at 1000–1399 relative to S in magnitude only
from −7.03 to −7.00. It prevented 73 losses on unchanged R but
also reduced the contribution of H repairs from 2.35 to 1.03.
Relative to B the resulting gains were 141.94, 65.38, −1.54 and
9.80 across the first four bands. The 800–999 requirement is 67.47.
Further reductions of low displays versus B increased from 528 to
727. The count versus R stayed at 196.

## Can any shared combination work?

Four of 45 timed combinations and zero of 45 plain combinations
passed the mean targets versus B on both scales. None also preserved
both intermediate means against R. The smallest remaining counts
of further displayed cuts across timed variants were 505 against B
and 181 against R, measured separately.

Allowing any shared convex weights on the five unchanged-rank
options and separately on the nine history options still failed.
Even ignoring beginner requirements, the best possible raw gain
at 1000–1399 versus rank was at most **−1.252** timed and **−1.071**
plain, to three decimals. Requiring the 800–999 raw target tightened
the timed upper bound to −3.284 using multiplier 0.25. For 1400–1799
the corresponding timed ceiling fell from +0.518 to −0.009 with
multiplier 0.0625. The latter is a very small sample difference.

Each bound uses supporting planes for raw absolute-error improvement,
with convex weights rechecked directly at every vertex. A synthetic
three-choice example exposed a loose initial bound. Combining planes
and adding trial mixtures brought its lower and upper values to the
same 34.56585, verified with a known feasible mixture and a separate
grid enumeration. The real-data bounds concern these June histories
and stage-wide weights only. Only 63 players were below 800.

## Verification and next action

Two clean exports of `8f1129e7` reproduced E415, E418 and E423,
including alignment of all direct forecasts. Results and receipts
matched. Times were 66.75 and 66.20 seconds on one logical CPU.
Four JSON files total 227,974 bytes. All 231 related tests, source
verification and engine hash checks passed. [Rerun](plan.md#reproduction)
with the existing held caches. No fitting, July use, new engine searches
or production changes.

Next check whether players whose rank stayed unchanged and players
whose rank was replaced have different error distributions at the
same forecast level. Evaluate whether the risk can be separated
using observable scores alone before another full fit. Avoid
conditioning a policy on the true rating group.
