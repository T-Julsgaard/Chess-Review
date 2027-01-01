# E354 · Too few under-800 players can extend these histories

2027-01-01 · [Plan](plan.md) · [Results](results.json) · [Main](main.json) · [Replay](replay.json)

**Do not spend additional engine time extending this June sample.**
Of 45 calibration players below 800, only seven could reach six
games. The minimum for the development check was 25 in every band
below 2000. Even the optimistic upper bound that ignores shared
opponents between players reaches just 20 at four games.

## How many of the same players could participate?

The table counts people in a feasible joint allocation. The last
column counts those with enough independent options before resolving
new opponent collisions across players. It is an upper bound. The
first three games already have SF19 Lite observations.

| June calibration | Starting | Four | Five | Six | Six upper bound |
|---|---:|---:|---:|---:|---:|
| Below 800 | 45 | 19 | 8 | 7 | 7 |
| 800–999 | 322 | 134 | 62 | 29 | 29 |
| 1000–1399 | 750 | 324 | 163 | 88 | 89 |
| 1400–1799 | 750 | 335 | 159 | 90 | 94 |
| 1800–1999 | 266 | 123 | 56 | 27 | 29 |
| 2000–2499 | 184 | 82 | 39 | 24 | 26 |
| All | 2,317 | 1,017 | 487 | 265 | 274 |

Below 800, 30 players had enough later starts at the same clock,
27 still had three otherwise eligible games, nine had enough fresh
opponents and seven passed legal and decision checks. Relaxing the
assignment order cannot recover the missing coverage.

Among 10,000 general training histories, 1,152 could reach six games,
including four below 800 and 26 at 800–999. Among 445 training
supplements the figures were 25, four and 21 respectively. A
six-game study on this allocation would require scoring 3,531
extra training games and 795 calibration games, or 140,063 focal
decisions in total. This is potential work only. No additional
games were reserved, searched or added to the [coverage count](../../RATING-COVERAGE.md).

## Verification

Both exports at `94035848` reconstructed the original D025 June
cohort and checked 5,510,431 complete records across 383 local frames.
They took 880 and 921 seconds with peak process memory below 1 GiB.
Source, membership, exclusions through D026, allocation and result
digests matched. Coverage depends on calendar boundaries, activity,
time control and the previous roster. This study measures availability
and cannot establish whether a longer history improves estimation.
