# E493 · Smaller steps preserve beginner gains but reach too many players

2027-01-02 · [Plan](plan.md) · [Aggregates](train-results.json) · D025 June fit

**Keep the step model as a research comparison. Reject release.**
Against the original timed switch, it saved 8.71 displayed points
at 800–999 and 1.53 at 1000–1399. It still lost ground to leaving
rank alone in both intermediate bands. It cut 434 already-low
rank estimates, up from 200. No engine or extension changes.

## What changed?

The E418 switch chooses between E414 rank R and E321 history H
when H displays below R and the three-game mean B. The new model
predicts the benefit of each 50-point step from R toward H, stopping
at the first nonpositive step. The accepted fraction also determines
the unrounded estimate. The score for a player needs no other players'
predictions. For each training player the rank and switch score came
from the [E489 fit](../E489-training-stability/RESULT.md) that omitted
both their fold and the evaluation fold. No extra engine analysis.

All 10,000 general June histories use exact rating before game three.
Positive numbers are points saved in mean absolute error. Beginner
columns compare to B. Intermediate columns compare to the stronger
rank baseline R. The beginner requirements are 87.63 and 67.47
displayed points. Intermediate gains must be nonnegative.

| Timed forecast | Below 800 | 800–999 | 1000–1399 | 1400–1799 | Overall error | Further cuts vs R |
|---|---:|---:|---:|---:|---:|---:|
| Original switch | 146.70 | 71.23 | −6.35 | −2.01 | 174.22 | 200 |
| Step model | 151.46 | 79.94 | −4.82 | −2.17 | 173.48 | 434 |
| Boundary alone | 118.13 | 32.47 | −3.47 | −0.22 | 174.21 | 68 |
| Equal player weights | 40.48 | 22.61 | −0.32 | −0.02 | 174.06 | 22 |
| Without E418 score | 145.11 | 77.85 | −5.76 | −2.16 | 173.88 | 439 |

The primary fit uses half population and half equal-band weights.
Its raw beginner gains were 154.97 and 81.05 against 90.05 and
68.73 required. Raw intermediate losses versus R were 5.00 and
2.18. Against B the intermediate displayed gains remained positive
at 6.98 and 8.22. That comparison alone would hide the losses to R.

Relative to the original timed switch, displayed gains were 4.76
[−14.29, 22.22] below 800, 8.71 [2.51, 14.62] at 800–999, 1.53
[0.27, 2.84] at 1000–1399 and −0.16 [−0.66, 0.35] at 1400–1799.
Overall gain was 0.74 [0.25, 1.24]. Intervals use 5,000 paired
player resamples within bands with forecasts held fixed. These
are development results. Only 63 players were below 800.

## How did the number of reductions change?

| Timed group | Full | Partial | Newly reduced vs original decisions | Canceled | Further cuts vs R |
|---|---:|---:|---:|---:|---:|
| Below 800 | 40 | 18 | 11 | 0 | 0 |
| 800–999 | 110 | 151 | 86 | 3 | 2 |
| 1000–1399 | 157 | 577 | 419 | 37 | 305 |
| 1400–1799 | 15 | 111 | 89 | 20 | 126 |
| All, including 1800–2499 | 322 | 858 | 605 | 62 | 434 |

The timed original cut 637 ranks. Retaining 575 and adding 605
brought that to 1,180. All 126 reductions at 1400–1799 started
from R at or below target. Across all bands, 120 cuts started
on the rounded target, overlapping other categories. At least
100 points of extra displayed error versus R occurred 239 times,
up from 207.

Measured against B instead, 1,654 already-low reductions were
inherited from R and 166 were added, yielding 1,820 versus 1,771
under E418. Relative to B, losses of at least 100 points fell
from 1,019 to 996. Counts versus R and B overlap and must not
be added together. On the raw scale 2,443 were inherited and
152 were added.

## Without clock features

Plain step error fell from 177.59 to 176.79, a paired improvement
of 0.79 [0.22, 1.34] before rounding the two means. Displayed
beginner gains versus B were 144.32 and 70.83. Raw gains were
149.14 and 72.52. The original plain switch had missed the
800–999 display target at 64.70. Intermediate displayed losses
versus R remained 5.79 and 2.72. Plain step cut 483 already-low
rank estimates versus 224 for the original. It inherited 1,672
already-low reductions versus B and added 224.

## Decision and replay

Separate changing the size of an existing switch from extending
the rule to new players. Check which of these actions accounts
for the 800–999 gains and the additional already-low reductions.
Include cancellations and compare restricting step sizes to
previously switched players. Neither approach can repair the
earlier inherited cuts on its own.

[Main](train.json) and [replay](train-replay.json) at
`64c4513673a32f4041110f8bf07779e60eb014a4`, run
`2b8a9587ba4c411f91e68ebc2c24fd1e`, took 64.696 and 64.558 seconds
on one logical CPU. [Receipts](train-receipt.json), normalized
records and aggregates matched. The four JSON files total 461,942
bytes. All 704 tests and source and packaged-engine checks passed.
No protocol deviations, July use or new engine work.
