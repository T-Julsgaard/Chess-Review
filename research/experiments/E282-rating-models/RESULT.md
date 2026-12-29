# E282 · Single-game rating research

2026-12-29 · [Protocol](plan.md) · [Held-out results](results.json) ·
[Development results](development.json) · [Score inputs](../../datasets/D004-rating-prefix/README.md)

**Decision — retain production unchanged.** Both engines improved prediction
of a player's recorded Lichess blitz rating on games with clock annotations.
Both also improved prediction of the distribution of game quality among
peers. Turning a peer percentile into rating points did **not** reliably
improve prediction of a later result over keeping the recorded rating.
The primary moves estimators break on missing clocks and still understate
strong play. Neither candidate is ready for general use.

## What this means for the player

The complaint is plausible. We cannot reconstruct their exact review.
There are three ways to get misleading results.

1. With a recorded rating, the current method converts a percentile into
   a change in rating points. A player near the middle of the comparison
   group can land in the same 50-point display band. Before P012, too few
   peers could also return the original rating directly.
2. In the local P012 baseline, insufficient support switches the player to
   the moves-only estimator. That estimator has no knowledge of the 3200
   header. With ten perfect choices on an authored opening, raising the
   header from 3021 to 3022 switches SF19 from 3666 to 2563 (3650 to 2550
   on screen). SF18 switches from 3362 to 2665 at 2717 to 2718. Exact values
   vary by position. This is a method change at a support boundary.
3. Moves-only rating predicts a human account label. A handful of perfect
   moves may be easy or forced. There is no validated conversion from an
   engine line to human strength. The highest held-out rating was 2714.
   No fresh bot or 3200-strength human test was available.

### What the player sees

The [display audit](display.json) uses development games only. It applies
the app's 0–5000 clamp and nearest-50 rounding to both the estimate and
the account rating for comparison. The visible account number itself may
be unrounded. Compare the same player sides under each method.

| Engine | Sides | Current in same band | Proposed in same band | Both models rank in top 10%, current → proposed same band |
|---|---:|---:|---:|---:|
| SF19 | 1800 | 130 (7.2%) | 1025 (56.9%) | 0/85 → 22/85 |
| SF18 | 676 | 38 (5.6%) | 412 (60.9%) | 0/56 → 24/56 |

The proposed adjustment would **increase** the appearance of a frozen
rating. Exact equality with the unrounded header was rarer (2 → 23 SF19,
2 → 10 SF18). The field `sameRounded` in the research JSON measures changes
below half a point. Only display.json checks the actual 50-point bands.
This exploratory check describes the local P012 baseline and human games.
It cannot estimate the prevalence of the uninstall issue on other versions.

For review, separate **how exceptional was this game** from **what is my
likely account rating**. A supported percentile, decision count and method
label directly address the first question. With too few peers, say so and
show concrete move evidence. With top engine play outside the human sample,
show the number of top or near-equivalent choices and avoid a precise human
rating. These product recommendations need user testing before adoption.

## Moves-only rating

1,350 untouched games, 2,700 player sides, all eligible and scored on both
engines. Lower mean absolute error (MAE) is better. The primary models were
selected by development MAE from 16 candidates per engine. Both selected
Huber regression with penalty 10, transition 250 and clock annotations.

| Engine | Current MAE | Same recipe refit | New MAE | Reduction vs current, 99.5% interval | Within 200, current → new |
|---|---:|---:|---:|---:|---:|
| SF19 | 284.51 | 261.32 | 231.44 | 53.07 [41.93, 64.00] | 42.8% → 50.3% |
| SF18 | 278.49 | 257.87 | 230.64 | 47.85 [36.75, 58.82] | 44.0% → 49.9% |

Both passed the registered gates for this sampled population. Gains over
the same recipe refitted on identical data were 29.88 [20.98, 38.86] and
27.24 [18.64, 35.82]. The point estimates cleared the 25-point threshold.
The lower bounds cleared zero. They do not establish a minimum 25-point
gain over a refit. The training median scored 298.94. New root mean squared
errors were 289.58 and 289.11. Signed biases were +0.74 and −3.39.
The 90th percentile absolute errors were still 474 and 469 points.

| Recorded blitz rating | Games / sides | SF19 MAE current → new | SF18 MAE current → new |
|---|---:|---:|---:|
| Under 1000 | 97 / 158 | 412 → 414 | 397 → 402 |
| 1000–1399 | 374 / 671 | 317 → 261 | 307 → 260 |
| 1400–1799 | 574 / 1064 | 234 → 157 | 233 → 158 |
| 1800–2199 | 378 / 692 | 280 → 242 | 270 → 240 |
| 2200–2499 | 61 / 99 | 398 → 408 | 401 → 415 |
| 2500+ | 10 / 16 | 536 → 589 | 535 → 604 |

