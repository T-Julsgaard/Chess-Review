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
at the registered revision. Freeze this fit before the separate
July check. No parameter selection from July. No production changes.
