# E315 · Moves only and exceptional performances

2026-12-31 · [Interactive results](report.html) · [Plan](plan.md) · [Model](models.json.gz) · [Blind review guide](../../../docs/benchmarks/2026-12-30-engine-retirement/BLIND.md)

**Keep both candidates in research.** The sequence model reduced
average error on the two intermediate bands and on the dedicated
beginner samples. It still placed almost everyone above 800, including
1,215 of 1,217 players starting below 800. The conservative alternative
barely reduced the beginner problem. Neither protected all players
whose estimated ratings were already too low.

A second question concerns exceptional games. High peer percentiles
often lined up with finding mate. The association weakened when we
controlled for game result. We prepared a local blind comparison for
48 pairs. No human judgments, invitations, external uploads or changes
to the extension.

## What we trained

[Training run](train.json) · [Clean replay](train-replay.json) · [Summary](train-results.json)

We reused the first three games in each of 2,215 [D017](../../datasets/D017-longer-history/README.md)
development histories, 6,645 games and 8,860 people. One player's
history and opponents always stayed together. Folds 0–3 supplied
10,632 player-games for training. The first focal game for 443
other people in fold 4 supplied the conservative adjustment.
Training participants are disjoint from all reported evaluation groups.

* **Moves only** is the shipped SF19 prediction. **E284** is the earlier
  plain research model with no move clocks. It also supplies one input
  to the new model.
* **Sequence** predicts the recorded pre-game Lichess blitz rating.
  Its 240 depth-four trees use 118 features including the second and
  third largest losses, clusters of errors in contested positions,
  steady stretches, later opportunities, development and piece safety.
  The input includes the base time control and increment. It excludes
  player identities, ratings, opponent search scores, results, clock
  traces, future games and the independent tactical judge. This tests
  the whole recipe. It cannot attribute gains to one feature.
* **Cautious** only lowers the shipped prediction if it exceeds the
  sequence estimate plus 462.77 points. That allowance was the one-sided
  95% residual quantile in the held-out development fold. Coverage can
  change in different populations.
* All methods used the same 20,000-node SF19 Lite observations.
  The sparse path reproduced the dense E283 features and E284 predictions
  on the fixed pilot and parity subset. No extra engine searches were
  needed. Board features still cost CPU time. No production timing claim.

## Accuracy of strength estimates

One focal game per person. The three samples use different players.
They have been inspected in earlier studies, so treat these as
diagnostics. D019 general overlaps the D019 bands. D020 and D021
remain separate. Columns show mean absolute error in rating points.
Gain is the reduction relative to shipped with a paired 95% percentile
bootstrap interval from 20,000 player resamples, seed 311.

| Sample | People | Moves only | E284 | Sequence | Cautious | Sequence gain |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| D020 below 800 | 1,217 | 485.2 | 380.7 | 391.6 | 474.4 | 93.5 [79.0, 107.9] |
| D021 800–999 | 720 | 420.2 | 314.5 | 289.7 | 409.5 | 130.5 [113.7, 147.2] |
| D019 general | 1,200 | 292.7 | 231.0 | 222.0 | 287.9 | 70.7 [59.4, 82.3] |
| D019 below 800 | 564 | 467.2 | 383.6 | 388.5 | 456.8 | 78.7 [56.6, 100.6] |
| D019 800–999 | 830 | 405.3 | 314.8 | 289.6 | 397.7 | 115.7 [100.1, 130.9] |
| D019 1000–1399 | 946 | 320.1 | 232.5 | 202.2 | 312.4 | 117.9 [105.3, 130.4] |
| D019 1400–1799 | 1,004 | 243.3 | 196.1 | 171.0 | 239.3 | 72.3 [60.8, 84.0] |
| D019 1800–2499 | 316 | 308.4 | 274.6 | 305.3 | 306.4 | 3.1 [−18.7, 24.8] |

The sequence candidate passed the preset average-error and middle-band
false sub-800 checks against shipped. Comparisons against E284 are
mixed. Sequence was 10.9 worse below 800 on D020 (interval for gain
−17.7 to −4.0), 24.8 better at 800–999 on D021 and 30.7 worse at
1800–2499 on D019. In the general group it improved by 9.1 over E284.
The cautious option gained just 10.8 and 10.7 on the dedicated panels,
short of the required 30 and 20.