Games can contribute different sides to two bands. Gains concentrate in
the middle. At 2200–2499 the primary estimates averaged 408 and 415 points
too low. At 2500+ the direction is concerning but the sample falls below
the 50-game minimum. At the other extreme, estimates under 1000 averaged
409 and 394 points too high. No prespecified adequately represented
subgroup crossed the harm limit. See all groups including unresolved
increments, colors, months and decisions in results.json.

Short samples improved on average. For 10–14 decisions (87 games, 157
sides), errors fell from 347 to 265 and 341 to 260. For 30+ decisions
they fell from 273 to 221 and 267 to 219. More data within the chosen
training set helped modestly. With 25/50/100% of training games the
development MAEs were 234.89/232.80/230.02 and 233.34/233.24/229.58.

### Clock sensitivity blocks general use

Every held-out side had usable clock data. The separate models trained
without clock annotations scored 241.19 and 240.67 MAE on the same games.
That is promising secondary evidence. They still use the time control.
It does not establish accuracy on actual clockless games.

Masking the clocks at inference in the primary models instead produced
MAEs of **2095 and 2617** before UI clipping. [Coefficient audit](coefficients.json)
shows why. Clock coverage averaged 96.52% with a 1.71 percentage point
standard deviation. Omitting the first move's timing makes coverage
closely track length even for complete clocks. Zero coverage is far outside
training support. Its fitted contribution alone moves the prediction down
2093 and 2611 points relative to average coverage. Never send missing
clocks through this model. A subsequent study should decouple completeness
from game length and test a separate route on genuinely incomplete clocks.

### Authored stress tests

| Raw estimate | SF19 shipped / no-clock | SF18 shipped / no-clock |
|---|---:|---:|
| 10 top choices | 2563 / 2248 | 2665 / 2171 |
| 11 top choices | 2732 / 2265 | 2691 / 2191 |
| 50 top choices | 3320 / 2871 | 3304 / 2793 |
| 10 tied alternatives | 1598 / 1884 | 1652 / 1786 |
| 10 small losses | 1535 / 1455 | 1582 / 1562 |

The separate no-clock model reduced the SF19 jump at the first
middlegame decision, yet it still rewarded exact top matches over tied
moves. The primary models on the ten-choice fixture without clocks
returned 247 and −303. The 30/50-decision fixtures repeat position features
for sensitivity testing. These fixtures have no true human rating.
Saturated positions and low-loss alternatives remain important failures.
The proposed context formula alone would return 3202 / 3204 at 3200 on
the perfect opening. The effective peer counts are only 1.8 / 4.0, so that
numerical proximity is not evidence that the estimate is trustworthy.

## Contextual method

### Peer quality improved

The selected models use rating bandwidth 200 and mix 1 for the game
conditions. The continuous ranked probability score (CRPS) measures how
well the predicted distribution covers observed quality. Lower is better.
SF19 uses fixed-node WDL quality. SF18 uses depth-16 game accuracy. Compare
within each row only.

| Engine | Games / sides | Marginal | Shipped | New | Reduction, 99.5% interval |
|---|---:|---:|---:|---:|---:|
| SF19 | 1350 / 2700 | 2.0062 | 1.9676 | 1.7227 | 0.2449 [0.1997, 0.2925] |
| SF18 | 675 / 1350 | 4.5628 | 4.4367 | 3.8385 | 0.5982 [0.4677, 0.7311] |

Both cleared the 5% threshold, improving 12.4% and 13.5%. Development
CRPS at 25/50/100% was 1.778/1.749/1.736 and 4.342/4.161/4.090.
No held-out sides were below the existing peer support requirement.
The candidate distribution had effective sample size below 20 on 45
SF19 and 158 SF18 sides. Those predictions were included in all metrics.
A better average distribution does not establish reliable tail percentiles.
Observed positions are partly shaped by earlier play. This comparison conditions on positions observed during the game.

### The adjusted rating failed the follow-up test

One later rated game for each of 450 disjoint test players. Lower log
loss is better, with draws weighted as half wins. The baseline uses the
pregame rating from the index game. The only other rating is that of the
later opponent. The fitted maximum shifts from 300 out-of-fold training
pairs were 86.42 and 96.61. Typical absolute adjustments on all test sides
fell from 217.74 to 21.27 points and from 227.55 to 18.14 points.

| Engine | Keep recorded | Current adjustment | Candidate | Gain over recorded, 99.5% interval |
|---|---:|---:|---:|---:|
| SF19 | 0.69502 | 0.92366 | 0.69494 | 0.00008 [−0.00904, 0.00944] |
| SF18 | 0.69502 | 0.88420 | 0.69079 | 0.00423 [−0.00395, 0.01232] |

