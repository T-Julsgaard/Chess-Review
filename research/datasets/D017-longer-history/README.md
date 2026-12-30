# D017 · Six-game development histories

2026-12-30. [E297 plan](../../experiments/E297-longer-history/plan.md)
and [outcome](../../experiments/E297-longer-history/RESULT.md). Development
only. No independent confirmation claim. [Source inventory](acquisition.json),
[permission and range](../../experiments/E297-longer-history/terms.md).
After a 4,726,558-byte pilot, verified 143 fresh frames totaling
670,818,372 compressed bytes. One exact registered frame in the
144-frame window was skipped without replacement. No new searches
in E297. All earlier games and accounts through D016 are excluded,
including opponents and calibration players.

The [exclusion receipt](prior.json) and [clean rebuild](prior-replay.json)
match for 68,284 accounts and 41,877 games. Hashed membership is
rebuildable under ignored `research/runs/E297`. The [selection](manifest.json)
and [clean rebuild](registration-replay.json) scanned 2,060,307
complete records. 400,219 candidate games survived metadata,
eligibility and overlap checks. Full normalization and legal
verification applied to enrolled games. Invalid and overlap skips
count candidate visits. Registration took 310 seconds with peak
2,145,252 KiB. Compressed membership uses 4,538,891 bytes.

| Selection | Target | Actual | Games |
|---|---:|---:|---:|
| Unstratified first | 1,500 | 1,500 | 9,000 |
| Extra below 800 | 240 | 55 | 330 |
| Extra 800–999 | 240 | 240 | 1,440 |
| Extra 1000–1399 | 240 | 240 | 1,440 |
| Extra 1400–1799 | 180 | 180 | 1,080 |
| Total | 2,400 | 2,215 | 13,290 |

15,505 distinct accounts. Starter bands include general players.
Require six rated standard blitz games at different times on one
time control against six distinct opponents, both ratings below
2500 and within 200. No result or stability filter. Normal games,
no bot titles, at least ten nonforced decisions each. Do not mix
these development examples into an independent test.

## E298 game-performance observations

[E298](../../experiments/E298-performance-loss/RESULT.md) subsequently
used the first three games of every group, 6,645 games already in D017.
The dataset remains development only. No new players. [Observation
inventory](first3-scores.json) at `eab22035` records 426,536 plies
per build, 20,000 nodes, complete histories, single-thread cold
Stockfish 19 and 18, exact played restrictions and 12 workers.
The 12-game pilot per engine projected 94.58 minutes of search and
117,601,659 checkpoint bytes. Full collection including provenance,
cache checks and verification took 6,610 seconds. 1,244,888 search
calls, 154,233 verified hits, 113,104,265 bytes in checkpoints and
10,423,906 bytes in frozen observation archives. Reuse these exact
observations for compatible development work. See the [recovery
instructions](../../experiments/E298-performance-loss/RESULT.md).

## Recovery

Preserve the older cache directories for E284, E294, E295 and E296,
plus `research/runs/E297`. The [replay script](../../experiments/E297-longer-history/replay.ps1)
can rebuild `prior.json.gz` in a clean export. Verify against
[the receipt](prior.json) before restoring missing local bytes.
After terms and collect preflight, `node research/experiments/E297-longer-history/source.mjs restore`
restores missing frames against the exact recorded hashes.
No need to rerun registration or overwrite existing archives.

The feature stage saves 25 players per checkpoint. For an interrupted
run only, wait for the process to exit before resuming in PowerShell.

```powershell
$study = 'research/experiments/E297-longer-history'
node "$study/features.mjs" status
node "$study/features.mjs" pause
npm.cmd --prefix scratch/verify-d001-qJi4j5 run research:preflight -- D001 D002 --purpose train
if ($LASTEXITCODE -eq 0) { node "$study/features.mjs" resume }
```

Data checks restart on resume. Complete checkpoints are verified
and reused. For the completed study use clean replay instead.
