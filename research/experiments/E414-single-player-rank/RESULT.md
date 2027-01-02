# E414 · Single-player conversion of a learned rank

2027-01-02 · [Plan](plan.md) · [June aggregate](train-results.json) · [Main](train.json) · [Replay](train-replay.json) · [Frozen pair](models.json.gz)

## June development lock

**The signal passed the transfer gate. Safety failed.** The individual
forecast preserved the average benefit of [E413](../E413-rank-pace/RESULT.md)
without needing anyone else from the evaluation panel. It lowered
1,654 displays already at or below recorded rating. None were in
either beginner band. Raw scores had 2,443 such cuts, one at 800–999.
The 348 lowered rounded ties can overlap with the displayed count.

B averages E315 direct forecasts for three games. Both new models
learn the player's rank and convert it to that scale using earlier
out-of-fold predictions from their training population. Plain includes
time control. Pace adds 12 clock summaries. All 77 histories without
usable clocks get the plain prediction in both arms. Targets are exact
blitz ratings before game three. These are strength comparisons.
They do not measure performance in any single game.

| Third rating | Players | B error | Plain error | Pace error | Display gain vs B [95% limits] | Further cuts / cuts | ≥100 better / worse |
|---|---:|---:|---:|---:|---:|---:|---:|
| Below 800 | 63 | 397.98 | 379.73 | 371.79 | 26.19 [7.14, 45.24] | 0 / 32 | 20 / 6 |
| 800–999 | 363 | 277.59 | 267.61 | 258.96 | 18.63 [10.64, 26.31] | 0 / 162 | 85 / 37 |
| 1000–1399 | 2,902 | 164.11 | 155.46 | 152.30 | 11.80 [9.27, 14.34] | 90 / 1,253 | 476 / 294 |
| 1400–1799 | 4,118 | 129.40 | 121.94 | 119.01 | 10.40 [8.33, 12.38] | 802 / 1,540 | 606 / 311 |
| 1800–1999 | 1,496 | 230.32 | 223.23 | 222.36 | 7.96 [4.57, 11.33] | 464 / 504 | 224 / 142 |
| 2000–2499 | 1,058 | 352.04 | 341.50 | 340.04 | 12.00 [8.27, 15.97] | 298 / 298 | 160 / 80 |
| All | 10,000 | 185.20 | 176.96 | 174.19 | 11.01 [9.66, 12.32] | 1,654 / 3,789 | 1,571 / 870 |

The last column counts changes in absolute error, measured separately
in both directions. Of 870 severe losses (8.70%, 95% limits 8.16–9.27%),
484 also lowered an already-low or tied estimate further. At 1000–1399
that subset numbered 29 and at 1400–1799 it numbered 234. Averages
mask this harm. Neither beginner target passed (87.63 and 67.47
required on display). Below 800 also lacks 100 players.

Raw gains were 25.87, 20.13, 11.81 and 10.16 in the first four bands.
Timing added 2.77 [2.11, 3.43] points overall after rounding. All eight
ordering contrasts cleared zero. For 800–999 versus 1000–1399 the
correct order rose from 79.11% with B to 81.42% plain and 82.68%
with pace. The pace output averaged 1512.88 with SD 204.44 versus
1512.52 and 205.50 for B. Four pace outputs hit the training limits.
Compared with the cohort exchange, 3,066 displays differed and only
six differed by at least 100 points. Mean absolute difference was
15.36 points. Neither approach guarantees the same distribution in
a different population.