The candidate beat the current adjustment by 0.22872 [0.12509, 0.34498]
and 0.19341 [0.08948, 0.30635]. Brier scores for recorded/current/new
were 0.24089/0.30211/0.24084 and 0.24089/0.29232/0.23881. Neither
candidate cleared 0.01 nats over retaining the recorded rating. Both
intervals include zero. SF19 also missed positive development gain.
This is inconclusive about small persistent changes. A later result is
noisy, and a one-game performance description need not predict a future
result. A prospective change to displayed rating units needs its own
evidence. Do not equate larger movement with better measurement.

## Scope, evidence and next decisions

- 5,100 full games, 900 later results, 11,100 distinct players. Training,
  development and final roles had 2,850/900/1,350 index games. No player
  crosses groups. Final players were disjoint from D001–D003.
  These are CC0 Lichess standard blitz samples from three archive prefixes
  in June–August 2026. Selection includes repeat accounts for later outcomes,
  so it is not representative of the whole rating pool. Provisional status
  is unknown. All roles share months. Follow-ups have a later start time,
  not necessarily the very next game. No Chess.com, bot, cross-pool,
  rapid, bullet, 960 or calendar-period transfer is established.
- The [registered plan](plan.md) fixed the targets, practical thresholds,
  stopping rule and subgroup protections. Intervals use 10,000 paired
  resamples of games or triplets with seed 282 and 99.5% two-sided coverage
  for ten primary contrasts. Both colors stay together. The level applies
  to those contrasts only. No-clock, stress and display results are
  descriptive. The display and coefficient audits were added after seeing
  the development clock failure. They used no test roles or new tuning.
- The [clock-time literature](https://arxiv.org/abs/2409.11506) supports
  testing timing as a signal. A different sample and split make its
  headline MAE unsuitable as our baseline. [Chess.com's Game Rating
  explanation](https://support.chess.com/en/articles/10773754-how-is-game-rating-calculated-in-game-review)
  also flags uncertainty in bot games with large rating gaps. Neither
  source supplies labels or code for this study.
- Next evidence should be fresh and deliberately cover the tails, short
  games, true clock gaps and the relevant platform. Separate tests of
  performance interpretation from skill prediction. Require stable
  behavior across support boundaries and matched near-best choices.
  No further tuning on this test sample. No production authorization.

## Reproduction and resource use

Registration and the pilot happened before the fits. Plan 5f2717ad,
D004 cfe1cf2a, collector 8f428b3e and candidate grid 0b48a3b3.
The original D001+D002 guard admitted 185 artifacts via the pinned
8be6edde snapshot. The 12-worker pilot projected 2.72 active hours and
124,836,621 bytes. The manual stop after 40 jobs preserved all 40 hashes.
An engine timeout stopped the next session at 11,021 jobs. Resume
completed all 12,151 jobs at 20:53 local time. No budgets changed.

Local raw run `research/runs/E282/collection-v1` with fingerprint
`52626dd46cfd6beb80a34af4f8af52c016e3639a9fc4aac694c165f33f922edd`.
The completed checkpoints recorded 1,263,717 search calls, 119,989 cache
hits, 30.84 worker-hours and 129,255,670 bytes. Interrupted work is
excluded. Registration 5dd2b953 verified 847,362 plies. See the [score
inventory](../../datasets/D004-rating-prefix/observations.json) and
[decoder](compact.mjs) for the 10,409,895-byte replay representation.

- [Train](train.json), revision 24dcea85, 222.56 s, peak 867 MiB.
  Selection and [models](models.json.gz) frozen at 65fa9855 before test.
- [Test](test.json), 164.21 s, peak 698 MiB. [Clean replay](replay.json),
  219.93 s, peak 875 MiB. Both used 65fa9855. The clean export independently
  refitted the models and reproduced the development and test JSON exactly.
  The replay and original were scheduled independently after freeze. No
  result was used to change either run. SHA-256 of the unrounded test JSON
  was `e2c24d75e929a95de2d53d0d831d4a13fbf7165afef101f4d92d9ca88a37d3eb`.
  Reproduction checks computation. Scientific evidence comes from the
  fresh players. The replay is not a second population.

Use Node 26.13.0 and the [D003 snapshot instructions](../../datasets/D003-paired-prefix/README.md).
From the repository root, `./research/experiments/E282-rating-models/replay.ps1`
runs preflight, exports committed inputs into an empty location under
`research/runs/E282`, runs 16 focused tests and repeats the frozen study.
Compare the printed hash to the one above. No new engine searches.
To reproduce the separate development audits, use the same snapshot with
D001 D002 train preflight, then run `node research/experiments/E282-rating-models/explain.mjs`
and `node research/experiments/E282-rating-models/display.mjs`. Receipts
are kept per run. Runtime, memory and run identifiers can vary.
