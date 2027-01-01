# E395 · Repeated harm concentrates at different ends of the scale

2027-01-01 · [Plan](plan.md) · [Results](test-results.json) · [Main](test.json) · [Replay](test-replay.json)

**Do not replace Moves only with E315 direct.** Among 1,070 general
players below 2000, the full migration from SF18 would improve the
displayed error in at least two of three games for 676 people. It
would worsen it at least twice for 282, including 146 who lost at
least 100 points of accuracy twice or more. Here a loss means an
increase in absolute rating error. This study does not measure the
extension's move accuracy percentage.

## Which players repeatedly face a lower estimate?

A further cut means lowering a number that was already at or below
the exact rating recorded before that game. The table counts a
player once for two or three such games, always starting from
the current SF18 display. The error columns give mean absolute
error in rating points for all individual games in that group.

| Starting band | Players | SF18 error | SF19 current error | E315 error | Repeated cuts with SF19 current | Repeated cuts with E315 |
|---|---:|---:|---:|---:|---:|---:|
| General below 2000 | 1,070 | 274.6 | 276.3 | 197.1 | 77 | 86 |
| All general | 1,200 | 278.8 | 281.2 | 213.2 | 119 | 143 |
| Below 800 | 147 | 457.8 | 477.1 | 385.3 | 0 | 0 |
| 800–999 | 199 | 431.4 | 439.9 | 283.5 | 0 | 0 |
| 1000–1399 | 461 | 314.1 | 312.4 | 192.6 | 5 | 5 |
| 1400–1799 | 583 | 231.3 | 230.2 | 161.8 | 32 | 37 |
| 1800–1999 | 200 | 251.3 | 263.0 | 258.2 | 44 | 53 |
| 2000–2499 | 130 | 314.1 | 321.7 | 345.0 | 42 | 57 |

The 86 general players below 2000 include 73 affected twice and 13
affected three times. Compared with switching engines alone, 24
remained affected, 62 became affected and 53 stopped being affected.
Before rounding, the direction of the count difference reversed
slightly, from 115 to 112. On the display 32 players also experienced
the opposite problem of a further rise on an already high or tied
number in at least two games.

## Why average gains can mislead

Among 147 players below 800, the number overestimated by at least
300 points in two or more games was 105 with current SF18, 112 with
current SF19 and 104 with E315. The lower average miss under direct
barely changed that count compared with SF18. At 800–999 it fell
from 129 to 81. At 1000–1399 it fell from 164 to 65, and at
1400–1799 from 58 to five. Across the general sample below 2000
it fell from 217 to 77, with 161 cases resolved and 21 new cases.

At 1800–1999, 99 of 200 lost accuracy repeatedly and 79 gained it
repeatedly. At 2000–2499, 70 of 130 lost repeatedly and 45 gained.
A model that concentrates its predictions near the middle can miss
both ends even when average error improves. No rating band from this
analysis is available as an input to Moves only.

## Scope and reproducibility

These are 5,160 selected games from 1,720 D018 players outside
E315 fitting. The starting-band rows include targeted additions
and overlap the general sample. The same people have been studied
previously. No estimate of user prevalence, inference about Peers
or judgment of the quality of any individual performance.

The first two exports stopped before scoring because the local
exclusion cache and then the archived source frames were absent.
[Both corrections](plan.md#admission-amendment--2027-01-01) kept
the original checks. At `57ae27a7`, two fresh single-CPU study
runs took 181 and 183 seconds. They matched the E355 decision
coverage, E316 published means, fitted inputs, source, permission,
projections and aggregate hashes. No new searches or production
changes.
