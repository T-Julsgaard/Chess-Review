# E345 · June action values

2027-01-01 · [Protocol](plan.md) · **Prepared, no numerical results.**

The training-only study is ready for source freeze. Eleven synthetic
checks cover action costs, ties, thresholds, fold isolation, sampled
and weighted harms, and the risk of evaluating thresholds on the
players who set them. Synthetic success says nothing about the
accuracy of real game estimates. No real data, fitted model or
independent test has been evaluated for E345.

After freezing source and verifying D001 and D002 permission, run
the following sequentially from the repository root. The same HEAD
must remain active for both runs. Use the approved pinned source
via E281_SOURCE or the existing verification directory.

```powershell
$study = 'research/experiments/E345-action-values'
$source = if ($env:E281_SOURCE) { $env:E281_SOURCE } else { 'scratch/verify-d001-qJi4j5' }
npm.cmd --prefix $source run research:preflight -- D001 D002 --purpose train
node --test --test-concurrency=1 "$study/model.test.mjs"
node --max-old-space-size=6144 "$study/study.mjs" train main
& "./$study/replay.ps1" -Task train
```

Check each exit status before continuing. Compare the main and
exported run under `research/runs/E345/` for identical source,
receipt, parent and outcome digests, including compressed model
bytes. Report pooled held-out results before apparent calibration
and keep failed checks. This study has no July evaluation command.
