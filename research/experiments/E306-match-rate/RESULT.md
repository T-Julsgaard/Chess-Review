# E306 · First-choice rates can mislead

2026-12-30 · Reproduced · **Keep agreement inside the explanation.**

[Plan](plan.md) · [Finding](../../findings/F050-match-rate.md)
· [Results](results.json) · [Main](test.json) · [Replay](replay.json)

In 961 pairs, **418 times on SF19 and 394 times on SF18** the
tactically cleaner game had a lower first-choice rate. In 184
and 182 pairs it trailed by at least ten percentage points.
The two engines ranked the games in opposite directions in 207
pairs by match rate, compared with 74 by Moves only. A matching
move is one observation about the search. Several alternatives
can be equally good. Use the actual method and its limitations
in the overview, keeping agreement as detail.

## Within-player ordering

[Existing E299 sample](../E299-independent-ranks/RESULT.md),
5,160 games from 1,720 players, each with three games. For each
player take the pair with the largest difference in missed or
exposed tactical opportunities, requiring a gap of at least five
percentage points. Score one when the cleaner game ranks higher,
half for a tie, zero otherwise. Use the released numbers rounded
to 50, including values E305 would withhold. No primary-depth
evidence for SF18 context here. These are diagnostic results on a
reused panel. This test can misread sacrifices and misses strategy.
It establishes neither a perfect ranking nor a human skill label.

| Measure | Cleaner higher | Ties | Cleaner lower | Score | Match rate minus estimate, adjusted interval in percentage points |
|---|---:|---:|---:|---:|---|
| SF19 first-choice fraction | 538 | 5 | 418 | 56.24% | |
| SF19 Moves only | 604 | 38 | 319 | 64.83% | −8.58 [−12.80, −4.37] |
| SF19 contextual | 544 | 45 | 372 | 58.95% | −2.71 [−7.80, +2.34] |
| SF18 first-choice fraction | 554 | 13 | 394 | 58.32% | |
| SF18 Moves only | 625 | 38 | 298 | 67.01% | −8.69 [−12.85, −4.53] |

20,000 paired player draws, seed 306, 98.33% per contrast.
The comparison with SF19 contextual is inconclusive. Both Moves
only comparisons favor the published number on this diagnostic.
All strata below are descriptive percentages. Starting bands
include the unstratified sample. Groups overlap across rows.

| Group | Pairs | SF19 matches | SF19 Moves only | SF19 peers | SF18 matches | SF18 Moves only |
|---|---:|---:|---:|---:|---:|---:|
| Unstratified | 607 | 54.5 | 64.6 | 59.6 | 57.4 | 67.5 |
| Below 800 | 124 | 55.6 | 71.0 | 57.3 | 55.6 | 69.8 |
| 800–999 | 149 | 65.4 | 64.4 | 59.4 | 63.4 | 65.8 |
| 1000–1399 | 290 | 59.1 | 65.9 | 59.8 | 60.5 | 69.3 |
| 1400–1799 | 270 | 50.6 | 62.0 | 56.5 | 55.7 | 64.1 |
| 1800–2499 | 128 | 51.6 | 62.9 | 63.3 | 55.5 | 66.8 |
| Same result | 455 | 53.3 | 59.2 | 55.5 | 54.8 | 62.0 |
| Both peer estimates visible | 758 | 56.7 | 64.2 | 59.6 | 59.2 | 66.4 |

## Who loses a comparison?

[E305](../E305-rating-preview/RESULT.md) would withhold 514 of 5,160
SF19 peer numbers for the strict final stretch. Of these 108 had
fewer than ten decisions before the stretch. There were 187 below,
43 equal to and 284 above the rounded account rating, including
one win and 24 draws across the whole withheld group. The rule
treats identical evidence alike in either direction. A hidden number
cannot count as a correction. Unstratified, 309 of 3,600 (8.6%)
would be withheld. Under 800 it was 78 of 441 (17.7%), with 40
below the header. Check in review whether losing this information
helps. No short games are in this sample. No rating changes.

## Verification

Frozen at `e57d3b6b`. Both runs took 183 seconds. Inputs, receipts,
three-game errors, 388 equal rounded peer ratings, subgroup pair
counts, warning flags and SHA-256 matched
`d01f09fd317702d287ab500cc7add4d993b5fd279739519173f6bb24e08c3199`.
Use the [replay](replay.ps1) from the root with the verified D018
snapshot and prior roster. It runs preflight, checks and a fresh
export. Outputs remain under `research/runs/E306`. All processes
exited. Next test an explanation that keeps counts in details.
