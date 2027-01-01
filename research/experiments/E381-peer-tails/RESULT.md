# E381 · How much do peer groups change the high and low flags?

2027-01-01 · [Plan](plan.md) · [June](train-results.json) · [July](test-results.json)

**Reject the new labels.** Rating groups reduced low flags on
cleaner beginner games. They also removed 155 of 557 low flags on
the tactically worse game below 2000. All remained eligible. The
largest loss was at 1000–1399. Keep [RMS ordering](../E335-peer-confirmation/RESULT.md)
as a separate research comparison and keep low labels out of both
rating modes.

## What the flags mean

The same game can look ordinary among all players and unusual for a
beginner. We used the rating before the game to select a comparison
group in Peers. The 10,000 general June training players supplied
30,000 games. Among players contributing a supported game below
1000, 442 contributed to the WDL reference and 453 to the fixed
curve. The two scales must agree to flag a game. The cutoffs, minimum
opportunities and veto on large mistakes stayed fixed. No rating
is inferred by the flags. Moves only does not use this information.

For each eligible player we compared the two games furthest apart
on a separate tactical check. A high flag on the cleaner game or
a low flag on the other game counts in favor. A flag in the opposite
direction counts against. Net is the average of these two directional
advantages per pair. A positive net can coexist with poor retention
of previous useful flags. These comparisons depend on a tactical
proxy. They cannot establish that a particular player had an
exceptional game.

## June feasibility

The 2,317 calibration players contributed 6,951 games. The estimates
below 2000 use design weights. Of 6,399 games there, 90.11% were
supported, 4.37% high and 6.46% low after weighting. Net was 5.09
percentage points [3.47, 6.63] on 1,178 contrasts and 8.53
[4.88, 12.25] on 221 exceptional contrasts. The latter split
into +4.55 high and +12.51 low. All prespecified feasibility
requirements passed. E377 cleaner games flagged low fell from 6
to 3 of 38 below 800 and 29 to 4 of 232 at 800–999. Retention of
previously useful high and low flags below 2000 was 93.30% and
76.06%. Both June exports agreed before July testing.

## July transfer

We reused July data exposed in [E377](../E377-broad-tails/RESULT.md).
The players differ from June. This is a transfer check on a familiar
panel. All 8,000 general players had three games. The 15 extra
beginners enter only the expanded diagnostic. Eligibility was
unchanged. Below 2000, 19,346 of 21,603 games had enough evidence,
946 were high and 1,290 low. Rates use all games in each band.

| Starting rating | Supported | Pairs | Cleaner game low, E377 → Peers | Other game high, Peers | Previous useful lows kept | New useful lows | Net E377 → Peers, pp |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Below 800 | 70.25% | 98 | 16 → 6 | 1 | 15/26 | 0 | 5.10 → 5.61 |
| 800–999 | 76.87% | 292 | 26 → 5 | 4 | 22/61 | 0 | 7.02 → 4.45 |
| 1000–1399 | 86.87% | 1,554 | 125 → 72 | 25 | 177/282 | 3 | 6.53 → 5.02 |
| 1400–1799 | 92.41% | 1,477 | 47 → 52 | 41 | 161/161 | 19 | 5.59 → 6.06 |
| 1800–1999 | 95.09% | 438 | 6 → 25 | 10 | 27/27 | 35 | 5.37 → 6.74 |
| Below 2000 | 89.55% | 3,859 | 220 → 160 | 81 | 402/557 | 57 | 6.04 → 5.58 |

* Below 2000, 205/211 useful highs survived (97.16% [94.78, 99.07]).
  Eight new highs also agreed with the proxy. The low retention
  rate of 72.17% [68.30, 75.83] missed 90%, the only failed screen.
  New flags do not replace lost ones in that test. Below 1000, the
  change removed 31 cleaner lows and 50 other lows. The expanded
  below-800 group had six cleaner lows and one other high in 109 pairs.
* Net was 5.58 [4.87, 6.32] points, a paired change of −0.45
  [−0.89, −0.01] versus E377 and −0.36 [−0.81, +0.09] versus the
  same June pool without rating groups. Requiring agreement with
  E377 yielded 5.09. Same-result net was 4.49 [3.40, 5.58] in
  1,760 pairs.
* At 1000–1399 net fell by 1.51 [0.75, 2.29] points and the share
  with two or more lows fell by 1.87 [1.36, 2.43]. At 1400–1799
  net rose by 0.47 [0.14, 0.83] and repeated lows rose by 0.33
  [0.10, 0.59]. Both point estimates passed the two-point limits.
  The lower intermediate group's interval includes losses beyond
  the limit. Below 800, repeated lows fell from 16 to 4 of 121.
* On 649 exceptional contrasts below 2000, the cleaner and other
  games received 32 and 13 highs, 25 and 92 lows. High net was
  2.93 [1.04, 4.87], low net 10.32 [7.36, 13.29]. Combined net was
  6.63 [4.79, 8.44], down 0.69 [−0.54, 1.91] from E377.
  The 95% limits use 5,000 paired whole-player draws with the
  reference held fixed. No adjustment for multiple screens.
* In the 24,000 general games, forcing the same performance across
  the one-point boundaries at 1000, 1400 and 1800 changed 856, 935
  and 1,901 flags. Among games near those boundaries the counts were
  31/608, 57/1,246 and 56/965. No opposite sign or support changes.
  Holding the first rating fixed changed 35 flags and reversed none.

## Verification

The [June run](train.json) and [replay](train-replay.json) took
254.8 and 254.9 seconds. The [July run](test.json) and
[replay](test-replay.json) took 309.7 and 295.8 seconds. At revision
`7a3fa626`, both pairs reproduced E377, permissions, observations,
reference and aggregate hashes. Nine synthetic checks passed in
each export. Follow the [frozen protocol](plan.md) for reproduction.
The E381 reference and game records remain local. No new searches
or production changes.
