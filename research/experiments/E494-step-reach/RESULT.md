# E494 · New partial reductions help beginners and hurt upper intermediates

2027-01-02 · [Plan](plan.md) · [Aggregates](train-results.json) · D025 June fit

**Reject the restricted rule.** Allowing shorter reductions only
where E418 already switched improved both intermediate means versus
E418. It lost too much at 800–999 and still trailed rank in both
intermediate groups. Of the 78 newly introduced partial reductions
at 800–999, 76 helped. At 1400–1799 all 87 hurt. No production changes.

## Who should receive a reduction?

The [step model](../E493-step-benefit/RESULT.md) predicts how far
to move down from E414 rank R toward E321 history H. The original
E418 switch uses R or H. B averages the three E315 game estimates.
Evaluate exact rating before game three over 10,000 general June
histories. All groups refer to actual rating, used only for evaluation.

The primary rule accepts cancellations and partial steps for
previously switched players while keeping R for everyone else.
This is mask 3 in the plan. Positive gains below are points saved
in mean absolute error. Beginner columns compare with B, requiring
87.63 and 67.47 displayed points. Intermediate columns compare with
R, requiring no losses. Further cuts begin at or below target on R.

| Timed display | Below 800 | 800–999 | 1000–1399 | 1400–1799 | Overall error | Further cuts |
|---|---:|---:|---:|---:|---:|---:|
| Original switch | 146.70 | 71.23 | −6.35 | −2.01 | 174.22 | 200 |
| Step model | 151.46 | 79.94 | −4.82 | −2.17 | 173.48 | 434 |
| Restricted steps | 130.83 | 61.63 | −3.75 | −0.85 | 173.42 | 178 |

Against the original switch, restricting steps saved 0.80 [0.45,
1.17] overall, 2.61 [1.73, 3.53] at 1000–1399 and 1.16 [0.79,
1.58] at 1400–1799. It cost 15.87 [4.76, 30.16] below 800 and
9.61 [5.66, 13.97] at 800–999. Intervals use 5,000 paired player
draws within bands with forecasts held fixed. The 63 below 800
are short of the 100-player floor. Raw gains at 800–999 were 63.02
versus 68.73 required. Raw intermediate losses were 3.86 and 0.86.
The restricted display retained 1,734 further cuts from B, including
the 1,654 inherited from R. It cannot repair these earlier mistakes.

## Four changes from the original switch

Each cell gives the number affected and contribution to mean
displayed error improvement across the entire band. Positive means
better than the original switch. Components add before rounding.

| Timed action | Below 800 | 800–999 | 1000–1399 | 1400–1799 | All players |
|---|---:|---:|---:|---:|---:|
| Shorten original | 9 / −15.87 | 73 / −8.64 | 178 / +3.08 | 24 / +0.68 | 285 / +0.77 |
| Cancel original | 0 / 0 | 3 / −0.96 | 37 / −0.47 | 20 / +0.48 | 62 / +0.04 |
| New partial | 9 / +17.46 | 78 / +16.83 | 399 / −0.55 | 87 / −1.29 | 573 / +0.03 |
| New full | 2 / +3.17 | 8 / +1.49 | 20 / −0.52 | 2 / −0.04 | 32 / −0.09 |

Of the 78 new partial reductions at 800–999, 76 helped, one hurt
and one tied. At 1000–1399, 208 helped, 189 hurt and two tied.
The losses cost more than the gains saved. At 1400–1799 every new
partial reduction started at or below target. The two new full
reductions there both hurt too. Across all players the 573 partial
and 32 full additions introduced 237 and 19 further cuts respectively.
Canceling original switches removed 22. Shortening retained all 97
affected further cuts, reducing their magnitude. Thus 200 − 22 +
237 + 19 = 434.

The plain model showed similar results. Of 84 new partial reductions
at 800–999, 82 helped and two hurt. All 96 at 1400–1799 hurt.
Restricting plain steps saved 1.15 [0.71, 1.56] overall versus the
plain original. It saved 52.33 at 800–999 versus B and lost 4.28
and 1.13 in the intermediate groups versus R. Further cuts from
plain R fell from 224 to 193, compared with 483 under all steps.

## Limits and next step

Of 16 combinations, 12 timed and eight plain preserved beginner
means on both scales. Twelve timed and four plain also passed the
remaining E418 average requirements against B. None of those
preserved both intermediate means against R. The masks cover four
whole classes of changes. This finding does not rule out using
additional evidence for a particular player. No rule was selected
from these comparisons.

Focus on new partial reductions. Test whether a costly immediate
recapture when Stockfish preferred another response adds information
beyond existing forecasts, total errors and opportunities. Require
adequate support and a matched comparison before fitting. Use
only legal moves and existing searches. Keep actual ratings out
of the scoring inputs and report each intermediate band separately.

## Verification

Frozen source `c46deed981672bb38bebf58f682e51bfd9efcad8`, run
`1ecd544039984f0aaf6756f42bef5bb6`. [Main](train.json) and
[replay](train-replay.json) reproduced the E493 decisions and
aggregates before measuring changes. They used 78.351 and 78.006
seconds on one logical CPU. [Receipts](train-receipt.json),
results and normalized records matched. The four JSON files total
240,507 bytes. All 710 tests and source and engine checks passed.
No protocol deviations, July inputs or new engine work.
