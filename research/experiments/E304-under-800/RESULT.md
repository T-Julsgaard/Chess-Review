# E304 · Independent confirmation below 800

2026-12-30 · Reproduced · **The evidence condition passed. No numerical change.**

[Plan](plan.md) · [D020](../../datasets/D020-under-800/README.md)
· [Finding](../../findings/F048-under-800.md) · [Results](results.json)
· [Walk through the mechanism](../E301-short-reviews/report.html)

All **120 of 120** eligible SF19 contextual estimates rose by
at least 100 points after including a final stretch in which
the best move always had zero expected points. The median gain
was **300** and 50 (41.7%) crossed from at or below the rounded
account rating to above it. This compares the published formula
on two lengths of the same game. It does not show that the
earlier score was correct or establish an individual strength.

## What was confirmed?

1,217 different focal players below 800. No earlier players or
opponents through [D019](../../datasets/D019-beginner-evidence/README.md).
No pooling with the 65 earlier cases. Each account appears once.
As in E302 and E303, require a drop from at least 0.35 to at
most 0.10 expected points followed immediately by a final
stretch of at least three nonforced decisions where even the
best move has exactly zero expected points. That stretch must
cover at least 25% of decisions. Only cases with ten earlier
decisions enter the primary comparison. SF19 found 202 strict
cases, 82 with insufficient prior decisions, leaving 120 (9.9%
of all 1,217 games). SF18 found 177 strict cases with 108
eligible for Moves only.

| Criterion | Required | Observed |
|---|---:|---:|
| Eligible cases | ≥75 | 120 |
| Rise of at least 100 | ≥90% | 100%, Wilson 95% interval 96.9–100% |
| Median rise | ≥150 | 300 |
| Crossed above recorded | ≥20% | 41.7% |

The [general comparison](../E303-beginner-evidence/RESULT.md)
and this beginner confirmation are distinct. The combined
conditions select games where the arithmetic makes a rise
likely. The size of that rise and its frequency are informative.
The test cannot establish user benefit, independent preference,
causality or how well a different calculation would perform.

| Window | Players | Eligible | Up ≥100 | Crossed | Median |
|---|---:|---:|---:|---:|---:|
| June | 943 | 91 | 91 | 38 | 300 |
| July | 130 | 15 | 15 | 9 | 250 |
| August | 144 | 14 | 14 | 3 | 325 |

June dominates. Month splits are descriptive only. Of 215
strict games on either build, 164 agreed and 51 differed.
Four were won and nine drawn. The search did not settle the
human result. The warning should explain limited information,
without claiming that a game was lost.

## Why protect the other method?

| Estimate | Compared | Up | Down | Unchanged | Up ≥100 | Down ≥100 | Median change |
|---|---:|---:|---:|---:|---:|---:|---:|
| SF19 contextual | 120 | 120 | 0 | 0 | 120 | 0 | +300 |
| SF19 Moves only | 120 | 34 | 63 | 23 | 15 | 44 | −50 |
| SF18 Moves only | 108 | 26 | 64 | 18 | 13 | 45 | −50 |

Each engine uses its own qualifying cases. No fixed-node proxy
for SF18 primary context. The separate one-game strength
comparison used all 1,217 players and E303's frozen ranges.
Values are SF19 / SF18. Large errors are at least 300 points.
Already low counts additional cuts to shipped predictions at
or below actual. Coverage uses the prediction-band range.

| Model | Mean absolute error | Bias | Large errors | Already low | Coverage | Mean width |
|---|---:|---:|---:|---:|---:|---:|
| Shipped Moves only | 485 / 472 | +460 / +435 | 853 / 818 | Reference | 58.3% / 61.7% | 1366 / 1447 |
| E284 without clocks | 381 / 376 | +370 / +363 | 715 / 725 | 15 / 16 | 72.0% / 73.8% | 1131 / 1138 |
| E284 with available clocks | 351 / 346 | +334 / +327 | 650 / 655 | 22 / 19 | 75.8% / 78.3% | 1169 / 1208 |

E284 reduced errors on average but further reduced 22 of 98
and 19 of 132 already-low predictions. No promotion. Keep
the recorded rating separate, avoid a false impression of
single-game precision, and test the disclosure in a local
browser prototype, with no new engine calls.

## Verification

[Main](test.json) and [clean replay](replay.json) at `8ccea841`
took 116 and 115 seconds. Both matched on code, artifacts,
calibration, receipts, and result SHA-256
`a2a0e866c1f5a9037244538e227fb092428231013638b2d400213d3476be2a25`.
[Replay](replay.ps1) runs data preflight, exports committed
sources, and writes distinct outputs under `research/runs/E304`.

```powershell
$dir = 'research/experiments/E304-under-800'
node --test "$dir/*.test.mjs"
& "./$dir/replay.ps1" -Task panel
& "./$dir/replay.ps1" -Task study
```

All E304 processes finished. No production changes or outreach.

## Search recovery

From the repository root in PowerShell, one controller only. If
an unfinished run needs to stop, request a pause and wait for
paused status and process exit before shutdown. The controller
checks for a pause between engine queries. An incomplete game
can restart. Complete games are verified from atomic checkpoints.

```powershell
$study = 'research/experiments/E304-under-800'
node "$study/collect.mjs" status
node "$study/collect.mjs" pause
npm.cmd --prefix scratch/verify-d001-qJi4j5 run research:preflight -- D001 D002 --purpose collect
if ($LASTEXITCODE -eq 0) { node "$study/collect.mjs" resume }
```

Preserve `research/runs/E304/search/` and the D020 caches and
earlier dependencies listed in [the dataset](../../datasets/D020-under-800/README.md).
Admission and provenance checks repeat on resume. Never overwrite
a finished inventory. After completion use the clean scoring replay.
