# Pausing E282 on Windows

Double-click **Research.cmd** in this folder. The menu controls this study
only. You can close it with **Q** and the background job keeps running.

- **P** stops new work. Wait for **Research is stopped. You can shut down now.**
  The controller finishes current searches and in-progress saves, closes
  the engines and leaves a pause marker on disk. A source verification
  already in progress may take a couple of minutes.
- **R** starts or resumes in the background. Use this after restarting
  Windows too. There is no automatic login task. Do this once, then use
  **S** to check progress. Launching twice in the same Windows session
  cannot start a second pool. Use the same computer, Windows account,
  session and checkout. Keep Windows awake to make progress.
- **S** refreshes status. During startup the completed count rebuilds from
  disk and may briefly show zero. The first estimate appears only after
  there is evidence from all three passes. It uses measured worker time
  per ply and excludes sleep and verification. **complete** means raw
  searches are collected. It does not mean a model passed validation.
- If the phase is **failed**, preserve the run and review the reported
  error and latest error log before another attempt. Changed evidence,
  code or engine hashes require investigation. Do not remove checkpoints.

From a normal PowerShell in the repository root, equivalent direct controls
are below. The direct resume command runs in the foreground. Keep that
window open or use the menu for background operation.

```powershell
$study = 'research/experiments/E282-rating-models'
node "$study/runner.mjs" status
node "$study/runner.mjs" pause
node "$study/wait-for-stop.mjs"
# Later, after restarting
node "$study/runner.mjs" resume
```

Preserve `research/runs/E282/collection-v1` and the admission snapshot
`scratch/verify-d001-qJi4j5` on this computer. They are outside Git.
A hard shutdown can cost unfinished work on up to 12 games. Recovery
rechecks the admitted inputs and completed files, ignores incomplete
temporary writes and refuses a mismatched checkpoint. Do not switch to a
different version of the collector or engine while collecting. See the
[D004 reconstruction instructions](../../datasets/D004-rating-prefix/README.md)
if the snapshot needs restoring.

There are 5,100 games in each fixed-node pass and 1,951 in the depth pass.
The 900 later results require no further searches. Per-game files keep
one or two raw searches per ply in order. Recover each history from the
corresponding game prefix in the hash-bound queue. The final inventory
binds compressed files. Preserve header, sessions, preflight receipts,
pilot and inventory with the files. Register the verified inventory before
using it for model development. No startup task, deployment or scoring
change runs from this menu.
