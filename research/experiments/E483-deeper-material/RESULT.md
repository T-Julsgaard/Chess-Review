# E483 · Deeper searches agree on five costly material losses

2027-01-02 · [Plan](plan.md) · [Aggregates](train-results.json) · D025 June

**Both builds confirmed the four original substantial declines and
found one more.** The five decisions were in intermediate games.
Neither build found a substantial drop at any of the ten selected
beginner decisions. The material event among the 12 targeted cleaner
games at 800–999 retained a winning position on both builds. This is
a targeted audit. No change to production or scoring.

## Same moves, more search

Use every realized material loss in an extra E479 midpoint high
surviving the [E480 immediate warning](../E480-search-warnings/RESULT.md).
The 37 Moves only events were a subset of the 72 Peers events.
Each engine searched the position before the played move and the
opponent's reply from the full game history at 500,000 nodes, 25
times the original 20,000. Force the actual move if different from
best. Compare within each build and within the same root perspective.

A substantial drop requires at least 0.10 expected points lost on
both the engine WDL and fixed score curve. A severe drop requires
0.30 on both. These are decision counts, not counts of players.

| Original E481 category | Events | Both confirm ≥0.10 | Both confirm ≥0.30 | Both now rank played move first |
|---|---:|---:|---:|---:|
| Top choice | 30 | 0 | 0 | 28 |
| Retained win | 10 | 0 | 0 | 0 |
| Already lost | 4 | 0 | 0 | 0 |
| Substantial | 4 | 4 | 1 | 0 |
| Other | 24 | 1 | 1 | 1 |
| Total | 72 | 5 | 2 | 29 |

Among the 67 main-sample Peers events, three of 31 at 1000–1399
and two of 31 at 1400–1799 crossed the threshold, including one
severe case per band. Two of the 36 main-sample Moves only events
crossed it, including the newly identified severe case. No additional
case came from the supplement. The two builds agreed on the binary
0.10 decision in all 72 cases. SF19 ranked the played move first in
30 and SF18 in 31. They need not agree on the best continuation.
These related engines and the selected sample cannot establish
general equivalence or validate a player's true rating.

## Was the capture the reason?

Against every legal noncapture, the actual capture scored at least
0.10 better on both scales and both builds in two of the four original
substantial cases. Both were at 1000–1399. In the other two, each
build found at least one noncapture that scored higher on at least
one scale. The decline need not be explained by material alone.
The fifth, newly identified severe decline was outside the frozen
noncapture subset. Its alternatives are still untested.

The beginner control also had a legal noncapture. Both builds put
the played move's position at or above 0.95 on both scales. This
supports keeping that flag available. It cannot prove a sacrifice
was deliberate. A live warning cannot use what the opponent chose.

## Verification and next action

Freeze `5a759fd269737c4ad8e0b37c9555d50e25b4498f`, run and attempt
`ebe14d6a4a7042daa662e845b25e3005/7ca91445fbee44b88bcafc5c66f3efb9`.
[Main](train.json) and [replay](train-replay.json) took 165.116 and
165.088 seconds respectively with four single-threaded workers,
one build at a time. Each pass evaluated 303 history and move
requests per build. Each build needed 366 distinct searches after
sharing 159 requests. No exact-score recoveries. SF19 took about
53 seconds and SF18 about 35 per pass on this machine. These are
offline timings at a fixed node budget.

Both passes reproduced E474, E480 and E481. The [receipt](train-receipt.json),
normalized records, aggregates and paired 64,589-byte compressed
proofs matched. Four tracked JSON files total 225,145 bytes. All
647 tests and source and engine checks passed. No deviations.

Next check if information available immediately after the player's
move could identify any of the five cases without damaging the
12 targeted beginner flags. Include unselected and unpunished
exposures when measuring collateral cost. Keep the 500k labels
out of predictors and do not tune a threshold on five cases.
