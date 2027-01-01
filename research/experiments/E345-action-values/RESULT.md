# E345 · Individualized corrections reduce harm but still miss the goals

2027-01-01 · [Protocol](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json)

**Retain B.** The primary adjustment kept the E315 three-game
average for every one of the 2,317 calibration players. There was
no qualifying threshold pair in any training fold or the full
calibration sample. Apparent and held-out primary effects were
both zero because both policies deferred. Neither qualified as an
active improvement. The same happened without the individual cut
veto, and when training without the penalties. This rules out only
the two fitted proposals and 196 threshold combinations per
proposal tried here.

## What the rejected proposals show

Using 10,445 June training players, learn the utility of a 50, 150 or
300 point change in either direction. A separate regressor for each
change sees only history features. Both objectives share the same
training weights. The protected objective penalizes middle-band
harm and reductions of already-low estimates. First evaluate each
objective's best positive proposal without additional thresholds.
June calibration histories are distinct from training. Numbers
are mean absolute errors weighted to their original rating mix.

| Band | B | Current SF19 | Plain proposal | Protected proposal | Protected error on display vs B |
|---|---:|---:|---:|---:|---:|
| Below 800 | 395.3 | 451.5 | 192.0 | 265.1 | — |
| 800–999 | 294.6 | 404.2 | 184.8 | 253.6 | — |
| 1000–1399 | 161.1 | 256.5 | 171.3 | 169.1 | 169.9 vs 162.1 |
| 1400–1799 | 138.5 | 164.5 | 163.4 | 141.2 | 141.1 vs 138.7 |
| 1800–1999 | 225.0 | 190.3 | 157.3 | 186.7 | — |
| Below 2000 | 169.1 | 212.4 | 166.2 | 164.0 | — |

The protected proposal kept 130 of the 197 points of potential
E321 gain below 800, but only 41 of 136 at 800–999. Both middle
bands still got worse on raw and displayed error versus B. Counts
are sampled players. The plain proposal made 1,050 cuts, including
294 further raw and 334 further visible cuts. Penalties reduced the
total to 308, including 45 further raw and 59 further visible cuts.
For the protected proposal, 574 displayed estimates moved closer
and 218 moved farther away, including 70 by at least 100 points.
The direction of a change alone cannot establish its benefit.

## Verification

The 11 synthetic checks include cost assignment, thresholds, fold
isolation, sampled and weighted harm, and rounding. The five
validation folds contain 467, 451, 458, 453 and 488 players. June
was used in earlier experiments. This is a development result.
No July data, new searches or extension changes. Avoid tuning this
grid further. Test new information with the same baseline and
separate raw and displayed protections.

At `7f72e823` D001 D002 training preflight and paired June input,
receipt, model, threshold and output digest checks passed. The first
two jobs overlapped (306 and 302 seconds). Each fitted one regressor
at a time on one CPU. To follow the run note's sequential order
I repeated the clean export after the main job had finished. It
took 286 seconds and reproduced both hashes again. The retained
replay is the later sequential one. For reproduction keep HEAD
fixed and use the same pinned source.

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
