# E282 · Rating study status

2026-12-29. [Protocol](plan.md) registered. No model selection or test look.
Both methods and engines are research-only. D001+D002 collect preflight
passed on the pinned E281 snapshot (185 artifacts). Capacity inspection
covered only metadata for eligibility, clock markers and repeated accounts.

**Collection in progress.** [Windows controls and restart](CONTROLS.md).
Plan 5f2717ad, [D004](../../datasets/D004-rating-prefix/README.md) cfe1cf2a,
collector 8f428b3e. Registered all 5,100 index games and 900 later outcomes
with 11,100 distinct players. The 1,350 final games have fresh players.
1,951 depth games result from taking every fourth single starting at zero
within each role. No new acquisition. Collection uses 12 engines total.

Local run `research/runs/E282/collection-v1`, fingerprint
`52626dd46cfd6beb80a34af4f8af52c016e3639a9fc4aac694c165f33f922edd`.
See header.json for source hashes, admission, search options and machine,
session files for invocations, pilot.json for projections and status.json
for current progress. The three 12-game training pilots together issued
4,240 engine requests with 206 hits. Worker time was 95.001 s SF19 nodes,
90.359 s SF18 nodes and 297.925 s SF18 depth. The initial projection was
2.72 active hours and 124,836,621 compressed bytes, below both limits.
Windows background pause after 40 complete jobs closed all engines.
On resume the original 40 SHA-256 values matched pause-proof.csv, the
queue advanced beyond 40 and 12 workers were active. The Windows host
session must be used for controller liveness. An isolated shell may read
the same status file without being able to see the host lock.

Synthetic tests cover the absent middle phase, clock transitions,
training exclusions, model fits, CRPS, rank pooling, later-game loss and
checkpoint handling. No measured improvement yet. The raw job stops at
inventory.json. Next verify all file hashes, counts and search bindings,
register the inventory and receipt, then run guarded training and development.
Do not open test metrics before freezing the selected models and evaluation.
