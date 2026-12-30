# E291 · Predicting errors and matching game conditions

2026-12-30 · Reproduced development screen · **No production change**

One setting for peer comparisons met the development criteria on
both Stockfish builds. It mixes the local peer distribution with
one conditioned on game length and average log legal choices.
See [E292](../E292-peer-confirmation/RESULT.md) for the frozen check.
No moves-only setting passed. [Finding](../../findings/F035-error-direction.md)

## Data and checks

[Plan](plan.md) at `0e366f16`. Development only. The D001/D002
guard checked 185 artifacts before use. No acquisition and no new
Stockfish calls. Both builds reuse 20,000-node observations with
identical histories and restrictions. D011 confirmation remains
closed. No player-facing scoring, promotion or human review.

- [D004](../../datasets/D004-rating-prefix/README.md) contributed
  2,850 training games and 900 validation games. [D011 reference](../../datasets/D011-beginner-peers/reference-scores.json)
  supplied only the 300 reserved D010 training games. The 4,050 games
  contain 8,100 disjoint player sides. Lichess blitz only. Development
  reports omit ratings of 2500 or more.
- Rebuild the E283 engine component in five whole-game folds using
  the previously selected settings, then apply the independent E284
  board model. For validation and the D010 reference use the frozen
  E284 estimate. E290 board features and the original E289 detector
  exclude these games. Both D004 and D010 have been used for earlier
  development. D004 validation informed earlier choices. This design
  measures feasibility and cannot provide an independent test.
- Each D010 target excludes its entire fold from fitting and the
  peer database. All 300 can contribute to scoring D004 validation.
  Check every peer against E290 and the baseline MAEs before scoring.
  The enriched sample contributes 263 of 284 below-800 and 297 of 375
  at 800–999. Only 21 and 78 respectively come from ordinary validation.
  There are 405 sides at 1000–1399, 726 at 1400–1799 and 565 at
  1800–2499 in the 1,795-side validation panel.
- Compare each engine separately. No estimates of precision from
  picking the best development setting. E284 is the moves-only
  control and E290 expanded the peer control. This is separate
  from comparisons to the shipped extension.

## Direction and size of errors

[First screen](results.json) and [full grid](alternatives.json.gz).
Use the plain residual to predict overestimation and the expected
absolute-error benefit of moving 150 points either way. Compare
trees and a four-feature smoother, with and without added beginner
examples. Vary threshold, scale, upward corrections and taper.
No rating, identity, score or opponent input to the strength estimator.
Each shift is shared between the plain and clock-aware routes. Overall
clock changes are bounded at 100 points.

Below 800 E284 MAE was 315.1 (SF19) and 314.4 (SF18). Predicted
ratings averaged 297.0 and 290.6 points high. The trees with added
examples guessed the sign of the plain error correctly 77.8% and
74.3% below 800, only 55.0% and 54.8% on ordinary games. Those are
conditional diagnostics. A constant downward prediction also has
an advantage within a group defined by low actual rating. Expected
benefit from lowering by 150 was positive for only 36 and 33 of
the 284 below-800 sides. Among those, mean actual plain MAE benefit
was 134.7 and 150.0 points, much larger than the predicted 10.2 and
8.8. The beginner slice is identifiable for evaluation only.

Positive numbers give reductions in MAE against recorded rating.
The protected rows require no loss in either intermediate band,
800–999 or overall validation, ≤5 points of loss above 1800, and
≤1 percentage point growth in false sub-800 estimates at 1000–1799.
The full gate additionally requires a 30-point gain below 800,
improved absolute bias and a gain without clocks.

| Development choice | <800 | 800–999 | 1000–1399 | 1400–1799 | 1800+ | Ordinary |
|---|---:|---:|---:|---:|---:|---:|
| SF19, greatest beginner gain | 4.88 | 2.20 | 3.19 | −0.83 | −0.67 | 0.18 |
| SF18, greatest beginner gain | 5.13 | 2.64 | 1.95 | −0.98 | −0.25 | 0.28 |
| SF19, protected | 2.35 | 0.92 | 1.60 | 0.11 | −0.21 | 0.35 |
| SF18, protected | 3.10 | 0.74 | 0.40 | 0.01 | −0.01 | 0.22 |

All four rows use trees with additional beginner data. On the 21
ordinary below-800 players the protected gains were 0.79 and 1.07.
None of 432 settings per engine cleared the full screen.

The [exploratory follow-up](supplement.md) fit a small regularized
model directly on smoothed absolute loss, comparing weights and
penalties for harming each intermediate group. No [direct setting](direct-grid.json.gz)
among 64 per build protected the groups while improving below 800.
The most aggressive gains of 128 and 131 below 800 came with about
94 points of harm at 1400–1799 and 50–52 overall. Do not select
that tradeoff. An estimate of long-term strength from one game
remains noisy. Separate performance recognition from rating prediction.

