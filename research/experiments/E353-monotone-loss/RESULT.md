# E353 · One-game strength with a monotone response to loss

2027-01-01. [Frozen design](plan.md). **Prepared for June evaluation.**
No real data or engine run in preparation. No new strength or player
protection claim. The previous E348 outcomes are comparison checks.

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
