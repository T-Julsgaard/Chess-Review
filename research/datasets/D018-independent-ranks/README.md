# D018 · Independent three-game histories

2026-12-30. [E299 protocol](../../experiments/E299-independent-ranks/plan.md)
and [source checks](../../experiments/E299-independent-ranks/terms.md).
Independent comparison only. Keep out of model fitting and threshold
selection. The [July inventory](acquisition.json) contains 132 contiguous
verified frames totaling 623,440,467 compressed bytes. No skips.
Exclude all games and both players previously used through D017,
including opponents. The exclusion lookup combines the D017
[prior roster](../D017-longer-history/prior.json) with its 15,505
additional accounts and 13,290 games.

[Selection](manifest.json) and [clean reconstruction](registration-replay.json)
matched on code, admission, counts, quotas, compressed and decoded hashes.
Of 1,891,118 complete records, 337,003 survived preliminary checks.
Full normalization and legality checks follow at selection. Skips
for invalid games and overlap count candidate visits. Registration
took 112 seconds at peak 1,727,020 KiB. Compressed membership uses
1,795,831 bytes. The clean repeat took 84 seconds.

| Group | Players | Games |
|---|---:|---:|
| Unstratified first | 1,200 | 3,600 |
| Extra below 800 | 140 | 420 |
| Extra 800–999 | 150 | 450 |
| Extra 1000–1399 | 130 | 390 |
| Extra 1400–1799 | 100 | 300 |
| Total | 1,720 | 5,160 |

All quotas filled. Each selected player has three chronological
rated standard blitz games with distinct opponents at one clock.
Both ratings below 2500, within 200. Normal finish, no BOT titles.
6,880 distinct accounts. Band reports include general players.

## Recovery

Retain `research/runs/E299/frames`, `research/runs/E299/search`,
the [D017 dependencies](../D017-longer-history/README.md) including
`research/runs/E297/prior.json.gz`, the pinned D001/D002 snapshot
and the E284, E294, E295 and E296 caches. After terms verification
and collect preflight, `node research/experiments/E299-independent-ranks/source.mjs restore`
restores missing frames against the saved inventory. Do not overwrite
completed registration. For verification run the [replay script](../../experiments/E299-independent-ranks/replay.ps1)
with `-Task panel`. See [the study record](../../experiments/E299-independent-ranks/RESULT.md)
for search recovery.
