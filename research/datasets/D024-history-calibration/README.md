# D024 · Three-game histories for SF19 calibration and independent evaluation

2026-12-31 · [Protocol](../../experiments/E321-sf19-histories/plan.md) · [Results](../../experiments/E321-sf19-histories/RESULT.md)

## Source and membership

[Terms](../../experiments/E321-sf19-histories/terms.md) · [Acquisition](acquisition.json) · [Registration](manifest.json) · [Replay](registration-replay.json)

Use the D001 D002 approved July 2026 Lichess CC0 archive. The pilot
and the 240-frame window start after D018. Exclude prior participants
through D023 including opponents. The selected games require three
eligible close-rated blitz matches, distinct opponents and increasing
UTC times under one clock. Preserve every selected game and account
in the hashed exclusion roster, including unscored players. The roster
uses sorted hashes of D024: followed by the normalized identifier.
D022 fit histories are already excluded by the previous roster.

At `411e8a13` both runs reproduced all file hashes, the admission
receipt and roster, in 816 and 822 seconds with peak process memory
about 3.04 GiB each. One of 240 frames was a registered overlap and
skipped as planned. Of 3,467,380 complete records in the remaining
239 frames, 450,013 passed metadata and overlap screening. The full
16,000 general histories and 83 of 120 requested below-800 supplements
qualified. No top-up. That is 48,249 fresh games and 64,332 distinct
accounts including opponents. The test supplement brings the below-800
diagnostic to 112. The natural subgroup alone has 29.

General histories were allocated before the below-800 supplement.
The numbers in each general cell are scored histories / eligible
histories. All players below 1000 were scored. A second hash selects
a sample within each higher band. Inverse inclusion weights restore
each band total. Calibration and evaluation never share a player or
opponent. Supplements are excluded from all general estimates.

| Starting band | Calibration | Independent test |
| --- | ---: | ---: |
| Below 800 | 30 / 30 | 29 / 29 |
| 800–999 | 176 / 176 | 165 / 165 |
| 1000–1399 | 250 / 2,234 | 250 / 2,270 |
| 1400–1799 | 200 / 3,412 | 200 / 3,440 |
| 1800–2499 | 150 / 2,148 | 150 / 2,096 |
| General | 806 / 8,000 | 794 / 8,000 |
| Separate below-800 supplement | 0 | 83 |
| Games scored | 2,418 | 2,631 |

For fitting, reuse an additional 412 D022 training histories only
(92 below 800, 320 at 800–999). The D017 fitting scores are read
from their previous location. The fresh sample comes from July
and the D022 supplement from August. This tests transfer across
players. It is not a forecast into a later month.

## Collection and recovery

The [collector](../../experiments/E321-sf19-histories/collect.mjs) uses
SF19 Lite at 20,000 nodes, one thread per engine, up to 12 workers.
Retain all moves in the prefix but score only nonforced focal choices.
Nulls denote intentional omissions. Verify the protocol, membership,
history and restriction for reuse including sparse D021 and D023.
Keep fit, calibration and evaluation observations in separate files.

[Verified inventory](scores.json) at `4120d4c2`. The 12-game pilot
projected 22.4 minutes of search and 26,085,675 checkpoint bytes.
Including admission, cache checks and final verification, the 6,285
games took 1,862 seconds. The collector verified 191,427 decisions,
278,195 engine calls and 38,233 cache hits. Checkpoints used 27,694,497
bytes and the three compact score archives total 2,532,458 bytes.
No Stockfish 18 searches were needed.

From the repository root, pause and wait for paused status before
shutdown. An exclusive lock prevents concurrent collectors. Resume
rechecks previously completed games. Only incomplete games need
repeating. Once the collection inventory exists, the collector exits
without re-searching. Raw checkpoints are local to
`research/runs/E321/search` and unnecessary for model replay.

```powershell
$study = 'research/experiments/E321-sf19-histories'
node "$study/collect.mjs" status
node "$study/collect.mjs" pause
node "$study/collect.mjs" status
npm.cmd --prefix scratch/verify-d001-qJi4j5 run research:preflight -- D001 D002 --purpose collect
if ($LASTEXITCODE) { throw 'Preflight failed' }
node "$study/collect.mjs" resume
```

With the same pinned E281 source and E297 exclusion cache, use
`node "$study/source.mjs" restore` after collect preflight if the
E321 frame cache is missing. Use `& "./$study/replay.ps1" -Task panel`
to recheck registration against the original revision's inputs.
Compare all membership hashes, counts, receipt, design and roster
hash. Keep future fitting experiments separate from these test players.
