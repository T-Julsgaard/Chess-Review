# E353 · One-game strength with a monotone response to loss

2027-01-01 · [Frozen design](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json)

**Reject this replacement.** The score moved in the right direction
on every raw intervention. Error rose by 131 points among beginners
compared with E315. The combined intermediate average hid a loss of
35 points at 1000–1399 and a gain of 26 at 1400–1799. The predictor,
objective and training sample differ from E315, so this cannot isolate
the cost of monotonicity alone.

## Response to one improved move

Freeze the board evidence and all other moves, then substitute a top
score at the largest loss of at least 0.10. This checks a score
response at fixed positions. The game is not replayed from the edit.
All 2,242 eligible calibration games had higher continuous predictions
under the constrained model and none had a lower displayed estimate.
The table shows only the 2,068 eligible June games below 2000.
Rates use June inclusion weights, counts are observed.

| Method | Raw rises / falls | Displayed rises / falls | Displayed rise rate |
|---|---:|---:|---:|
| Current SF19 Moves only | 2,068 / 0 | 1,998 / 0 | 96.30% |
| E315 direct | 1,958 / 104 | 1,521 / 25 | 73.52% |
| Constrained | 2,068 / 0 | 1,772 / 0 | 84.51% |

The constrained model left 296 estimates tied after rounding. It
failed the requirement to match the visible response of both controls.

## Strength error before any intervention

Compare raw first-game estimates against each player's pregame
blitz rating. Values are mean absolute errors in points. Gains
compare the constrained model with E315. Intervals use 5,000
fixed-mix player draws without refitting. Bands overlap totals.

| Starting rating | Players | Current SF19 | E315 | Constrained | Gain vs E315 and 95% interval |
|---|---:|---:|---:|---:|---:|
| Below 800 | 45 | 514.3 | 413.6 | 553.0 | −139.4 [−176.0, −102.2] |
| 800–999 | 322 | 428.1 | 292.3 | 421.8 | −129.5 [−143.7, −114.6] |
| 1000–1399 | 750 | 317.9 | 196.0 | 230.7 | −34.7 [−44.4, −25.4] |
| 1400–1799 | 750 | 246.1 | 178.6 | 153.0 | +25.6 [17.2, 34.3] |
| 1800–1999 | 266 | 245.7 | 236.2 | 253.3 | −17.1 [−32.0, −1.5] |
| Below 2000 | 2,133 | 280.1 | 200.6 | 210.5 | −9.8 [−15.5, −4.1] |
| General | 2,317 | 284.3 | 218.7 | 231.8 | −13.1 [−18.5, −7.6] |

Switching models on unchanged games further lowered 393 raw and
355 displayed estimates already at or below target under E315.
A guarantee about improving a move within one model offers no
such guarantee when replacing a different baseline. Retain the
control and keep the performance and strength questions separate.

## Reproduction

The runs at `94035848` took 253 and 277 seconds. They matched the
28,600-byte model, inputs, code, observations and aggregate digests.
Each verified 334,251 training decisions for 10,445 first games,
locked the fit, then checked 73,171 decisions in 2,317 calibration
games. No new searches or independent evaluation.

Six synthetic checks cover the predictor whitelist, asymmetric harm
cost, deterministic fitting, each root under two fixed board contexts,
compact model verification, an artificial sparse game with an inverted
E315 split, grid ties, weights and missing support. The artificial
case drops 100 raw points under its inverted control and rises under
the constrained model. This checks direction only. The difference
between a favorable response and a more accurate estimate is central
to the study.

## Run and compare

From the repository root, replace `$revision` with the full commit
containing these sources. The default pinned source can be overridden
with `E281_SOURCE`. The two stages run sequentially.

```powershell
$study = 'research/experiments/E353-monotone-loss'
node --test --test-concurrency=1 "$study/controls.test.mjs"
& "./$study/replay.ps1" -Revision $revision
```

The runner repeats D001 D002 training preflight, synthetic checks
and guarded membership and score checks in each isolated export.
The first 36 games of each role give a cost projection. It prints
the frozen fit digest before reading the calibration partitions.
The joint E325 feature archive is verified separately on each pass.
Its calibration rows are excluded from fitting. No new engine
searches are needed.

Both output directories are printed beneath `research/runs/E353/`.
Compare run records, model, receipt and aggregate hashes before
reporting. Preserve separate timings. On interruption, rerun the
same revision into fresh directories. Record any failure and its
resolution before revising the protocol. Start with raw and grid
response, then inspect every protected band's error and counts of
further cuts. Even a completely monotone response can fail the
strength or protection tests.
