# E426 · Raw rank adds a small signal, full raises still hurt beginners

2027-01-02 · [Plan](plan.md) · [Results](train-results.json) · [Run](train.json) · [Replay](train-replay.json) · [Permission](train-receipt.json)

**Replicate the rank information. Reject the correction.** On
matched June histories the part of the E414 rank score hidden by
rounding helped choose who would benefit more from the same
displayed raise. The effect weakened with broader matching. Raising
everyone with a positive remainder lost most of the beginner gains.

## Equal displayed inputs

B averages E315 direct forecasts, M is their median, R is E414 rank,
H is E321 history. E418 weighted either retains R or takes H. Call
this result S. Among 10,000 general June histories, 4,112 timed S
displays were below the higher of B and R. Match people within the
same held fold, displayed B, M, R, H and switch status. Give exactly
one of each pair the higher display. Use the unrounded R minus its
display to assign the raise. Both players' predictions exclude both
from training.

From 2,159 matching groups we formed 1,233 disjoint pairs, covering
2,466 of 4,112 eligible people. All pairs have identical start and
end displays within the pair. Scores are compared with the exact
rating before game three. Resample disjoint pairs 5,000 times for
conditional 95% limits. Tied signals receive half credit.

| Comparison | Pairs | Correct order among unequal ratings | Correct choice when one helped and one hurt | Extra points saved per pair vs random assignment |
|---|---:|---:|---:|---:|
| Timed, strict | 1,233 | 53.33% [50.57, 56.01] | 56.89% [52.88, 60.73] | +4.75 [1.68, 7.72] |
| Timed, omit M | 1,694 | 52.33% [49.91, 54.81] | 52.86% [49.35, 56.25] | +1.40 [−1.41, 4.18] |
| Plain, strict | 1,243 | 53.18% [50.44, 55.92] | 54.24% [50.42, 58.24] | +3.03 [0.03, 6.03] |

For the primary comparison the ordering denominator was 1,232
pairs. Only 573 had opposite outcomes. Across all 1,233 pairs the
rank assignment saved 4.73 points per pair versus leaving both alone.
Random assignment saved −0.03 and perfect assignment could save
34.55. Values are independently rounded. Across all 6,165 possible
strict timed pairs with reused players, ordering was 52.88%, choice
54.79% and extra savings 3.04. Those pairs are dependent.

The individual remainders for B, H and M had extra savings of 0.71,
−0.25 and 1.55 respectively, with intervals spanning zero. Their
average with R saved 4.41 [1.32, 7.39]. Only timed R with strict
matching was primary. The three primary lower limits passed the
registered checks. Broader disjoint matching did not. Overlapping
training data and repeated June research limit the inference.

## What happens to one player?

Raise S to the higher of B and R when the R remainder is positive
and the display can change. Of 2,345 raises, 1,083 increased display
error. Uniformly reassigning the same number of raises within each
matched group would yield 1,130.42 such losses in expectation.
The actual gain over this control was 6,031.77 points in total,
or 0.60 per June player. Against keeping S the gain was only 1,048
points in total, or 0.10 per player.

| Band | Keep S vs B | Timed raises vs B | Timed raises vs B before rounding |
|---|---:|---:|---:|
| Below 800 | +146.70 | +54.63 | +55.51 |
| 800–999 | +71.23 | +27.04 | +28.24 |
| 1000–1399 | +5.45 | −5.82 | −3.86 |
| 1400–1799 | +8.38 | +14.31 | +12.71 |

The rule still lowered 703 displays already at or below target
versus B and 101 versus R. Raw counts were 1,456 and 108. None of
the ten fixed rules cleared the average criteria. Below 800 there
were just 63 players against the 100-player minimum.

## Verification and next action

Two clean exports of `1e424404` reproduced E425 admission and results,
label-free pairing, receipts and the complete report. Times were
94.03 and 93.42 seconds on one logical CPU. Four JSON files total
367,892 bytes. All 242 related tests, source verification and packaged
engine checks passed. [Rerun](plan.md#reproduction) with the verified
caches. No fitting, July scoring, new engine searches or production
changes.

Replicate the exact matched comparison on July with frozen E419
forecasts, retaining the broader sensitivity check and the full
individual decision audit. No tuning on July.
