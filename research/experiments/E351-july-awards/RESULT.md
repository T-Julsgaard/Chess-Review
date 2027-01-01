# E351 · July tactical replication

Prepared for a frozen source revision. Only synthetic tests have
run. No July tactical outcome or timing is available.

Run from the repository root in PowerShell. Use the full committed
revision containing this plan, code and approved inputs. Set
`E281_SOURCE` to the pinned source if the default path differs.

```powershell
$runner = './research/experiments/E351-july-awards/run.ps1'
& $runner -Revision $revision -Mode Register
& $runner -Revision $revision -Mode Continue -RunId $runId
```

Use the printed 16-character identifier as `$runId`. The first
command runs D001 D002 test preflight and independent synthetic
tests and registrations, then compares them before any engine work.
Omit both mode and identifier for an uninterrupted new pair. After
registration, request a stop from another shell with
`& $runner -Revision $revision -Mode Pause -RunId $runId`. Wait
for exit and repeat Continue to revalidate and reuse completed
checkpoints. An interrupted registration needs a fresh identifier.

Each stage writes to its own ignored export beneath
`research/runs/E351/<runId>`. The runner prints both output paths
and hashes after verification. Retain the matching registration,
cases, code, receipt, cost, results and two compressed observation
files with the separate registration records, run records and
timings. Treat a failed check as a stop. Record the cause and any
revision before repeating. The tests and decision rules are in
[the frozen plan](plan.md).
