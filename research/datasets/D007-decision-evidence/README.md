# D007 · Decision evidence

**Consumed 2026-12-29.** Both builds finished 270/270 games.
The [score inventory](scores.json) pins the two compressed observation
files. [E287](../../experiments/E287-decision-evidence/RESULT.md)
evaluated the frozen panel and reproduced the results from a clean
export. Use for replay and diagnostics only. No fitting, tuning or
second claim of fresh confirmation. The collection commands below
describe the original run. No worker needs resuming.

2026-12-29. [E287 protocol](../../experiments/E287-decision-evidence/plan.md)
and [manifest](manifest.json). Derived from the 60 exact D001 CC0
Lichess standard game fragments, June–August 2026, already acquired
and checked by [D006](../D006-high-ratings/README.md). No downloads.
The retained parent hash covers the frame hashes, acquisition lineage
and eligibility checks. See [admission](admission.json). This is a
same-period holdout of new people. Exclude both accounts from prior
panel games and all selected games. No new training roles.

The [sampler](../../experiments/E287-decision-evidence/panel.mjs)
excluded 53,946 previously observed accounts and scanned 862,250
complete records. See the manifest for exclusion counts. Invalid and
overlap counts apply only to candidates visited while filling quotas.
Retain 160 ordinary games, 50 targeted at 2200–2499 and 60 targeting
short games. Zero additional eligible 2500+ games remained to fill
that quota. No replacement sampling. Both sides of all 270 games
remain together. The normalized file holds game IDs, identity, exact
locators, moves and clocks for local replay. Do not copy records to
logs. Replay rechecks each game against the original bytes.

Use the D006 guarded snapshot and cache. Run the D001 D002 preflight
there for the correct purpose. The initial register step is write-once.
The paired collector reuses E285's D001–D006 cache lookup for the first
60 plies plus matching synthetic roots. Search any other positions
with the same fixed nodes protocol. Only one controller at a time.
From the repository root in PowerShell

```powershell
$study = 'research/experiments/E287-decision-evidence'
node "$study/collect.mjs" status
node "$study/collect.mjs" pause
# Wait for the paused checkpoint and exit. Repeat collect preflight.
node "$study/collect.mjs" resume
```

Per-game checkpoints survive shutdown. Status reports the checkpoint
time, which alone cannot establish that the controller is alive.
After registration, use the compact observations to replay the study.
