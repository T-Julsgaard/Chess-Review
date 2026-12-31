# E333 · Confirmed a reduction in unstable Brilliant candidates

2026-12-31 · [Plan](plan.md) · [Results](results.json) · [Main](main.json) · [Replay](replay.json) · [Compact proof](deeper.json.gz)

**The wider 200,000-node check passed every planned comparison.**
Among 1,279 selected August positions, disagreements against a
million-node check fell from 144 to 76. Below 2000 they fell from
132 to 68. Rechecking only the moves already qualifying increased
missed candidates. Include near misses in any prototype and measure
delay before considering release. The extension is unchanged.

## Independent August replication

Use the original board screen for the [E332 sample](../E332-fresh-brilliant-offers/RESULT.md).
Take every ordinary and decisive candidate and the specified near
misses. Compare presence or absence of preliminary eligibility with
the longer search at that position. The reference uses the same
engine and can itself be wrong. It cannot settle award merit, the
opening book or the separate check for a winning alternative.

| Which positions get another check | Positions | Extra inclusions | Missed candidates | Repaired | Introduced |
|---|---:|---:|---:|---:|---:|
| None | 0 | 98 | 46 | 0 | 0 |
| Ordinary only | 486 | 50 | 62 | 48 | 16 |
| Ordinary and decisive | 717 | 30 | 64 | 68 | 18 |
| Both and near misses | 1,279 | 42 | 34 | 98 | 30 |

The wider rule repaired 48 ordinary, 20 decisive and 30 near misses,
and introduced 16, two and 12 new differences respectively. In all,
97 players saw at least one repair and 30 at least one new difference.
One player experienced both. For 1,021 players with a selected case,
net repairs per 100 players were 6.66 [4.60, 8.81]. For 930 players
below 2000 with 1,159 positions, 91 repairs and 27 new differences
gave 6.88 [4.62, 9.14]. These are counts per 100 sampled players
with a case, based on 5,000 unweighted player resamples. They are
not percentage changes across all users.

Excluding extra beginners left a net 69 repairs in 1,266 positions.
Excluding offers lost with the check-evasion change left a net 69
in 1,269 positions. This removal sensitivity had no changed details
or candidate-only additions to resolve in this sample. The study
cannot identify missed moves outside the screened window.

## Additional work

The wider rule affected 1,126 of 12,270 games (9.18%). It required
1,915 queries and 16 recoveries at 200,000 nodes, 386.2 million
additional requested nodes against 622,167 base calls at 20,000
nodes each (3.10%). The median game required no checks. The 95th
percentile had one, the 99th two and the maximum five. See the
[separate Chrome timing check](../../../docs/benchmarks/2026-12-30-engine-retirement/OFFER-DELAY.md).
The share of requested work does not give the percentage change in
wall time. A prototype should allow cancellation on navigation and
reject stale results without blocking an already usable review.

## Replay

At `74dadbe4` with the D025 cache and historical D001 D002 test
preflight, run `node research/experiments/E333-fresh-verification/study.mjs main`
and `./research/experiments/E333-fresh-verification/replay.ps1`.
Each process used four single-thread workers and 24 pilot positions.
Both used fresh deeper searches at both budgets. Each made 3,844
calls for 3,815 distinct queries. Source, engine, input, receipt,
aggregate and 386,913-byte compressed proof hashes matched. Elapsed
806 and 785 seconds. Keep the final award test separate.
