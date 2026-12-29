# E287 · What survives switching the reviewing engine?

2026-12-29 · Reproduced. **Reject the combined count as a more stable
measure. Keep the strength model in research.** The engines often
agree that a particular move was costly, even when they rank different
moves as the largest loss. That distinction is worth showing in the
[offline preview](preview.html). No production change.

## Test of move agreement

The [plan](plan.md) fixed the comparison before sampling. The 160
ordinary games contained 10,707 nonforced decisions. For each player
we counted how often Stockfish 19 and 18 disagreed on whether a move
qualified, then averaged the two players within each game. Broadening
first choices to include exact ties and small losses **increased**
disagreement from 14.34% to 15.79%. The reduction was −1.46 percentage
points (95% interval −2.49 to −0.42, 10,000 paired game resamples,
seed 287). We required at least +3 and a positive lower bound.

The share gap compares each player's percentages, ignoring which moves
qualified. Opposing changes can cancel. Both columns show first choice
alone → combined, in percentage points. Rating bands and the short
slice draw from all 270 games and overlap the ordinary sample.

| Sample | Games / players | Move disagreement | Absolute share gap |
|---|---:|---:|---:|
| Ordinary | 160 / 320 | 14.34 → 15.79 | 5.33 → 5.63 |
| Below 1000 | 22 / 40 | 9.72 → 12.69 | 4.98 → 6.23 |
| 1000–1799 | 164 / 316 | 13.61 → 15.43 | 6.14 → 6.02 |
| 1800–2199 | 66 / 103 | 16.32 → 16.75 | 5.85 → 5.85 |
| 2200–2499 | 52 / 81 | 18.67 → 15.52 | 5.80 → 5.03 |
| 2500+ | 0 / 0 | — | — |
| 10–14 decisions | 71 / 129 | 11.51 → 14.55 | 7.50 → 7.25 |
| All (enriched) | 270 / 540 | 14.60 → 15.49 | 5.95 → 5.86 |

The short slice exceeded the two-point harm limit on move disagreement
(+3.04). No other group with at least 40 games breached either limit.
Below 1000 and 2500+ remain unresolved. All 2200+ players here were
2200–2499. Their improvement cannot rescue the failed primary test.

| Ordinary decisions | First | Other tie | Small loss | Changed mate or wide gap | Other |
|---|---:|---:|---:|---:|---:|
| SF19 | 4116 | 69 | 2404 | 2017 | 2101 |
| SF18 | 4097 | 67 | 2476 | 1595 | 2472 |

[Classification](measure.mjs) checked every included decision against
both loss curves (≤0.02), excluding changed mates and gaps above 100
centipawns. The mean share outside was 39.28% and 39.15%, above the
10% minimum. These counts describe the search at a specified budget.
A small loss does not establish that the moves are equivalent.

**One useful moment to review.** On ordinary games the engines picked
the same largest loss for 238/320 players (74%). Of 312 players whose
largest SF19 loss exceeded 0.10 on at least one curve, 293 (94%) also
exceeded 0.10 at that position on SF18. In reverse it was 298/308
(97%). Across all such moves, 1,401 were shared out of 1,828 on SF19
and 1,723 on SF18. The first comparison tests rank, the second tests
severity. Neither measures agreement with an independent expert.

## Strength prediction, descriptive

Each cell gives mean absolute error / signed bias (prediction minus
recorded Lichess blitz rating) in points, in this order **shipped
Moves only · frozen E284 with available clocks · E284 with clocks
hidden**. All sides are scored before display rounding or eligibility
filters. Hiding clocks cannot reproduce the population missing clocks
in practice. These are secondary observations without a promotion test.

| Sample | Games / players | SF19 | SF18 |
|---|---:|---|---|
| Ordinary | 160 / 320 | 272.5 / +97.6 · 205.6 / +50.9 · 204.6 / +49.0 | 274.8 / +95.6 · 206.0 / +48.8 · 208.6 / +47.7 |
| Below 1000 | 22 / 40 | 459.7 / +421.6 · 298.2 / +285.0 · 326.8 / +316.9 | 451.6 / +410.9 · 293.8 / +280.1 · 328.4 / +313.8 |
| 1000–1799 | 164 / 316 | 277.5 / +72.2 · 202.1 / +44.9 · 198.1 / +44.0 | 283.3 / +70.5 · 209.1 / +47.2 · 207.3 / +46.3 |
| 1800–2199 | 66 / 103 | 255.3 / -218.1 · 237.4 / -174.9 · 237.7 / -184.8 | 245.2 / -203.0 · 233.6 / -175.1 · 233.8 / -183.8 |
| 2200–2499 | 52 / 81 | 410.9 / -388.5 · 306.8 / -288.0 · 325.0 / -311.7 | 434.3 / -420.8 · 317.4 / -301.9 · 336.9 / -326.2 |
| 2500+ | 0 / 0 | — | — |
| 10–14 decisions | 71 / 129 | 313.5 / -42.1 · 219.9 / -23.5 · 222.2 / -19.1 | 311.3 / -30.3 · 234.2 / -18.7 · 234.5 / -14.4 |
| All (enriched) | 270 / 540 | 306.7 / -26.4 · 231.7 / -29.2 · 234.2 / -32.8 | 311.2 / -30.2 · 236.3 / -30.3 · 240.8 / -33.6 |

