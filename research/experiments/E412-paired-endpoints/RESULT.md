# E412 · Better placement for beginners costs both intermediate groups

2027-01-02 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json)

**Reject this range policy.** Against E410 timing, 73 more of 426
beginners had their recorded rating inside the range. Holding each
person's new width fixed, learning where to place the range accounted
for 27 additional covered beginners compared with neutral placement.
Both beginner bands still missed 85% coverage. More intermediate
ratings were covered overall, but ranges widened and 933 additional
intermediate ranges reached below 1000. Both intermediate groups
lost on the combined cost of width and misses.

## Comparing the same people

Use 10,000 general June histories. Each prediction excludes the entire
held group of matching scores and time control. The new policy learns
a distribution of possible ratings around the E410 forecast, then
prices misses in each band using four inner folds. It tries both
endpoints at once within the 800 width limit. Each range contains
the same rounded E315 three-game average. All 77 unsupported histories
retain the E410 clock-free range. The target is the exact blitz rating
before game three, an imperfect proxy for strength.

| Rating | Covered with E410 timing → proposed | Total | Width with timing → proposed | New / resolved misses | Interval score gain [95% limits] |
|---|---:|---:|---:|---:|---:|
| Below 800 | 27 → 46 | 63 | 635 → 766 | 0 / 19 | +930.00 [645.56, 1211.11] |
| 800–999 | 250 → 304 | 363 | 645 → 761 | 0 / 54 | +114.66 [62.64, 171.76] |
| 1000–1399 | 2,605 → 2,638 | 2,902 | 673 → 742 | 3 / 36 | −56.47 [−61.36, −51.21] |
| 1400–1799 | 3,923 → 3,940 | 4,118 | 682 → 728 | 3 / 20 | −40.89 [−43.43, −38.32] |
| 1800–1999 | 1,328 → 1,342 | 1,496 | 669 → 721 | 0 / 14 | −34.70 [−42.43, −26.43] |
| 2000–2499 | 820 → 919 | 1,058 | 631 → 690 | 0 / 99 | +102.39 [80.33, 125.45] |
| Below 2000 | 8,133 → 8,270 | 8,942 | 675 → 733 | 6 / 143 | −31.76 [−35.60, −27.87] |
| All | 8,953 → 9,189 | 10,000 | 671 → 728 | 6 / 242 | −17.57 [−21.76, −13.29] |

The interval score charges one unit per point of width plus 20 per
point outside. Gains measure cost saved, separate from Elo error.
The three new misses at 1000–1399 were below the range by 86 points
in total. The three at 1400–1799 were above by 95 points in total.
There were 577 and 356 new suggestions below 1000 respectively,
with none resolved. A range extending below 1000 can still include
the recorded rating.

## Separating range width and placement

The neutral policy minimizes expected interval cost without extra
band penalties. Matched uses that same rule at each player's proposed
width. Positive values below favor the proposal.

| Rating | Gain vs clock-free | Gain vs neutral | Gain vs matched width [95% limits] | Matched → proposed covered |
|---|---:|---:|---:|---:|
| Below 800 | +943.49 | +922.06 | +484.13 [327.94, 645.40] | 35 → 46 |
| 800–999 | +111.79 | +90.00 | +67.77 [45.01, 93.17] | 288 → 304 |
| 1000–1399 | −43.69 | −57.55 | −22.72 [−28.13, −17.51] | 2,665 → 2,638 |
| 1400–1799 | −26.06 | −33.81 | −24.75 [−29.42, −20.20] | 4,007 → 3,940 |
| All | −4.66 | −18.68 | −7.78 [−11.25, −4.37] | 9,215 → 9,189 |

At exactly the same widths, 27 additional beginners were covered
while 94 intermediate players lost coverage. The wider ranges hid
that tradeoff against E410. Against clock-free, 43 and 31 new
intermediate misses occurred despite 70 and 32 resolved. Keep these
comparisons separate. Neither aggregate coverage nor fewer misses
alone identifies a useful range.

Coverage below 800 reached 73.0% and at 800–999 reached 83.7%.
The former has only 63 players against 100 required. Limits use
5,000 fixed-mix paired player draws and omit refitting, overlapping
training and repeated development on June. Point errors did not
change. Return to the point problem. Compare whether timing helps
order players when score distributions are matched, before deciding
whether any new calibration is worthwhile.

## Verification

Two clean exports of `d51e1b36` matched E410 evidence, inner fits,
policy and held prediction hashes, receipts and results. Reversing
the held labels and rerunning every fold left all fits, parameters
and endpoints identical. Six synthetic checks passed in each export.
Study times were 91.0 and 86.9 seconds on one logical CPU. Four
retained JSON files total 202,509 bytes. [Rerun](plan.md#reproduction)
with the E410 cache. No new searches, July data or production changes.
