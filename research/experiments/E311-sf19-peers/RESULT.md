# E311 · A dedicated Stockfish 19 Lite performance model

2026-12-31 · [Interactive comparison](report.html) · [Frozen protocol](plan.md) · [Results](results.json) · [Fitted peers](models.json.gz)

**Advance the ending rule to independent performance testing only.** It passed
every planned development check for ranking two games. It tied Moves only
overall. None of the fitted peer estimates passed the separate strength test.
Keep the extension, its accuracy display, Model test and default engine unchanged.

## Which game was better?

In 1,179 pairs from the same players, the ending rule scored **66.24%**
versus **60.14%** for existing SF19 Peers. This is roughly six extra correct
choices per 100 comparisons, counting a tie as half. This test holds the
engine fixed. It cannot measure improvement over the default SF18 review.

| Display method | Higher for cleaner game | Ties | Score | Gain vs current in points (adjusted interval) | Gain vs WDL refit |
|---|---:|---:|---:|---:|---:|
| Recorded rating alone | 71 | 972 | 47.24% | | |
| Moves only | 754 | 54 | 66.24% | | |
| Current SF19 Peers | 680 | 58 | 60.14% | | |
| WDL refit | 686 | 49 | 60.26% | | |
| Accuracy | 757 | 55 | 66.54% | +6.40 (2.71 to 10.01) | +6.28 (2.54 to 9.97) |
| Ending rule | 757 | 48 | 66.24% | +6.11 (2.37 to 9.75) | +5.98 (2.25 to 9.67) |

The two new models replace the win/draw/loss statistic with the existing
SF19 move accuracy formula. The ending rule also sets aside certain moves
after the decisive error. WDL refit uses the identical training pool and
the old statistic. Its small gain suggests that the change in statistic
explains most of the improvement. Accuracy alone failed the ending check.
No claim of a difference between the two new models or superiority over
Moves only. Rounded displays use 50-point steps. Intervals use 20,000
paired resamples by player and 98.75% coverage per planned contrast.
Both models exceeded three points on the observed sample. The intervals
allow smaller gains.

The [D017 development panel](../../datasets/D017-longer-history/README.md)
contains 2,215 focal players below 2500. We used their first three games,
6,645 in total. For each player we selected the largest tactical error rate
gap of at least five percentage points. The [audit](../E294-decisive-mistakes/audit.mjs)
checks missed clean captures and avoidable exposure using legal moves,
independently of engine scores, rating and result. It can miss strategy and
misjudge sacrifices. This is a selected contrast on previously studied data.
We have no independent human labels.

| Starting rating or subset | Pairs | Current | WDL refit | Accuracy | Ending rule | Moves only |
|---|---:|---:|---:|---:|---:|---:|
| Same result | 530 | 57.17% | 57.55% | 60.09% | 59.81% | 62.08% |
| Unstratified | 721 | 59.99% | 60.40% | 66.64% | 66.44% | 66.37% |
| Below 800 | 43 | 58.14% | 58.14% | 62.79% | 61.63% | 61.63% |
| 800–999 | 207 | 60.14% | 59.42% | 71.50% | 70.29% | 64.25% |
| 1000–1399 | 335 | 60.00% | 60.30% | 65.37% | 65.82% | 67.61% |
| 1400–1799 | 433 | 61.55% | 61.89% | 65.24% | 65.13% | 66.28% |
| 1800–2499 | 161 | 57.14% | 57.45% | 67.08% | 66.15% | 67.08% |

All planned subsets cleared the two-point regression limit. The groups
overlap. Below 800 there were only 43 qualifying pairs, too few for a
strong conclusion. Restricting to the same game result left a smaller gain
of 2.64 points for the ending rule. These are descriptive checks.

## Where the score can mislead

We counted 506 endings where the best move had zero expected points for
at least three final decisions covering at least a quarter of the player's
decisions. An immediate drop from at least .35 to at most .10 and at least
ten decisions including that error had to precede the stretch. Compare
each estimate to its own prefix through the error. The last three columns
compare the entire game against current SF19 Peers across all 6,645 games.

| Model | Ending up ≥100 | Ending down ≥100 | Full game up ≥300 | Full game down ≥300 | Already below and fell further |
|---|---:|---:|---:|---:|---:|
| Current | 505 | 0 | – | – | – |
| WDL refit | 502 | 0 | 0 | 5 | 1,696 |
| Accuracy | 243 | 124 | 912 | 1,048 | 866 |
| Ending rule | 0 | 0 | 930 | 1,038 | 852 |

