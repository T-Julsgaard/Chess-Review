# E348 · June response attribution

2027-01-01 · [Protocol](plan.md) · [Results](train-results.json) ·
[Main](train.json) · [Replay](train-replay.json)

**The reversal repeated on separate players.** In 25 of 2,068 eligible
first games below 2000, improving a single decision made E315 direct
show a lower score. The current Moves only formula on the same SF19
evidence never fell in these cases or elsewhere in this sample.
This diagnostic holds the remaining positions and moves fixed. It
does not reconstruct a legal continuation or measure strength error.

## How often it happened

Use one first game per June calibration player. All 2,317 starting
predictions and 118 inputs per game reproduced. Among 2,133 players
below 2000, 2,068 had a maximum loss of at least 0.10. Replace the
earliest such maximum with the engine choice. Of these 2,068, 30 had
unchanged WDL, none had perfect starting quality and four had zero
opportunity. Keep them in the comparison. Counts below are observed,
rates restore the June sample weights. The eligible weighted mass
was 6,946.2, with effective sample size 1,837.3.

| Group | Eligible | Raw declines | Weighted | Visible declines | Weighted |
|---|---:|---:|---:|---:|---:|
| Below 800 | 42 | 6 | 14.29% | 0 | 0% |
| 800–999 | 319 | 28 | 8.78% | 7 | 2.19% |
| 1000–1399 | 724 | 35 | 4.83% | 11 | 1.52% |
| 1400–1799 | 721 | 24 | 3.33% | 5 | 0.69% |
| 1800–1999 | 262 | 11 | 4.20% | 2 | 0.76% |
| **Below 2000** | **2,068** | **104** | **4.30%** | **25** | **1.05%** |
| 2000–2499 | 174 | 10 | 5.75% | 3 | 1.72% |

Below 2000 the E315 excess over current Moves only was 4.30 percentage
points raw (paired interval 3.42–5.24), 1.05 on screen (0.63–1.52).
The 50-point grid hid 79 declines. Two raw drops reached 100 points,
worst 117.6, and four displayed drops reached 100. E284 fell twice
raw and never on screen. E315 still rose 57.5 points on average
and increased 1,958 times raw. The displayed score rose in 1,521
games and tied in 522. See the [complete tables](train-results.json)
for length, severity, subgroup and input results. Zero observed
events do not establish that the population risk is zero.

## What moved the score

Among the 104 declines the weighted mean change was −17.27 points.
The E284 input rose in 103 of these games and Moves only in all 104.
The largest negative feature contribution was the second-largest
loss, averaging −12.79 points. In the 25 visible declines its raw
contribution averaged −32.98 of a −40.69 raw change. It also
accounted for −67.54 points on average in the two severe raw cases.
An interaction in the fitted predictor can reward having a second
large mistake. Holding the board constant exposes that behavior.

The table reports mean signed block contributions among declines on
each scale. The last two columns count original declines removed
and new ones introduced elsewhere by reverting one input block to
its pre-correction values. Each row is a separate intervention.

| Block | Raw points | Display points | Raw removed / new | Display removed / new |
|---|---:|---:|---:|---:|
| E284 estimate | +7.44 | +13.92 | 3 / 371 | 1 / 114 |
| Current Moves only | −0.29 | −5.73 | 4 / 7 | 2 / 0 |
| Sequence | −13.88 | −39.78 | 28 / 4 | 12 / 1 |
| Other inputs | −10.55 | −28.01 | 68 / 49 | 14 / 9 |

Sequence inputs contributed 48.9% of gross negative movement raw
and 52.6% on screen. Reverting them removed both severe raw drops
and all four severe visible drops with no new severe cases. It left
many smaller reversals. These mixed inputs can be unrealistic.
Attribution measures the fitted function's behavior and cannot
justify deleting a feature or changing production. Test a new
predictor whose score cannot fall when one loss shrinks at fixed
positions. Require a separate check on actual estimation error,
especially for intermediates and already underestimated players.

## Reproduction

At `c4c1b959`, main and clean export each took 81 seconds on one
CPU. The 73,171 decisions needed no new searches. Both runs matched
the receipt, source, inputs and aggregate digest
`69c264b5ef19a99337b8502ef75eee46e2068ac1c4457e1c79570c19acf4986e`.

Seven synthetic checks cover the frozen intervention, additive
attribution, rounding, weighted subgroups and an artificial 118-field
first game. Raw feature contributions agree with exhaustive averaging
over 288 permitted orders on three small test cases. The synthetic
tree deliberately has an inverted split. It establishes no frequency
or mechanism in the real model.

To replay, run the commands below sequentially from the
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
