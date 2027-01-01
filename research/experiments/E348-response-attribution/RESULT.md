# E348 · June response attribution

2027-01-01 · [Protocol](plan.md) · **Prepared, no real game results.**

Seven synthetic checks cover the frozen intervention, additive
attribution, rounding, weighted subgroups and an artificial 118-field
first game. Raw feature contributions agree with exhaustive averaging
over 288 permitted orders on three small test cases. The synthetic
tree deliberately has an inverted split. It establishes no frequency
or mechanism in the real model.

After source freeze, run the commands below sequentially from the
repository root, checking each exit status before continuing. Use the
same revision and approved source for both runs. The task name
`train` denotes June development permission. No learner is fitted.

```powershell
$study = 'research/experiments/E348-response-attribution'
$source = if ($env:E281_SOURCE) { $env:E281_SOURCE } else { 'scratch/verify-d001-qJi4j5' }
npm.cmd --prefix $source run research:preflight -- D001 D002 --purpose train
node --test --test-concurrency=1 "$study/metrics.test.mjs"
node --max-old-space-size=6144 "$study/study.mjs" train main
& "./$study/replay.ps1" -Task train
```

Compare run records and aggregate hashes under `research/runs/E348/`
and in the export. Report original sample counts and weighted rates
separately. Check raw and displayed drops, severe cases, competing
input effects and how many new declines each diagnostic ablation
introduces. No intervention on users' reviews is authorized by this
diagnostic.
