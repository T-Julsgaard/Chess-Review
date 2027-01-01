# E351 · July tactical replication

2027-01-01 · [Locked protocol](plan.md) · **Original deadline failed twice**

[The separately frozen E365 amendment](../E365-extended-verification/RESULT.md)
completed both registered stages under a longer secondary deadline.
Final disagreements fell from 114 to 53. Details below concern the
original incomplete attempts only.

At `c4c1b959`, both guarded clean registrations matched on 8,015
first games and 906 decisions. They took 1,989 and 1,947 seconds.
Registration SHA-256 `d343cc3b4b1549757ea0f787dfc7d70fe8180e304a751a94a4eb9da31ea3d062`.
Ignored run directory `research/runs/E351/fd1909f1dc8144b2`.

An initial stop before deeper searches exposed a relative Git lookup
for E343 inside the nested exports. Both exported files matched the
original committed blob. For Continue, set `GIT_DIR` to the absolute
repository Git directory in the PowerShell child process only. The
original admission checks then passed without changing the inputs.

The main deeper pass completed. Application verification stopped
twice at the 15-second per-operation limit in E326's depth 16,
MultiPV 2 check. The second attempt reused validated checkpoints.
No failed query counted as a classification. There are no final
outcomes. Preserve both registrations and the frozen deeper evidence.
E365 registered a bounded extension to the research timeout with
identical engine settings, position histories, sample, decisions,
comparison rules and 40-minute phase budget.

## Original commands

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
