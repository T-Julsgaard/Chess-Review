# E466 · One label can change eligibility more often than order

2027-01-02 · [Plan](plan.md) · [Results and checks](train-results.json)
· D025 June development · Benchmark sensitivity, no scoring change

In 3289 of 5177 selected comparisons (63.5%), a single hypothetical
change to an adverse-move count could reduce the gap below the
required five percentage points. Only 394 (7.6%) could reverse the
order. These are counts of possible changes, not estimates of actual
labeling errors. The model gains appeared on both vulnerable and
robust comparisons. The weak below-800 evidence remains unresolved.

## What changes under a single event edit?

Hold every score, position and move count fixed. Add or remove one
adverse label in one of the three games, where the count permits.
Each history counts once per possible consequence. Counts overlap.

| Consequence | Histories |
|---|---:|
| Make an initially ineligible player eligible | 3424 of 4173 |
| Remove all qualifying comparisons for an eligible player | 2917 of 5177 |
| Original ordered gap can fail | 3289 of 5177 |
| Original games can tie on the tactical rate | 962 of 5177 |
| Original games can reverse tactical order | 394 of 5177 |
| Another ordered pair can be selected | 4285 of 5177 |
| Editing the third game alone can change the choice | 2527 of 5177 |
| Original ordered pair always selected | 489 of 5177 |

The original gap survived in all 969 exceptional comparisons. Each
could lose the exceptional designation because even one adverse
event in a previously clean game breaks the zero-event requirement.
Only 285 kept exactly the same ordered pair under every edit. A
robust ordered gap and a robust exceptional designation are different.

## Same scores, different evidence

One pair per contributing player, half credit for a tie, two general
samples combined without extra beginners. Peers compares with the
recorded rating. The percentile uses no account. The two pooled
columns use E462. Rows overlap and do not provide independent
replication.

| Criterion | Players | Current SF19 Peers | RMS Peers | Pooled Peers | RMS percentile | Pooled percentile |
|---|---:|---:|---:|---:|---:|---:|
| Original | 5177 | 58.89% | 65.08% | 66.80% | 65.29% | 67.14% |
| Original gap robust | 1888 | 60.88% | 69.94% | 71.53% | 69.94% | 71.24% |
| Original gap vulnerable | 3289 | 57.74% | 62.28% | 64.08% | 62.62% | 64.79% |
| Original selection stable | 489 | 60.74% | 70.35% | 71.98% | 68.92% | 71.37% |
| Gap holds on realized drops alone in worse game | 1594 | 63.93% | 70.04% | 72.74% | 70.92% | 73.53% |
| Delivered mate vs missed or offered mate | 1279 | 56.84% | 66.42% | 68.14% | 67.51% | 69.19% |
| Zero adverse vs realized material drop | 4420 | 55.08% | 65.61% | 67.88% | 66.30% | 68.50% |

Pooled Peers gained 1.59 percentage points over RMS on robust
ordered gaps (95% interval +0.58 to +2.54), 1.79 on vulnerable
gaps (+1.02 to +2.57), 1.72 on mate comparisons (+0.43 to +3.01)
and 2.27 on material (+1.65 to +2.92). On stable selections the
interval spanned zero (−0.20 to +3.48). Intervals are descriptive,
conditional on fitted scores across repeated June checks.

The material check uses the first qualifying pair regardless of
result. It includes 1339 players without an original comparison.
Of the 1279 mate comparisons, 518 had no original pair and 513
changed one game. Only 248 involved
the same two games. The mate and material-rate criteria agreed
on their order in 162 and opposed each other in 86. A player can
miss a clean capture while finishing a game well. Neither criterion
can serve as a complete human judgment.

Current SF19 Moves only scored 66.34% on the mate check versus
57.47% for E315 Direct, a change of −8.87 points (−11.69 to −6.02).
For material the scores were 62.44% and 59.37% (paired change
−3.08, −4.57 to −1.58). These are tests of performance ordering,
not error against account strength. Keep these questions separate.

## Where the protections stand

Pooled Peers versus RMS at 800–999 gained 5.71 and 3.47 points on
70 and 72 mate pairs in calibration and general fit. Material gains
were 2.87 and 2.84 on 157 and 176 pairs. Below 800 there were only
14 and 18 mate comparisons and 16 and 22 material comparisons.
The direction check required at least 40 in each cell. No eligible
band showed a consistent opposite direction on both samples for
either additional criterion. That is a narrow check, not a pass
of the original protections.

Of 64 incomplete 1400–1799 calibration pairs, 17 retained the gap
and 47 could lose it. Pooled Peers changed by −2.94 and −1.06
points respectively versus RMS. Only four pairs always retained
their selection. For the 48 below-800 general fit pairs, the
25 robust and 23 vulnerable changes were −2.00 and −4.35. Neither
original decline disappears just by keeping robust gaps.

## Verification and next action

Freeze `097a6804afc84c406c7964e31e61ed3dd37baa01`, ignored run
`537716aec8584138bc6180362b5c0e38`. [Main](train.json) and
[replay](train-replay.json) took 92.588 and 91.987 seconds on one
logical processor. [Receipt](train-receipt.json), results, normalized
records and E452–454, E460 and E462 aggregate hashes matched. All
original cohort results reproduced. Four tracked JSON files total
881,658 bytes. No new searches, deviations or runtime edits.

Next separate the 86 conflicting mate and material-rate comparisons
from those agreeing on the very same games. Determine whether the
new score favors the mating game when a material count points the
other way. Distinguish a mate instead of taking material from an
earlier adverse decision before making any change to the benchmark.