### What the averages conceal

Bias is prediction minus recorded rating. Large errors are raw differences
of at least 300. Further cuts are drops in an existing display that was
at or below the rounded account. Both displays round to 50. Hurt counts
any increase in absolute error, including crossing the target.

| Sample | Bias before → sequence | High by 300+ | Low by 300+ | Further cuts / eligible | Hurt / total |
| --- | ---: | ---: | ---: | ---: | ---: |
| D020 below 800 | +459.5 → +391.6 | 840 → 791 | 13 → 0 | 0 / 124 | 464 / 1,217 |
| D021 800–999 | +386.8 → +284.9 | 436 → 323 | 13 → 0 | 1 / 86 | 207 / 720 |
| D019 general | +8.5 → −63.6 | 281 → 99 | 238 → 240 | 217 / 610 | 441 / 1,200 |
| D019 1000–1399 | +236.1 → +130.5 | 426 → 186 | 51 → 20 | 45 / 224 | 277 / 946 |
| D019 1400–1799 | +13.7 → −71.2 | 175 → 20 | 154 → 144 | 170 / 500 | 356 / 1,004 |
| D019 1800–2499 | −250.7 → −295.5 | 7 → 0 | 126 → 149 | 119 / 262 | 156 / 316 |

D020 sub-800 displays fell from 143 to two. The model pulls estimates
inward, reducing many very large errors while failing to locate the
lowest ratings. It also underestimates stronger players. On D019
overall the direct model further reduced 337 already-low raw estimates
and 338 rounded estimates. Cautious still reduced two of each. Neither
passed the zero-harm safeguard. A correct average cannot protect a
particular individual.

## Can we recognize an exceptional performance?

We repeated [E314](../E314-fresh-800/RESULT.md) on all 2,160 D021
games. The original methods reproduced the counts of wins and ties,
and the same exceptional flags. Then we used separate legal checks
without search scores. A positive game delivers mate with no missed
or avoidably offered mate in one. A negative game has at least one of
these mistakes. We found 399 positive games and 578 negatives, including
172 with a miss and 412 with an avoidable offer. Categories overlap.
We took the first positive and first negative per person.

The same-result check chooses the first eligible match within that
constraint. It can select a different pair. The material check compares
a game with no adverse captures against a same-result game with at
least one realized clean material loss. It overlaps E314's labels.
Each column below awards half credit for ties and uses at most one
comparison per player. Percentages are descriptive.

| Signal | Capture gap 529 | Exceptional 95 | Mate 163 | Same-result mate 54 | Found vs missed 56 | Material 182 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Moves only | 65.22 | 66.84 | 63.80 | 62.96 | 56.25 | 55.77 |
| E284 | 64.46 | 69.47 | 53.37 | 57.41 | 53.57 | 59.89 |
| Sequence | 65.41 | 71.58 | 57.06 | 62.96 | 59.82 | 65.66 |
| Cautious | 65.69 | 65.79 | 62.88 | 59.26 | 53.57 | 55.49 |
| Current SF19 Peers | 58.79 | 60.00 | 58.59 | 55.56 | 55.36 | 55.77 |
| Hard cutoff | 65.22 | 67.37 | 63.80 | 44.44 | 47.32 | 60.16 |
| Smaller swings | 66.92 | 67.37 | 66.87 | 50.00 | 50.89 | 60.44 |
| Peer percentile | 67.86 | 66.32 | 68.10 | 48.15 | 48.21 | 60.44 |

The unrounded peer percentile ranked 111 of 163 positive games higher,
but only 26 of 54 with equal results. Only 49 of the original 163 pairs
already had equal results. Delivering checkmate implies winning, and
opportunities vary. A single missed mate need not outweigh every other
decision. This is weak evidence for a claim about a whole game's quality.