## Peer distributions

659 beginner performances in 359 games. The original 16 opponent
balancing variants per build used joint rating and gap cells or
matched gaps within rating cells. Even the best pooled reductions
were effectively zero. This does not exclude other sampling effects.

The [context follow-up](context-results.json) tested 18 variants.
Three passed on SF19 and six on SF18. Exactly one passed on both.
Within the existing nearest 180 plus ties, mix uniform and Gaussian
weights equally with bandwidths 0.65 on log(1 + decisions) and 0.5
on mean log legal choices. Retain the original 900–1000 taper.
Require at least 30 effective peers. Minimum support was 94.3.
All 1,736 eligible sides at 1000+ were unchanged per build.

| Build and band | E290 CRPS | New CRPS | Reduction | Summed fifth error, percentage points |
|---|---:|---:|---:|---:|
| SF19 below 800 | 2.3111 | 2.2633 | 2.07% | 7.04 → 5.99 |
| SF19 800–999 | 1.7735 | 1.7573 | 0.92% | 2.13 → 1.87 |
| SF19 pooled | 2.0052 | 1.9753 | 1.49% | 4.25 → 3.64 |
| SF18 below 800 | 2.1815 | 2.1462 | 1.62% | 8.10 → 7.75 |
| SF18 800–999 | 1.6407 | 1.6275 | 0.81% | 3.20 → 1.87 |
| SF18 pooled | 1.8738 | 1.8510 | 1.21% | 5.31 → 4.40 |

CRPS evaluates the predicted distribution of the observed two-curve
quality. Lower is better. The last column adds absolute deviations
from 20% for each tail. On D004 validation alone, reduction was only
0.87% and 0.78%, with summed tail error unchanged on SF19 and worse
by 0.61 percentage points on SF18. Some of these game conditions
can result from the player's choices. Conditioning could hide an
exceptional short game. No independent human performance test here.

Projected 242 and 192 new games for a true 1% CRPS reduction, using
the paired standard deviation of centered game totals divided by mean
sides per game, 80% power, two-sided family-wise 5% for both engines.
This approximation does not ensure precise tail frequencies. E292
increases the sample to 500 games and uses one focal side per game.

## PC cost

Intel Core i7-14700K, Node 26.13.0. Milliseconds per game for board
and moves-only rows, per player for peers. Primary run, with warm-up
for prediction and peer queries. Board extraction includes both board
feature sets. Peer queries include both control and candidate after
building the sorted index once (about 5 ms). No additional engine
searches. Two simultaneous reproductions can affect timing.

| Component | Samples | Median | p95 |
|---|---:|---:|---:|
| Board extraction | 4050 | 6.98 | 12.29 |
| Trees on cached predictors, SF19 / SF18 | 900 | 0.090 / 0.089 | 0.103 / 0.105 |
| Smoother on cached predictors, SF19 / SF18 | 900 | 0.712 / 0.710 | 0.927 / 0.982 |
| Indexed peer control, SF19 / SF18 | 99 | 0.164 / 0.162 | 0.389 / 0.188 |
| Indexed peer comparison, SF19 / SF18 | 99 | 0.189 / 0.188 | 0.348 / 0.225 |

[Board samples](prepare-timing.json), [model timings](study-timing.json),
[peer timings](followup-timing.json) and [peer rerun](followup-replay-timing.json).
The tree bundle alone was about 28 KB compressed per build. Loading
earlier models, underlying predictors, parsing, browser memory, UI
and slower PCs are outside this microbenchmark. The <1% end-to-end
target remains unverified.

## Reproduction and restart

[Inputs](prepare.json) and [clean replay](prepare-replay.json) agree
on 5,091,398 compressed bytes of identifier-free [rows](rows.json.gz).
Guard with the same snapshot and verify metadata before loading.
[First run](study.json) and [replay](study-replay.json), [follow-up](followup.json)
and [replay](followup-replay.json) agree on the result hashes and all
alternatives. Timings are intentionally separate. The 12-game pilot
passed. Primary stages took 243, 68 and 42 seconds respectively.
Two aborted checks preceded completion. JSON converts negative zero
to zero, so compare serialized peer hashes (`db2fcd03`). Include
changed-estimate frequency for exact baseline parity (`1002d49b`).
Neither changed a gate. The original grid stays frozen.

Run from repository root with the pinned snapshot. Each stage can
be run separately from its committed inputs. Stop between stages or
interrupt and restart the current one. Receipts under
`research/runs/E291/`. No E291 jobs active.

```powershell
$replay = './research/experiments/E291-error-direction/replay.ps1'
& $replay -Task prepare
& $replay -Task study
& $replay -Task followup
```

The previous isolated branch and checkout were absent. All changes
are research only on local main. Next, check the single frozen peer
candidate on D012. For moves only, retain E284 and investigate how
much single-game error remains when more games by the same players
are available for independent validation. No product claims.