* Keeping the decisive mistake and excluding later moves made all 506
  prefix comparisons identical by design. This proves consistency under
  this rule. It cannot prove the prefix estimate is correct. The original
  unstratified check reproduced 326 large rises in 326 qualifying games.
* Of 2,847 current estimates below the rounded account rating, 852 fell
  further (29.9%). Below 800 this happened in 33 of 81. A poor game can
  legitimately score below the account. These are review priorities, not
  verified errors. In total 1,968 of 6,645 estimates moved at least 300
  points either way. That scale needs its own validation.
* In the unstratified sample, the rounded account rating was repeated in
  347 of 4,500 games for current Peers and 290 for the ending rule. A
  changed number alone does not establish improved accuracy.
* **Threshold risk.** A synthetic boundary check after registration used
  11 decisions of quality 80, one decisive error of quality 0 and three
  best moves of quality 100 with zero expected points. Adding a fourth
  such best move takes the suffix from 3/15 to 4/16. The cutoff activates
  and the rating input falls from 78.67 to 73.33 while full accuracy rises
  to 80. These are quality units. This example does not measure frequency
  or a change in Elo.

## Strength and distribution checks

[D004](../../datasets/D004-rating-prefix/README.md) supplied the 2,850
training games (5,700 sides, 414 qualifying endings) and 900 separate
development validation games (1,800 sides). We used the registered
20,000-node SF19 Lite observations with the same histories. No SF18
scores, new engine searches or new downloads. No locked scores were opened.
Every peer model had support for all validation and panel observations.
All ten percentile bins and effective sample sizes are in [results](results.json).
Current Peers matched the expected 130 rounded account displays out of
1,800. Both accuracy variants also produced 130 matches.

Conditioning the quality distribution on rating reduced continuous ranked
probability score versus an unconditional distribution by 1.47% for WDL
refit, 5.65% for Accuracy and 5.65% for the ending rule. Both accuracy
variants passed the 5% check with positive lower 95% bounds for the
improvement, resampling games. Each comparison uses its own quality scale.

For 150 designated players with a later outcome, lower losses are better.
The following test uses continuous ratings and half credit for draws.

| Forecast input | Log loss | Brier | Log loss gain vs account (95% interval) |
|---|---:|---:|---:|
| Recorded rating | 0.689 | 0.236 | – |
| Current SF19 Peers | 0.969 | 0.311 | – |
| WDL refit | 0.995 | 0.316 | −0.306 (−0.471 to −0.146) |
| Accuracy | 1.007 | 0.324 | −0.317 (−0.493 to −0.158) |
| Ending rule | 0.995 | 0.320 | −0.306 (−0.479 to −0.148) |

All fitted peers failed both point improvement requirements. Against
current Peers, the ending rule gained −0.026 nats (−0.170 to +0.109).
This small test favors keeping the recorded rating for forecasting. It
does not evaluate a dedicated multi-game strength estimator.

## Reproduction and next step

[Main run](train.json) · [Clean replay](replay.json) · [Runner correction](RUNNER.md)

Run `node research/experiments/E311-sf19-peers/verify-report.mjs` to
check both result hashes, all seven report groups and the synthetic
cutoff example without reloading any games.

The plan and model were frozen at `1e1ee44d`. An imported listener held
workers open. After isolating their entry point at `05b68767`, all five
synthetic tests passed. The two initial partial fits and both successful
runs produced identical compressed models (189,042 bytes). Inputs, code,
receipts and aggregate SHA-256 matched across the successful runs.

```text
8da47f625e14773da0955abf2c706b073f860ba8ea980ce2411c6870b14194d6
```

With the local guarded sources and E297 membership available, run D001
D002 train preflight in the pinned source root before the main command
in train.json. [Replay](replay.ps1) repeats preflight and tests in a
committed export. Each run used three legal audit workers. The main run
`train-1798671430097` took 208 seconds and `replay-1798671440506` took 209
under `research/runs/E311` and its clean verification export respectively.

**Next step** — freeze a comparison of the hard cutoff against gradual
weighting of decisions with little remaining opportunity. Require
stability across adjacent prefixes, keep decisive errors and recoveries,
and report downward changes separately for beginners. Before any release,
evaluate new blinded pairs including ordinary games, exceptional games
and model disagreements. Compare Moves only and current Peers throughout.
No reviewer invitations or external transfers were made.