Sequence won 66 of the 95 exceptional comparisons and tied four.
It flagged 53 cleaner games at least 300 above the rounded account and
zero worse games at least 300 below. It still flagged 29 pairs in the
wrong direction versus 43 with shipped Moves only. In this sample, the
peer percentile flagged 17 high and 14 low using the outer tenths, with
seven opposite pairs. Thresholds differ. Keep absolute predictions and
exceptional performance labels separate.

## Blind review status

The matching procedure stopped before terminal positions, matched the
number of nonforced decisions and recalculated all judgments and
forecasts using only the visible moves. Of 529 eligible pairs, one
became too short, and 52 of 95 originally exceptional pairs lost that
status. Among the remaining candidates were 43 still exceptional,
92 other disagreements between hard and smaller, and 393 controls.
We selected 24, 12 and 12 respectively by fixed hashes. Control and
disagreement cases can include pairs that changed after truncation.

Three counterbalanced assignments and a private key are local under
`research/runs/E315/kit-review/`. The deterministic public packet and
private prediction hashes matched the clean replay. Reviewer order
and assignment tokens are separately randomized. Never give a reviewer
the private key or predictions. The offline pages show boards and moves.
They omit the names, ratings, engine, result and study category.
A finish may still be inferable. This deliberately enriched sample
cannot measure the population prevalence of exceptional games.

[Reviewer instructions and limits](../../../docs/benchmarks/2026-12-30-engine-retirement/BLIND.md)
describe the questions and qualification rules. Collect all three
complete responses before comparing predictions. Exclude practice,
non-independent and recognized cases. Require a strict majority of
eligible votes, at least two agreeing and both presentation orders
supporting the same judgment. No agreement or missing evidence means
unresolved. Ties in human ordering are separate. Report the denominator,
order bias and agreement for each question. Only a decisive classification
enters the corresponding comparison. No answers exist yet.
Automated page tests used synthetic moves in a simulated DOM.
Native browser layout and file download prompts remain unverified.

## Verification and recovery

[General and mixed](D019-results.json) · [Below 800](D020-results.json) · [800–999](D021-results.json) · [Offline comparison](report.html)

Plan and training code at `bff57cfe`. Evaluation code and model
registered in `72e491ff` before scoring. Results at `ee9ca30a`.
The D001 D002 guarded source preflights checked 185 artifacts per
purpose. Both runs verified selection, code, score inventories, inputs,
model and aggregate hashes. The 56,647-byte model and all three result
files matched byte for byte. Run records link source and artifact hashes.

| Stage | Workspace | Clean export |
| --- | ---: | ---: |
| Fit | [330 s](train.json) | [329 s](train-replay.json) |
| D019 | [132 s](D019.json) | [140 s](D019-replay.json) |
| D020 | [85 s](D020.json) | [85 s](D020-replay.json) |
| D021 | [186 s](D021.json) | [184 s](D021-replay.json) |

With the approved pinned source, frames and E297 exclusion roster
available, replay individual stages from the repository root. Each
[replay](replay.ps1) runs its preflight. The final command verifies
the published aggregates, embedded evidence and all 14 offline views
without opening any games.

```powershell
$study = 'research/experiments/E315-moves-recognition'
& "./$study/replay.ps1" -Task train
& "./$study/replay.ps1" -Task D019
& "./$study/replay.ps1" -Task D020
& "./$study/replay.ps1" -Task D021
node research/experiments/E315-moves-recognition/verify-report.mjs
```

The existing kit came from `D021-main-1798677639762`. Keep that run
and the original assignments. For local scoring only, after human
review and D001 D002 test preflight, pass the completed files as
arguments. Omitting responses prepares a new kit only in a new
directory. Never regenerate assignments while collecting votes.

```powershell
npm.cmd --prefix scratch/verify-d001-qJi4j5 run research:preflight -- D001 D002 --purpose test
if ($LASTEXITCODE) { throw 'Preflight failed' }
node research/experiments/E315-moves-recognition/kit.mjs D021-main-1798677639762 kit-review response1.json response2.json response3.json
```

**Next** — [E316](../E316-rating-spread/RESULT.md) tests the compressed
range and asks whether the tactical signal repeats on a separate
group. Keep the blind study pending. No candidate can establish
long-term strength from one game.
