# E410 · Timing narrows ranges but still misses beginners

2027-01-02 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json)

**Withhold the ranges.** Timing improves the combined cost of
width and misses in both intermediate bands. It also introduces
107 new intermediate misses and fixes 85. Below 800 the range still
misses 36 of 63 people. Every beginner miss is below the proposed
range. No point estimates changed, so this cannot count as a
reduction in beginner point error.

## Same people and same point estimate

Each of 10,000 general June training players received predictions
from fits excluding their whole group of matching scores and time
control. Both arms use three games, B, H and base and increment
seconds. The candidate adds 12 clock summaries. The reference
is the recorded blitz rating before game three. It is an imperfect
indicator of strength. This is separate from rating a performance.

| Rating | Players | Coverage without → with clocks | Width without → with clocks | Candidate misses below / above | Interval score gain [95% limits] |
|---|---:|---:|---:|---:|---:|
| Below 800 | 63 | 42.86 → 42.86% | 645 → 635 | 36 / 0 | 13.49 [−189.37, 198.89] |
| 800–999 | 363 | 67.49 → 68.87% | 657 → 645 | 113 / 0 | −2.87 [−49.39, 43.33] |
| 1000–1399 | 2,902 | 89.97 → 89.77% | 686 → 673 | 291 / 6 | 12.78 [2.11, 23.25] |
| 1400–1799 | 4,118 | 95.65 → 95.26% | 698 → 682 | 77 / 118 | 14.83 [9.66, 20.00] |
| 1800–1999 | 1,496 | 88.97 → 88.77% | 679 → 669 | 5 / 163 | 13.89 [0.24, 27.37] |
| 2000–2499 | 1,058 | 76.75 → 77.50% | 633 → 631 | 0 / 238 | 9.72 [−10.78, 31.11] |
| Under 2000 | 8,942 | 91.18 → 90.95% | 689 → 675 | 522 / 287 | 13.28 [7.96, 18.57] |
| All | 10,000 | 89.65 → 89.53% | 683 → 671 | 522 / 525 | 12.90 [7.54, 18.10] |

The interval score charges one unit per point of width plus 20
per point outside the range. Positive numbers mean a lower cost.
They cannot be read as improvements in Elo. For 9,923 supported
players alone the mean score gain was 13.01. The other 77 received
the control in both arms. Of those, 76 had an apparent clock gain
above the increment and one had an unsupported time control.

## What the smaller ranges omit

For 1000–1399, 62 newly missed and 56 newly covered ratings left
six more misses. For 1400–1799 the counts were 45 and 29. A range
extending below 1000 is a possible beginner suggestion, even if it
also covers the recorded rating. At 1000–1399 these suggestions
appeared for 98 players (3.38%, paired limits 2.72–4.03%) and
disappeared for 157. At 1400–1799 they appeared for 34 (0.83%,
0.56–1.12%) and disappeared for 78. They remained possible for
220 of the latter group in total. Neither band saw a new range
entirely below 1000.

Before projection, under-2000 combined pinball loss improved by
0.59 [0.35, 0.84]. Both intermediate groups improved, by 0.73
[0.24, 1.21] and 0.68 [0.45, 0.92]. The lower endpoint gains
were −1.13 [−9.79, 6.97] below 800 and −0.91 [−3.08, 1.26]
at 800–999. Both changes are uncertain. The upper endpoint
improved by 0.59 and 0.67 respectively. Across all players neither
arm crossed endpoints. Raw widths over 800 rose from 14 to 108.
Exclusions of B rose from 41 to 48. Projection moved each endpoint
by about 13 points on average. No forecasts were dropped.

The pooled and intermediate cost checks passed. Both beginner
coverage and lower-tail checks failed, as did the 800–999 cost
and 2000–2499 coverage checks. Support below 800 also remains
short of 100. Intervals use 5,000 paired, fixed-mix player draws.
They exclude refitting and repeated development on June data.
Next, measure the coverage available within the width limit while
keeping the upper endpoint fixed. Check how much of the intermediate
cost improvement would be consumed by lowering the bottom endpoint.

## Verification

Two clean exports of `6ccc552f` matched E400, E404, all source,
cache, fit, prediction and result hashes. Each passed six synthetic
checks. Pilots projected 564 and 570 seconds including conservative
overhead. Actual study times were 215.5 and 221.4 seconds on one
logical CPU. The four retained JSON files total 225,830 bytes.
Each full timing cache takes 806,390 bytes in ignored run storage
under `research/runs/E410/d1f457192790479b9dba2c0feef20193`.
[Rerun](plan.md#verification) using the pinned E404 timing cache.
No new games, searches, July observations or production changes.