On ordinary games E284 reduced error by about 67 points on SF19 and
69 on SF18. Even with clocks, predictions averaged 288 and 302 points
low at 2200–2499 and roughly 280 points high below 1000. A single
offset would move one extreme the wrong way. On 10–14 decisions,
error fell by about 94 and 77 points, despite worse move agreement.
Better prediction of recorded strength does not tell a player how
exceptional their game was. The peer comparison was not refitted or
revalidated here.

To isolate engine sensitivity we also rounded to 50 points after
clamping to 0–5000. Each entry gives the **mean absolute difference
between engines / number differing by at least 200** for identical
players. [Full metrics](results.json) include exact matches and tails.

| Sample | Games / players | Shipped | E284 | E284 hidden clocks |
|---|---:|---:|---:|---:|
| Ordinary | 160 / 320 | 76.1 / 20 | 43.4 / 0 | 46.1 / 1 |
| Below 1000 | 22 / 40 | 93.8 / 4 | 47.5 / 0 | 53.8 / 0 |
| 1000–1799 | 164 / 316 | 82.0 / 29 | 45.4 / 1 | 47.9 / 1 |
| 1800–2199 | 66 / 103 | 84.0 / 11 | 42.7 / 1 | 45.6 / 2 |
| 2200–2499 | 52 / 81 | 76.5 / 8 | 40.1 / 0 | 38.9 / 0 |
| 2500+ | 0 / 0 | — | — | — |
| 10–14 decisions | 71 / 129 | 98.8 / 22 | 52.3 / 2 | 54.3 / 2 |
| All (enriched) | 270 / 540 | 82.4 / 52 | 44.3 / 2 | 46.6 / 3 |

## Evidence and resume state

- [D007](../../datasets/D007-decision-evidence/README.md) held out 540
  distinct players from June–August 2026. New people, same period.
  Quotas yielded 160 ordinary, 50 upper and 60 short games. No unused
  eligible elite games remained. No inference to 3200, bots or other
  platforms. D007 is now exposed. Never use it to fit or tune.
- Registered plan `5cf9cfa0`, panel `8e7349c4`, evaluation `9404db40`,
  preview `c5fb0d62`, [observations](../../datasets/D007-decision-evidence/scores.json)
  `f3250ef6`. Each build reviewed 16,064 plies at 20,000 nodes with
  full history and cold resets, up to 12 workers. The 12-game pilot
  per build projected 4.05 minutes and 4,312,773 bytes. Collection
  took 455 seconds including cache work, 46,213 searches, 5,916
  reused results and 4,261,008 checkpoint bytes. All 540 game/build
  reviews finished. Retain the compact scores for replay.
- [Test](test.json) and [clean export replay](replay.json) verified
  legal moves and returned byte-identical [results](results.json) in
  48 and 50 seconds. This checks analysis from frozen observations,
  without repeating engine searches. From the repository root with
  the guarded snapshot and E284 frame cache, run
  `& ./research/experiments/E287-decision-evidence/replay.ps1`.
  Outputs and receipts remain under `research/runs/E287/`. The prior
  isolated branch and checkout were absent. All changes are scoped to
  research on local main.
- [Preview](preview.html) uses 48 synthetic E285 lines only.
  [Fixture reconstruction](fixture.mjs) matched and [browser checks](browser.mjs)
  passed all 384 line/build/width combinations including navigation,
  flipping and switching reviewers. This is a demonstration of the
  sensitivity problem. No player testing or outreach has taken place.

**Next step** — use the [human review plan](comprehension.md) to test
whether players can interpret a specific loss without confusing it with
an account rating or an accusation. Keep the components separate.
For strength research, reserve new-period elite games before fitting
any further correction and test both underestimation and false high
estimates. No jobs remain active.