Two clean June exports of `022ee5b7` reproduced E410 and E413, all
held ranks, conversion tables, estimates, receipts and model bytes.
Each passed six synthetic checks. All 10,000 isolated scores agreed
after JSON roundtrip and reversed order. Times were 78.58 and 79.45
seconds on one logical CPU. The model pair takes 336,595 bytes.
Five retained June files total 463,446 bytes. [Rerun](plan.md#reproduction)
at the registered revision. This lock preceded the separate
July check. No parameter selection from July. No production changes.

## July result on separate players

[July aggregate](test-results.json) · [Main](test.json) · [Replay](test-replay.json) · [Admission](test-receipt.json)

**Average improvement replicated. Individual safety failed.** Freeze
the models from June and score 8,000 different general July players
without recalibration or access to the other test forecasts. All
six bands improved on the mean of three E315 forecasts. This is a
research baseline, separate from the current extension. Timing
accounted for 3.40 [2.65, 4.16] of the 12.77 points saved overall.
The clock-free model captured the rest. Neither alternative is
approved for release.

| Third rating | Players | B error | Plain error | Pace error | Display gain vs B [95% limits] | Further cuts / cuts | ≥100 better / worse |
|---|---:|---:|---:|---:|---:|---:|---:|
| Below 800 | 116 | 400.19 | 380.79 | 372.60 | 27.59 [12.50, 43.10] | 0 / 59 | 33 / 9 |
| 800–999 | 431 | 281.44 | 270.79 | 264.99 | 16.45 [9.28, 23.44] | 0 / 191 | 88 / 42 |
| 1000–1399 | 2,559 | 167.39 | 153.80 | 150.35 | 17.04 [14.39, 19.60] | 95 / 1,112 | 500 / 189 |
| 1400–1799 | 3,026 | 127.45 | 121.06 | 118.06 | 9.39 [7.12, 11.63] | 547 / 1,089 | 386 / 244 |
| 1800–1999 | 1,039 | 226.51 | 222.44 | 218.05 | 8.47 [4.43, 12.58] | 310 / 330 | 153 / 97 |
| 2000–2499 | 829 | 363.00 | 351.24 | 349.67 | 13.33 [8.93, 17.61] | 225 / 225 | 135 / 54 |
| All | 8,000 | 189.75 | 180.38 | 176.98 | 12.77 [11.33, 14.23] | 1,177 / 3,006 | 1,295 / 635 |

Raw gains in the first four groups were 30.24, 17.53, 17.21 and
9.63. The two beginner targets were 93.61 and 67.47 before rounding,
93.82 and 67.77 on display. The policy protected intermediate
averages but fell well short of both beginner requirements.

### Who lost ground?

At 1400–1799, 547 already-low or tied estimates fell further,
including 182 where the absolute error rose by at least 100. At
1000–1399 those counts were 95 and 24. Across all players 635
(7.94%, 95% limits 7.35–8.55%) had errors rise by at least 100,
of whom 356 started at or below the rating and fell further.
There were 243 cuts from rounded ties, potentially overlapping
with the 1,177 further cuts. Before rounding, 1,777 of 4,157 cuts
started at or below the rating. No such cuts were observed among
the 547 beginners, although 51 beginners lost at least 100 points
of accuracy. Avoid interpreting absence of one kind of error as
general protection.

### Does the ordering carry over?

| Beginner vs intermediate | B | Plain | Pace | Pace gain vs plain in percentage points [95% limits] |
|---|---:|---:|---:|---:|
| Below 800 vs 1000–1399 | 89.67% | 91.76% | 93.19% | 1.43 [0.54, 2.37] |
| Below 800 vs 1400–1799 | 97.94% | 98.70% | 99.01% | 0.32 [−0.12, 0.76] |
| 800–999 vs 1000–1399 | 77.35% | 78.71% | 79.99% | 1.28 [0.72, 1.85] |
| 800–999 vs 1400–1799 | 93.80% | 95.38% | 96.06% | 0.68 [0.43, 0.95] |

All four comparisons improved over B with lower limits above
zero. One of the four timing comparisons remains uncertain, so
the broader discrimination test failed. Timing was unavailable for
111 people (108 clock gains and three time controls). Pace averaged
1492.13 with SD 218.37 versus 1494.13 and 217.25 for B. Three pace
scores fell below the conversion support and used the lowest knot.
Nine plain scores were clamped. Intervals use 5,000 paired player
draws with fits held fixed. D026 has previous research uses.
This is transfer to separate Lichess blitz players, without evidence
of reliability on other sites, bots or isolated games.

### Reproduction and decision

Two July exports of `6026c977` verified the frozen June fit first,
then membership, roster exclusions, prior projections and the E405
timing digest. They reproduced all 24,000 general game histories,
the full clock cache, results and individual predictions. Six tests
passed per export. Times were 188.41 and 186.25 seconds on one logical
CPU. Four July JSON files total 195,487 bytes. The two identical
600,396-byte clock caches are in ignored storage under
`research/runs/E414/f8001c5e0a2540f99651e8443d7a55ff`.
[Rerun](plan.md#reproduction) at the two listed revisions. No new
searches, downloads or production changes.

Retain the training-only scale and measured ordering gain for
research. Return to June. Isolate upward changes from downward
ones and measure how much of the gain survives protecting every
existing low display. Count large harms and gains for the plain
model as well as pace. Do not select thresholds on July.
