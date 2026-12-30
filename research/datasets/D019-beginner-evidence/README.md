# D019 · Single-game beginner evidence

2026-12-30. [E303](../../experiments/E303-beginner-evidence/RESULT.md)
and [protocol](../../experiments/E303-beginner-evidence/plan.md).
Independent test. No fitting. Use the same [verified July frames](../D018-independent-ranks/acquisition.json)
and [source approval](../../experiments/E299-independent-ranks/terms.md).
No additional download. Exclude all earlier games and accounts
through D018, including all opponents. 90,669 prior accounts
and 60,327 games excluded by the combined roster.

[Registration](manifest.json) and [clean reconstruction](registration-replay.json)
matched on code, admission, counts, quotas, compressed and decoded
hashes. 132 frames, 1,891,118 complete games. Of those, 291,736
survived preliminary checks. Registration took 116 seconds at
peak 1,484,524 KiB. Clean rebuild took 114 seconds. Compressed
membership uses 1,279,399 bytes. No subsequent top-up.

| Group | Planned | Games |
|---|---:|---:|
| Unstratified first | 1,200 | 1,200 |
| Extra below 800 | 1,200 | 560 |
| Extra 800–999 | 800 | 800 |
| Extra 1000–1399 | 600 | 600 |
| Extra 1400–1799 | 500 | 500 |
| Total | 4,300 | 3,660 |

One independently selected focal side per game before rating-band
selection, determined by a separate hash. 7,320 unique accounts.
Both players below 2500, within 200. Standard rated blitz, normal
finish, no BOT titles, at least ten nonforced decisions each.
No selection by result. Report true bands including general players.

## Recovery

Retain `research/runs/E303/search`, the [D018 dependencies](../D018-independent-ranks/README.md)
including the E299 frame cache, E297 roster and frames, earlier
verified caches and guarded D001/D002 snapshot. To reconstruct
membership use the [replay script](../../experiments/E303-beginner-evidence/replay.ps1)
with `-Task panel`. Keep D019 and D018 out of calibration. For
interrupted searches follow the [study record](../../experiments/E303-beginner-evidence/RESULT.md).
Do not overwrite existing inventories.

## Observation reuse

[Inventory](test-scores.json) at `f8b17713`. Full history, cold
single-threaded Stockfish 19 and 18, 20,000 nodes, exact played
restrictions, 12 workers. 230,125 plies per engine. 24 pilot
reviews projected 51.64 minutes and 60,274,550 checkpoint bytes.
Collection including admission and verification took 4,331
seconds. 60,936,405 checkpoint bytes, 5,611,544 bytes in both
archives. SF19 used 337,087 calls and 43,127 hits. SF18 used
335,654 calls and 43,443 hits. Reuse matching observations only.
Do not use these evaluation accounts to fit or calibrate.
