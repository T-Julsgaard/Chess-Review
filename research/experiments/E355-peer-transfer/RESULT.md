# E355 · The Peers ranking depends on how games are compared

2027-01-01 · [Protocol](plan.md) · [Results](test-results.json) · [Main](test.json) · [Replay](test-replay.json)

**Transfer remains unresolved.** Among general players below 2000
only 20 balanced comparisons had no severe incident in either game.
The protocol required 40. Only 29 broad-tail pairs qualified against
a minimum of 30 for the separate E350 check. The primary point
estimate also went against RMS. Preserve the controls and investigate
why the measures disagree before recommending a replacement.

## Same players, different questions

Use D018, a previously studied sample with both Stockfish builds.
Choose one pair per player using only SF18 evidence before scoring
with SF19. The primary contrast counts expected-score losses of
at least 0.10 from win, draw and loss estimates (WDL) per eligible
opportunity. Require similar decision and opportunity counts and
an incident-rate gap of at least five percentage points. The
fixed-curve comparison uses the same filters with expected scores
derived from centipawn evaluation. The legal audit looks for tactical
mistakes using board rules. Each can pick different pairs.

Ordering credit on the displayed SF19 ratings, using each game's
recorded account, with half credit for ties. The general sample
below 2000 has 1,070 players. Intermediate checks also allow
supplementary players. Rows overlap.

| Criterion | Pairs | Current | E313 | Fresh | RMS | E350 boost |
|---|---:|---:|---:|---:|---:|---:|
| Balanced WDL | 399 | 86.47% | 79.20% | 78.32% | 76.44% | 76.32% |
| Same result | 247 | 85.43% | 77.13% | 75.30% | 72.67% | 72.47% |
| No severe incident | 20 | 85.00% | 62.50% | 60.00% | 60.00% | 60.00% |
| WDL without balance filters | 953 | 86.15% | 85.41% | 84.89% | 84.05% | 84.00% |
| Fixed curve | 516 | 83.14% | 84.40% | 84.69% | 87.60% | 87.60% |
| Legal audit | 560 | 59.64% | 62.68% | 63.30% | 64.02% | 63.93% |
| Balanced WDL at 1000–1399 | 153 | 86.60% | 81.05% | 80.72% | 80.07% | 80.07% |
| Balanced WDL at 1400–1799 | 222 | 87.61% | 79.50% | 78.38% | 76.58% | 76.35% |

Of 399 primary comparisons, RMS had 285 wins, 40 ties and 74
reversals. E313 had 298, 36 and 65. The RMS difference was
−2.76 percentage points with a descriptive paired 95% interval
[−5.26, −0.13]. With a fixed account, RMS scored 76.19% and
E313 78.45%. On the 29 broad-tail comparisons both RMS variants
placed 12 cleaner games and one other game at least 300 points
above the rounded account. All primary games had peer support.

## Why this matters

Among 201 general players below 2000 with both a primary comparison
and a legal-audit comparison, the two selected exactly the same
pair in the same order 29 times and in opposite orders 41 times.
They picked different pairs for the other 131. Even restricting
attention to the 399 primary pairs, the board audit agreed by
at least five percentage points in 53 and disagreed in 67. The
remaining 279 lacked a large directional gap. A stronger legal
audit result cannot establish an improvement on every criterion.
Separate the effect of changing the selected games from the effect
of changing the definition on identical games.

## Verification

The two committed exports at `94035848` took 253 and 201 seconds
on one CPU, matching input, pair-selection and result hashes.
Both checked 5,160 games from 1,720 players, 335,164 plies and
165,841 focal decisions per build. No new searches. The two
engines share positions and evaluation conventions. The sample
has prior exposure. These results cannot establish agreement
with human reviewers or decide which engine to ship.
