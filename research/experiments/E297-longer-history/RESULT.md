# E297 · Extra history helps, but who gets hurt?

2026-12-30 · Development only · **Unresolved for beginners**

[Plan](plan.md) · [D017](../../datasets/D017-longer-history/README.md)
· [Results](results.json) · [Finding](../../findings/F041-longer-history.md)

## Takeaway

Three more games reduced average error on the same 1,500 general
players. Gains were 14.8 points with clocks (adjusted interval
10.6 to 19.0) and 13.6 without (9.4 to 17.9). **Both comparisons
remain unresolved** under the plan. There were 57 players below
800, short of the required 75. Only two came from the general
group. One window, no extra enrollment. No selective reduction
met the safety and usefulness requirements.

These are engine-free development comparisons. One player's unit
is six consecutive eligible games, one time control, no repeated
opponents or accounts across groups. [Eligibility and sample
counts](../../datasets/D017-longer-history/README.md). Predict
the pre-first Lichess blitz rating. Clock data were usable in
13,198 of 13,290 games and complete across all six for 2,124
players. Missing clocks fall back to board-only. The predictor
does not use identities, ratings, opponent ratings or results.
With rating keeps supplied strength separate. No game ranking
or personal best is validated by these strength targets.

## Where history helps

Mean absolute error, with clocks / clocks hidden. The same
E290 predictor supplies each per-game estimate. Compare means
across one, three and six games. The final column is a different
six-game model fitted directly to the target, described below.

| Starting rating | Players | First game | Three games | Six games | Direct six |
|---|---:|---:|---:|---:|---:|
| General | 1,500 | 235.7 / 237.6 | 197.8 / 201.4 | 183.0 / 187.8 | 169.7 / 174.5 |
| Below 800 | 57 | 408.0 / 461.4 | 400.8 / 442.4 | 396.2 / 435.0 | 423.3 / 449.8 |
| 800–999 | 284 | 332.1 / 373.8 | 321.2 / 359.7 | 317.3 / 352.7 | 309.4 / 330.6 |
| 1000–1399 | 583 | 243.5 / 246.3 | 210.6 / 214.4 | 200.1 / 204.0 | 188.0 / 196.6 |
| 1400–1799 | 856 | 193.1 / 190.9 | 151.7 / 151.6 | 133.5 / 134.9 | 129.4 / 131.5 |
| 1800–2499 | 435 | 271.0 / 277.6 | 238.8 / 248.5 | 225.9 / 237.5 | 199.4 / 205.5 |

General weights are one per general player, zero for added players.
Band results include both. Two primary mean differences use
20,000 paired player draws, seed 297, two-sided 97.5% intervals
each. Other analyses are descriptive. All bands improved in mean
error from three to six. Below 800 the gains were only 4.6 / 7.4
points and the remaining errors were overwhelmingly upward.

General errors ≥300 fell from 341 to 271 with clocks and 352 to
304 without clocks. The extra games helped 868 / 862 players
and worsened 632 / 638. Among the general sample, 284 / 313
estimates already at or below target fell further when averaged
over six games. Longer histories cannot guarantee individual
protection. Even six games may not capture stable strength.

## Fitting to history

Five folds by focal player, assigned in hash order separately
within each sample. Train on four and predict the fifth. The
direct regressor sees general training players only. It averages
board features and uses the frozen predictions, their dispersion
and, for six games, means of both halves. The clock route carries
timing through the frozen timed estimates. Both use the same
fixed boosted model settings. The three-game direct counterpart
scored 193.8 / 198.8 in general but 528.8 / 572.8 below 800.
The six-game direct model was the best overall by error and still
worse below 800 than averaging. Do not select by general error alone.
This is **not** a head-to-head comparison with E284 or the shipped
method. The player mix, inputs and required number of games differ.

## Does additional evidence tell us when to cut?

For the same three-game starting estimate, classify whether it
overshoots by at least 100. Train on all four training folds
including additional strata. No stratum input. Scores are not
population probabilities. Among general players, comparing clear
overshoots against already-low or correct cases, ordering accuracy
(AUC, ties half) rose from 0.64 to 0.74 in each clock route.
This excludes small positive gaps only for AUC. All players
remain in the action test. Each action subtracts 75 points.

| Clocks | Evidence | Threshold | Cuts | Already low | Crossings | Helped | Worsened | General gain | Under-800 gain |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Available | 3 | .80 | 25 | 2 | 1 | 23 | 2 | 0.22 | 7.89 |
| Available | 6 | .80 | 68 | 2 | 4 | 65 | 3 | 0.50 | 26.32 |
| Available | 6 | .90 | 17 | 0 | 1 | 17 | 0 | 0.10 | 9.21 |
| Available | 6 | .95 | 9 | 0 | 0 | 9 | 0 | 0.05 | 5.26 |
| Hidden | 3 | .80 | 29 | 2 | 2 | 27 | 2 | 0.13 | 7.89 |
| Hidden | 6 | .80 | 111 | 7 | 5 | 101 | 10 | 0.90 | 32.89 |
| Hidden | 6 | .90 | 32 | 2 | 1 | 30 | 2 | 0.00 | 10.53 |
| Hidden | 6 | .95 | 11 | 1 | 0 | 10 | 1 | −0.05 | 2.63 |

Counts cover all 2,215 players, gains are per player within
each named group. A crossing can still help. At .80 with six
games, added error among worsened cases totaled 186.4 / 613.4
points. The stricter three-game rules acted on at most five
players. Cutting everyone worsened general error by 10.2 / 12.4.
[All thresholds](results.json) were frozen. No tuning. A setting
with no observed harms and few actions cannot establish safety.
No follow-up confirmation of these cuts is justified.

## Decision and progress

Retain the six-game direct estimator as a development benchmark.
Do not deduct from an estimate or advertise a personal rating
improvement. Keep the known rating unchanged. A useful next test
is whether measuring loss in already-decided positions improves
game ranking for both methods. This is separate from rating cuts.

After nine studies since E289, 21,771 new games from 28,703
distinct accounts including opponents, across different roles.
D017 contributes 13,290 games and 15,505 accounts. No new
Stockfish observations in E297. No outreach or production changes.

## Reproduce

Source and overlap amendment at `783a9ca6` and `d5a9fa55`,
prior membership traversal fixed at `255071d3`, plan at
`8b57a08e`, acquisition inventory at `fdbd2351`, exclusions at
`684915b7`, [code](model.mjs) and [comparisons](metrics.mjs)
at `ae49c5f1`, membership at `8f8121e9` and [features](features.json)
at `fa2cd0cc`. [Clean rebuild](features-replay.json) verified the
same 6,210,680 compressed bytes and checkpoint hash. [Fitting](train.json)
and [clean replay](replay.json) took about 43 seconds each and
produced identical aggregate results. Keep receipts and caches
as described in [D017](../../datasets/D017-longer-history/README.md).

From the repository root in PowerShell, each clean export runs
its own purpose-specific preflight. Compare the result SHA-256
with [the original run](train.json). No registration overwrite.

```powershell
$dir = 'research/experiments/E297-longer-history'
node --test "$dir/*.test.mjs"
foreach ($task in 'prior','panel','features','study') {
  & "./$dir/replay.ps1" -Task $task
}
```
