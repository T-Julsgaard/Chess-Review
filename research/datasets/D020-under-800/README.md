# D020 · Standalone beginner sample

2026-12-30. [E304](../../experiments/E304-under-800/RESULT.md)
and [protocol](../../experiments/E304-under-800/plan.md).
Independent confirmation below 800. No fitting or pooling with
D019. No new acquisition. Earlier accounts and games through
D019 were excluded, including opponents.

The guarded loaders reopened 235 distinct local frames from
[D014](../D014-beginner-triplets/acquisition.json),
[D015](../D015-recovery/acquisition.json),
[D016](../D016-protected-history/acquisition.json) and
[D017](../D017-longer-history/acquisition.json). The original
D017 skip remains excluded. Of 3,378,300 complete games, 2,348
survived preliminary checks, including independent side selection
before the rating cutoff. After 227 invalid games and 904 overlap
skips, 1,217 of up to 1,600 games remained. Both sides are unique
across the panel. 2,434 distinct accounts. Rated standard blitz,
normal finish, no BOT titles, ratings within 200 and ten or more
nonforced decisions per side. No outcomes used to select games.

[Registration](manifest.json) took 118 seconds, peak 598,472 KiB.
Compressed membership uses 407,309 bytes. The [clean reconstruction](registration-replay.json)
took 112 seconds and reproduced code, admission, counts, quotas,
compressed and decoded hashes.

## Recovery

Retain `research/runs/E304/search`, the [D019 dependencies](../D019-beginner-evidence/README.md)
including the E284, E294, E295, E296, E297 and E299 frame caches,
E297 roster and the verified D001/D002 snapshot. To reconstruct
membership run the [replay script](../../experiments/E304-under-800/replay.ps1)
with `-Task panel`. See [the study record](../../experiments/E304-under-800/RESULT.md)
for search recovery.

## Paired observations

[Inventory](test-scores.json) at `1d47e52c`. Both Stockfish
builds reviewed 69,178 plies each with 20,000 nodes, full history,
cold single-thread searches and exact played restrictions. Twelve
workers. Pilot projected 16.49 minutes, 18,074,705 bytes.
Actual time including admission and verification was 1,778 seconds.
18,325,026 checkpoint bytes. SF19 had 104,209 calls and 12,756
verified hits. SF18 had 103,906 calls and 12,787 hits. Frozen
archives total 1,669,658 bytes. Reuse matching observations only.
Do not include these accounts in training or calibration.
