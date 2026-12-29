# D006 · Disjoint blitz games for E284

**Consumed 2026-12-29.** All splits are now for development only.
E285 reused the scored games for display sensitivity and agreement
frequencies. E286 reused them for selective deeper searches and controls.
Neither constitutes a fresh test on human players.
The [score inventory](scores.json) binds both compact observations.
See the [completed study](../../experiments/E284-high-ratings/RESULT.md)
for clean replay instructions. The historical recovery steps below
apply to interrupted runs before registration of the compact scores.

Local research only. Derived from the 60 registered D001 frames in
the June, July and August 2026 standard [Lichess open database](https://database.lichess.org/)
archives, CC0. Rechecked terms and downloaded 2026-12-29. See the
[plan](../../experiments/E284-high-ratings/plan.md), [acquisition](acquisition.json),
[guard receipt](admission.json) and [sampling manifest](manifest.json).
Historical frame membership was known. Players and games are new relative
to the older panels. This is a within-period test.

## Data flow

Use the [guarded snapshot](../D003-paired-prefix/README.md) at 8be6edde,
with E281_SOURCE pointing at it. Run the preflight from that snapshot for
D001 and D002 for the relevant purpose before accessing data, e.g.
`npm.cmd --prefix scratch/verify-d001-qJi4j5 run research:preflight -- D001 D002 --purpose collect`.
Use the E284 scripts from the repository root. To restore missing cache
files after collect preflight, run
`node research/experiments/E284-high-ratings/source.mjs 20`. This checks
existing files and requests only missing ranges. Keep raw fragments under
the ignored research/runs/E284/frames. Registration was a one-time step.
Do not overwrite the manifest or rerun registration in place.

The selection scan read 862,250 complete candidate records. Metadata
checks excluded 501,871 records, title and termination 1,495, previous
games or accounts 59,590. An additional 511 normalization or eligibility
failures were encountered while filling quotas. The 6,399 overlap or
unavailable skips count visits, possibly multiple times across strata.
Records beyond the quotas did not need full legality checks. The split
files contain local identities and exact locators for verification and
deduplication. Never use these fields for prediction.

| Group | Ordinary | Additional | Total games |
|---|---:|---:|---:|
| Train | 10,000 | 2,000 high | 12,000 |
| Validation | 1,200 | 200 high | 1,400 |
| Test | 250 | 100 elite, 150 upper, 60 lower | 560 |

The sampler takes one game per account and prioritizes test quotas. Thus
an ordinary group is a hash-order sample subject to eligibility and
account exclusions, not a population survey. Strata are game-level.
Count eligible sides separately. Training and validation never get
engine searches here. Tests use E282 exact nodes19 and nodes18 protocols.
All three splits have distinct hashes. openPanel verifies approval,
source bytes, locations, metadata and clocks before delivering a role.

## Checkpoints

The collector validates matching observations from D001–D005. Run one
controller only. From the repository root use PowerShell commands

```powershell
$study = 'research/experiments/E284-high-ratings'
node "$study/status.mjs"
node "$study/collect.mjs" pause
# Wait for the paused checkpoint and the process to exit before shutdown.
# Repeat the collect preflight before resuming.
node "$study/collect.mjs" resume
```

Status shows the last checkpoint and its age. An old file alone cannot
prove a live process. A restarted controller verifies all completed
game files and repeats incomplete work. Recovery requires the original
ignored E282 and E283 caches. After scores.json exists, the registered
compact scores suffice for evaluation. Training uses a separate command
and restarts at the beginning if interrupted before freeze.
