# E425 · Matching scores conceal conflicting decisions

2027-01-02 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json) · [Permission](train-receipt.json)

**Do not use a lookup table of these rounded estimates for repairs.**
Even with hindsight the richest timed grouping could save at most
58.35 points at 800–999 versus 67.47 required while protecting both
references. At 1000–1399 it cost at least 7.20 points relative to
rank alone. These are separate optimistic limits. No shared answer
on these groups can meet the requirements on this sample.

## Does the decision contain information beyond the displayed estimates?

B is the mean of three E315 direct forecasts, R is E414 rank and H
is E321 history. E418 switches from R to H on selected opportunities
where H displays below B and R. Match a switched player with one kept
at R. Compare exact ratings before game three, counting ties as half.
A positive gap indicates that the player kept at R had a higher
rating. Risk means displayed R is at or below the actual rating.

| Timed matching variables | Pairs | Switched / kept players | Switched player rated lower | Mean gap | Risk difference, kept minus switched |
|---|---:|---:|---:|---:|---:|
| R | 105,652 | 613 / 2,275 | 59.82% | 61.77 | 14.41 pp |
| R and B | 19,917 | 598 / 2,145 | 59.87% | 60.90 | 14.68 pp |
| R, B and H | 4,160 | 490 / 1,477 | 60.13% | 61.29 | 15.17 pp |

With all three matched, giving each switched player equal weight
yielded 59.28%, a 62.52-point gap and a 16.46 percentage point
risk difference. The plain model gave 59.74% on 4,992 pairs and
59.72% per switched player. The decision carries information even at
the same rounded forecasts. A lower true rating than a matched peer
does not by itself mean the full downward change helps. Players
appear in several pairs and the estimates are descriptive.

## How much can a common answer save?

For each grouping, permit one displayed answer per group between
the existing E418 answer and the higher of R and B, respecting every
member's interval. Prevent any further cut from B or R if that
display is already at or below the exact rating or tied after rounding.
Give an oracle the true answers and optimize each band separately.
The displayed gains below are relative to B for beginners and to R
for intermediates. Each band is evaluated across its full population.

| Timed grouping | Groups | Singletons | Below 800 | 800–999 | 1000–1399 | 1400–1799 |
|---|---:|---:|---:|---:|---:|---:|
| B, R and H | 1,113 | 278 | 40.48 | 7.48 | −19.61 | 6.99 |
| Also E418 switch status | 1,278 | 363 | 65.08 | 27.69 | −16.50 | 6.99 |
| Also displayed three-game median | 3,640 | 1,857 | 103.97 | 58.35 | −7.20 | 8.83 |

The finest plain grouping had ceilings of 119.84, 50.85, −6.27
and 8.98. Joint weighted bounds also excluded all six groupings.
Removing individual protection in the finest timed grouping let
the separate ceilings reach 146.83, 83.09, 7.21 and 11.83. Those
are different answers optimized for different true rating bands.
They give no evidence that one unprotected rule would achieve them.

### Dependence on small groups

Of 3,640 groups in the finest timed comparison, 1,238 spanned more
than one of the original folds, covering 6,633 people. With
protection only 898 people had a choice of displays. Of those,
581 were alone in their group. Requiring at least two people before
allowing a lower display left 317 people with a choice, including
53 at 800–999. Under this higher-reference fallback the beginner
ceilings fell to 11.11 and 1.92. Requiring another fold lowered them
to 3.17 and −8.27. This is a support diagnostic, not validation.

## Verification and next action

Two clean exports of `fa376846` matched E424 inputs, reports, prior
forecasts, receipts and results. The four JSON files total 135,226
bytes. Times were 78.80 and 78.65 seconds on one logical CPU. All
236 related tests, source verification and packaged engine checks
passed. [Rerun](plan.md#reproduction) with the verified E415, E418
and E423 caches. The 10,000 general June histories included only
63 players below 800. No fitting, July data, searches or production
changes.

This excludes the specified rounded inputs and upward action range.
It leaves open the use of unrounded evidence. Next measure how much
separation remains in raw score differences within the matched
groups, including the distinction between ordering two players and
choosing a direction that reduces an individual's error. Require
player-disjoint validation before treating any extra signal as useful.
