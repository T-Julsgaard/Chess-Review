# D026 · July test histories

2026-12-31 · [Terms](../../experiments/E335-peer-confirmation/terms.md) · [Plan](../../experiments/E335-peer-confirmation/plan.md) · [Inventory](2026-07-acquisition.json) · [Manifest](manifest.json) · [Replay](registration-replay.json)

## Sources and membership

Use the approved D001 D002 standard July 2026 Lichess CC0 archive.
The contiguous inventory contains 383 fresh frames and one exact
registered frame skipped at acquisition, after D024's last range.
The 1,795,864,141 compressed bytes used for selection contained
5,824,858 complete records. Retain the eligibility and duplicate
counts in the manifest. Exclude every previously reserved player,
opponent and game through D025, including unscored members.

Both draws at `74dadbe4` matched all source, membership, design,
receipt and partition hashes in 402 and 401 seconds. Peak process
memory was under 1.6 GiB per run. Each focal player supplied three
standard rated blitz games in close matches with different opponents,
a common time control and increasing start times. Retain the salted
roster of 32,060 account and 24,045 game digests for exclusion only.
The salt is the public D026 prefix followed by a colon. Do not treat
it as a privacy guarantee.

| First pregame rating | Natural players | Additional players |
|---|---:|---:|
| Below 800 | 121 | 15 |
| 800–999 | 418 | 0 |
| 1000–1399 | 2,561 | 0 |
| 1400–1799 | 3,062 | 0 |
| 1800–2499 | 1,838 | 0 |
| Total | 8,000 | 15 |

All 8,015 histories are reserved for testing. The 15 extra histories
remain outside general estimates. Accept this shortfall without
replacement. Use natural weights of one. No inference about the mix
of extension users or forward time prediction follows from this sample.

## Search and recovery

2026-12-31. [Collection](scores.json) completed for all 24,045 games
with 12 workers in 4,833 seconds against the pilot projection of
1.16 hours. The collector verified 770,383 decisions, recorded
1,097,673 calls and 163,196 cache hits. Compressed checkpoints
used 110,664,513 bytes versus 110,553,522 projected. On 2027-01-01
all checkpoint hashes and the aggregate inventory matched again.
Both compressed and decoded hashes of the 10,166,355-byte
[test observations](test-nodes19.json.gz) matched. Retain the
observations separately from model fitting and evaluation.

[Collector](../../experiments/E335-peer-confirmation/collect.mjs).
Use SF19 Lite at 20,000 nodes with up to 12 single-thread workers,
full history and restricted re-search when the played move differed.
Only focal nonforced positions require evaluation. Preserve explicit
nulls elsewhere. Reuse earlier observations through D025 only on
matching protocol, history and restriction.

From the repository root, pause and wait for paused status before
shutdown. An exclusive lock prevents concurrent collectors. Resume
rechecks previously completed games. Only incomplete games need
repeating. Once the collection inventory exists, the collector exits
without re-searching. Raw checkpoints are local to
`research/runs/E335/search` and unnecessary for model replay.

```powershell
$study = 'research/experiments/E335-peer-confirmation'
node "$study/collect.mjs" status
node "$study/collect.mjs" pause
node "$study/collect.mjs" status
npm.cmd --prefix scratch/verify-d001-qJi4j5 run research:preflight -- D001 D002 --purpose collect
if ($LASTEXITCODE) { throw 'Preflight failed' }
node --max-old-space-size=8192 "$study/collect.mjs" resume
```

With the same pinned E281 source and E297 exclusion cache, use
`node "$study/source.mjs" restore 2026-07` after collect preflight if the
E335 frame cache is missing. Use `& "./$study/replay.ps1" -Task panel`
to recheck registration against the original revision's inputs.
Compare all membership hashes, counts, receipt, design and roster
hash. Keep future fitting experiments separate from these test players.
