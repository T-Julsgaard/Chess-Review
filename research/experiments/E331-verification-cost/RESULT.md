# E331 · Recheck both sides of the Brilliant threshold

2026-12-31 · [Plan](plan.md) · [Results](results.json) · [Run](main.json) · [Replay](replay.json) · [Compact reference](million.json.gz)

**Only the wider check warrants independent follow-up.** Among
265 selected cases the initial screen disagreed with a million-node
search in 33. A 200,000-node check on both qualifying offers and
near misses reduced disagreements to 18. It repaired 20 cases and
introduced five. Restricting that check to qualifying offers left
more missed candidates than before. Keep production unchanged.

This is agreement with a longer search by the same SF19 Lite build.
The reference can be wrong. Eligibility here means passing the
ordinary screen or needing another check for alternatives. A final
Brilliant can still depend on the opening book, voluntary choice
and multi-line checks. No independent human labels were collected.

## Same 265 decisions in 241 games by 217 players

| Rechecked at 200k | Extra inclusions | Missed candidates | Repaired | Introduced | Net gain | Gain below 2000 |
|---|---:|---:|---:|---:|---:|---:|
| None | 23 | 10 | 0 | 0 | 0 | 0 |
| Ordinary only | 14 | 12 | 9 | 2 | 7 | 6 |
| All initially eligible | 9 | 13 | 14 | 3 | 11 | 10 |
| Eligible and near misses | 11 | 7 | 20 | 5 | 15 | 13 |

The wider pass removed 14 extra inclusions and recovered six misses.
It also introduced two extra inclusions and three misses. No player
had a mixture of repairs and new errors. Of the 115 decisions both
the wider pass and the reference included, two differed on whether
a separate decisive check would be necessary. The net benefit was
unchanged when excluding [E328](../E328-real-brilliant-labels/RESULT.md)
cases rejected by the in-check correction.

## Possible additional work

The 2,631 focal games include zero-cost games. Use 132,938 compact
primary and restricted searches at 20,000 nodes as the original
denominator. Cache hits, baseline exact-score recovery, time spent
on board checks, browser overhead and separate multi-line work are
outside this comparison. The increment includes the two recovery
passes in the widest check. Each policy has zero median extra work.

| Rechecked | Games affected | Extra calls | Added requested nodes | Share | 95th / 99th per game | Worst game |
|---|---:|---:|---:|---:|---:|---:|
| Ordinary | 93 | 118 | 23.6M | 0.89% | 0 / 200k | 800k |
| Initially eligible | 130 | 164 | 32.8M | 1.23% | 0 / 400k | 800k |
| Eligible and near misses | 241 | 414 | 82.8M | 3.11% | 400k / 400k | 1.2M |

The wider check adds an average of 31,471 requested nodes per focal
game. At the 99th percentile just one position required a check.
Three positions were selected in the busiest game. These are counts
for one side and do not establish browser latency.

## Reproduction

Restore the [D024](../../datasets/D024-history-calibration/README.md)
source and frame caches, then run

```powershell
& ./research/experiments/E331-verification-cost/replay.ps1 -Revision 33706552c10c70e4595e8d052b34574032076591
```

D001 and D002 preflight passed twice. Both checked exports verified
the E327 and E329 bindings, legal moves, paired entries and 265
ordered cases. Two synthetic tests passed. The two 12-case pilots
projected 375 and 376 seconds. Both runs made 418 reference calls
with no duplicate hits and identical results and 50,362-byte proofs.
Wall times were 500.997 and 477.432 seconds including 444.962 and
418.400 seconds for the reference loops. Peak process memory was
632,104 KiB. No new searches at the existing two budgets.

Next, test agreement and cost on all qualifying offers and near
misses from the disjoint D025 August games. Measure real browser
delay separately. Do not equate shortlist agreement with final
award correctness.
