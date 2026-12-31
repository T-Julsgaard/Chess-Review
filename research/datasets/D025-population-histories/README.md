# D025 · Player-disjoint three-game histories

2026-12-31 · [Terms](../../experiments/E325-population-histories/terms.md) · [Protocol](../../experiments/E325-population-histories/plan.md) · [Enrollment](manifest.json) · [Independent replay](registration-replay.json)

## Sources and membership

Use D001 and D002 approved 2026 Lichess CC0 archives.
[June](2026-06-acquisition.json) and [August](2026-08-acquisition.json)
contributed 383 new frames each. Each acquisition skipped one
registered frame as planned. Together 3,607,340,737 compressed bytes
yielded 5,510,431 and 5,501,799 complete game records. June development
and August evaluation are separate from all previously reserved players
through D024, including opponents. Eligible games are close-rated
blitz with one time control, three different opponents and increasing
start times. Prior sources span both months. This measures transfer
across players. No forecast across time or platform is assumed.

At `e2edd5c0` two independent runs reproduced every manifest input,
membership digest, roster hash and compressed partition in 1,235 and
1,244 seconds with peak process memory below 3.4 GiB each. Reserve
103,437 games and 137,916 accounts (34,479 focal players). Keep
sorted SHA-256 digests of the D025 prefix, colon and normalized ID in
`roster.json.gz`, including unscored people. The compressed roster
and three game partitions total 26,107,346 bytes.

## Draw and weights

Counts are scored histories / selected general histories. Include
all general June fit players and all general evaluation players below
1000. Use a second hash and inverse inclusion weights in the other
evaluation bands. Split the last band for diagnostics only. Additional
histories fall short of the enrollment ceilings and are retained as
planned, with no replacements. Exclude them from general totals.

| Starting rating | June fit | June calibration | August evaluation |
|---|---:|---:|---:|
| Below 800 | 63 / 63 | 45 / 45 | 152 / 152 |
| 800–999 | 358 / 358 | 322 / 322 | 704 / 704 |
| 1000–1399 | 2,903 / 2,903 | 750 / 2,426 | 1,250 / 5,114 |
| 1400–1799 | 4,159 / 4,159 | 750 / 3,196 | 1,250 / 6,204 |
| 1800–2499 | 2,517 / 2,517 | 450 / 2,011 | 700 / 3,826 |
| General | 10,000 / 10,000 | 2,317 / 8,000 | 4,056 / 16,000 |
| Additional below 800 | 76 | 0 | 34 |
| Additional 800–999 | 369 | 0 | 0 |
| Games scored | 31,335 | 6,951 | 12,270 |

## Collection and recovery

The [collector](../../experiments/E325-population-histories/collect.mjs)
uses SF19 Lite at 20,000 nodes, one thread per engine, up to 12
workers. Retain the full prefix and score only nonforced focal choices.
Nulls denote intentional omissions. Verify protocol, membership, history
and restriction for compatible reuse through D024. Keep fit, calibration
and evaluation observations in separate files.

[Collection](scores.json) at `3dcc8c6e` passed the 36-game pilot.
It projected 2.51 hours for search and 236,711,843 checkpoint bytes.
Including input checks and final verification the run took 10,109.747
seconds with 235,006,894 compressed checkpoint bytes. All 50,556
games passed legal replay. They included 1,616,871 nonforced decisions,
2,326,509 engine calls and 328,517 cache hits. Matching digests for
all checkpoint records, dataset binding and compressed and uncompressed
scores were verified. The compressed score files total 21,370,563
bytes. Keep these three partitions and the receipt-bearing hashes
separate. No training or evaluation occurred in the collector.

From the repository root, pause and wait for paused status before
shutdown. An exclusive lock prevents concurrent collectors. Resume
rechecks previously completed games. Only incomplete games need
repeating. Once the collection inventory exists, the collector exits
without re-searching. Raw checkpoints are local to
`research/runs/E325/search` and unnecessary for model replay.

```powershell
$study = 'research/experiments/E325-population-histories'
node "$study/collect.mjs" status
node "$study/collect.mjs" pause
node "$study/collect.mjs" status
npm.cmd --prefix scratch/verify-d001-qJi4j5 run research:preflight -- D001 D002 --purpose collect
if ($LASTEXITCODE) { throw 'Preflight failed' }
node --max-old-space-size=8192 "$study/collect.mjs" resume
```

With the same pinned E281 source and E297 exclusion cache, use
`node "$study/source.mjs" restore 2026-06` and repeat for `2026-08` after collect preflight if the
E325 frame cache is missing. Use `& "./$study/replay.ps1" -Task panel`
to recheck registration against the original revision's inputs.
Compare all membership hashes, counts, receipt, design and roster
hash. Keep future fitting experiments separate from these test players.
