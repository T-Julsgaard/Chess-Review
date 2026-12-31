# E332 · Eight of 119 changed offers reach an award check

2026-12-31 · [Plan](plan.md) · [Results](results.json) · [Main](main.json) · [Replay](replay.json) · [Cases](cases.json.gz)

**Repeat the final label and deeper search checks.** Removing the
shortcut for a previously unattacked piece while in check changed
119 local decisions. Seven of the removed offers reached the ordinary
screen and one reached the decisive check. Opening book and additional
search can still rule them out. There were no added offers or changes
to the offered piece while the gate remained open.

## Independent August sample

In 12,270 games, 383,004 focal nonforced decisions included 126,920
exposures to legal capture. Of 11,110 exposed check evasions, 119
(1.07%) lost admission versus [22 of 2,363](../E327-brilliant-offers/RESULT.md)
(0.93%) in the earlier sample. These are descriptive frequencies.
Outside check only the predeclared quality window was scanned.
Budget exhaustion occurred 434 times in the general sample and once
among extra beginners. This limits the coverage of the local test.

| Initial rating | Players | Decisions | Ordinary | Decisive | Ordinary per 1,000 decisions |
|---|---:|---:|---:|---:|---:|
| Below 800 | 152 | 12,626 | 16 | 8 | 1.27 |
| 800–999 | 704 | 60,505 | 48 | 37 | 0.79 |
| 1000–1399 | 1,250 | 114,267 | 126 | 54 | 1.10 |
| 1400–1799 | 1,250 | 121,136 | 164 | 75 | 1.35 |
| 1800–1999 | 398 | 40,128 | 64 | 26 | 1.59 |
| 2000–2499 | 302 | 31,598 | 67 | 28 | 2.12 |
| Below 2000 | 3,754 | 348,662 | 418 | 200 | 1.28 |
| General | 4,056 | 380,260 | 485 | 228 | 1.38 |
| Additional below 800 | 34 | 2,744 | 1 | 3 | 0.36 |

General and below-2000 rates restore the original sampling fractions.
Counts are unweighted and use the original rule. Rates do not establish
how often users receive Brilliant awards. In the general sample 470
games by 450 players had ordinary candidates. Of those 485 offers, 231
exposed a stationary piece. Opponents took 332, declined 143 and
provided no reply to 10. Another 228 decisive candidates in 217 games
by 213 players included 84 stationary pieces, 155 taken, 60 declined
and 13 without a reply. The supplement had one stationary ordinary
offer, declined, plus three stationary decisive offers, one taken
and two declined.

The 118 general removals included ten strong moves, seven ordinary
and one decisive. The single supplemental removal was strong but
outside both award groups. Deeper verification covers 486 ordinary,
231 decisive and 562 near misses (553 general and nine supplemental).
See [the search plan](../E333-fresh-verification/plan.md) and
[the award plan](../E334-fresh-brilliant-labels/plan.md).

## Reproduction

Restore [D025](../../datasets/D025-population-histories/README.md)
and use the pinned D001 D002 test preflight. At `fe4da286` run
`node research/experiments/E332-fresh-brilliant-offers/study.mjs main`
and `./research/experiments/E332-fresh-brilliant-offers/replay.ps1`
in PowerShell. Workspace and clean export agreed on the aggregate,
36,948-byte case archive, code, inputs and receipts. Elapsed 1,360
and 1,383 seconds, peak resident memory under 1.3 GiB per process.
No new engine searches or extension changes.
