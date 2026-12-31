# Clearing saved reviews safely across writes and reloads

2026-12-31 · [Earlier lifecycle study](RECOVERY-LIFECYCLE.md) · [Coordinated clear](RECOVERY-BOUNDARY.patch) · [Reload guard](RECOVERY-BOUNDARY-RELOAD.patch)

## Decision

**A clear operation needs to cover both a pending write and the tab's reload copy.** Serializing the clear with saves fixed the first race. The original session handoff still let a reload run the engine again and put a cleared review back. Checking the handoff against the removal history prevented that in the matched trials.

The shipped extension has no corresponding general clear command. These experiments compare research proposals in disposable profiles. The controls do not establish that a production command has this bug. The proposals have no UI binding. Keep them out of release builds pending review of the remaining privacy, migration and interaction questions below.

## Clear and history results

Chrome 159 and Firefox 162 on Windows had the same outcomes. The control added a deliberately uncoordinated clear to the earlier lifecycle prototype. It removed the selected extension keys and then the recovery entries without waiting for a writer. The candidate used [coordinated clear](RECOVERY-BOUNDARY.patch). Each browser ran both arms with four launches and three forced restart boundaries per arm.

| Check | Uncoordinated clear | Coordinated clear |
| --- | --- | --- |
| A writer paused just before its storage call. Another document asked to clear. The writer then resumed. | Three stale library rows and one analysis returned. A later save attempt left one backup. | The clear waited for the writer. Zero library rows, analyses or backups remained after a stale save and retry. |
| Browser stopped after removing primary records and before clearing IndexedDB | No durable intent. Two old backups remained after restart, including the orphan from the earlier race. | An accepted intent and one pending backup survived termination. Startup completed the clear and retired the intent. |
| First new review after interrupted clear | One fresh review saved. A replay attempt on the old backup failed and left it pending. | One fresh review saved. No stale backup surfaced. A second startup check left the new review intact. |
| No explicit clear confirmation | No changes | No changes |
| Synthetic failure to persist intent, or inconsistent intent and history identifiers | No intent protocol | Refused both cases. The fixture compared all tracked values before and after each attempt. |

**The 512-entry history bound behaved conservatively.** All four arms staged two completed review backups and a queued game from the same starting point. The test added and removed real index entries and small matching analysis placeholders in four batches of 128, then removed one more. It exercised the library writer, cleanup and stored rolling history. It did not score 513 games.

- At 512 removals the earliest and latest removed IDs were detectable. A valid unrelated backup still recovered with identical scores.
- At removal 513 the oldest fingerprint rolled out. The original source was now too old to check. An old unrelated review and a queue containing the forgotten game remained unchanged and pending. Neither replay started a worker. A backup from the current generation still recovered.
- The history occupied 34,376 encoded JSON bytes with 512 fingerprints. The test checked the exact one-place shift of the stored array and both ends of the shifted window. This supports a conservative refusal when history is insufficient. It does not show that 512 is the right product limit.

After each forced restart the controller compared digests of the primary review data and both IndexedDB stores before mounting the next review. It checked the unrelated sentinel separately. The synthetic primary save failure was injected at the API boundary. Each scenario used same-origin review documents inside a real extension profile. The clear target included every synthetic library row, including any favorite, every `analysis:` key, and the recovery work and header stores. Tests used a synthetic local sentinel to scope the clear and retained profile artifacts under ignored scratch paths.

## What happened on reload

The second matched comparison used coordinated clear in **both** arms. Only the candidate added the [reload guard](RECOVERY-BOUNDARY-RELOAD.patch). Each arm used five launches per browser. The driver invoked native `location.reload()` on the extension review document six times in each arm, after confirming that the one-shot launch job was gone. There were 24 document reloads in total.

| Reload case | Coordinated clear alone | With session checks |
| --- | --- | --- |
| Ordinary saved review | Existing analysis restored without a scoring worker | Same |
| Entire library cleared | The tab started a worker and recreated the review. | Empty workspace, no worker, no saved review |
| One review removed through the library writer | Recreated | Empty workspace, no worker, no saved review |
| Failed save followed by confirmed backup discard | Recreated | Empty workspace, no worker, no saved review |
| Failed save followed by successful Retry | Existing scores restored without a scoring worker | Same |
| Failed save with its backup still pending | Started a worker, saved new results and retained the original backup. | No automatic search. Explicit recovery restored the queued scores and retired the backup with zero worker starts. |

Chrome and Firefox each reproduced three unwanted recreations in the control and zero with the added checks. Both also avoided a separate duplicate search in the pending-backup case. This is a small set of deterministic scenarios. It cannot estimate a failure rate among users.

## How the proposal works

1. A confirmed clear acquires the library and lifecycle locks in a fixed order. It writes matching intent and generation identifiers before removing primary records. It clears the recovery payloads and headers together in one IndexedDB transaction. It then writes the new origin and empty library and retires the intent.
2. On startup, a matching interrupted intent resumes before loading a review. A malformed pair is refused. A stale writer must pass generation validation before staging a new checkpoint. Checkpoint admission releases the lifecycle lock before waiting on a library commit.
3. The second layer records the source generation and any pending backup ID alongside the tab's existing PGN. On reload it compares the generation, removal history and backup header before permitting automatic analysis. An unresolved backup waits for explicit recovery. A retired item opens the blank workspace. A successful Retry refreshes the tab's metadata.

These mechanisms rely on participating writers and a completed storage call. They do not make extension storage and IndexedDB a single atomic database. The test paused at explicit boundaries and did not interrupt a native write mid-operation.

## Browser coverage and regressions

The installed Microsoft Edge executable reported version 159.0.4402.78. [Earlier Edge tests](BROWSER-RECOVERY.md) closed the debugging pipe. The new [Edge probe](../../../scripts/bench/engine-recovery-boundary-edge.mjs) used a fresh headless profile, the standard unpacked-extension launch flag, a loopback-only controller and no debugging pipe. The process exited with status zero before the first extension event. The proposal arm stopped before its first interruption and the paired control was not started. The local trace `scratch/durable-bMcHpK/edge.json` contains zero events. **Edge remains unverified.** No installed profiles, software or system configuration were changed.

Both complete layers also passed three separate regression runs in each browser.

| Regression | Chrome 159 | Firefox 162 |
| --- | --- | --- |
| Clear, interruption and rolling history with both patches | Passed | Passed |
| [E321 lifecycle](RECOVERY-LIFECYCLE.md) with the 500-entry library, removed game and stale tabs | Passed | Passed |
| [Durable recovery](DURABLE.md), including two quota failures and competing recovery requests | Seven forced restarts, 44 stored-record comparisons | Seven forced restarts, 44 stored-record comparisons |

The 30,848-byte strict checkpoint and retirement probe in the last run measured 4.1 ms median on Chrome and 25 ms on Firefox. A six-ply review in the Firefox run took 207 ms to checkpoint plus 32 ms to retire. These samples include storage and scheduling under a one-processor affinity limit. They cannot isolate the cost of the new checks or predict a particular user's analysis time.

The first version of the reload runner stopped before launch on a script-generation assertion. Correcting which end marker it selected allowed the paired trials to run. The browser comparisons used the same exported application in both browsers for each stage. The combined checker verified the four boundary traces, four reload traces and six final regression traces.

## Reproduction

The application is pinned to `f241be4238dca9e8a3292b97935361dd5e95aaf9`. The harness uses the E321 lifecycle proposal from `f47add5a25e450376d46298d734d335cbf14f001` after the earlier build, UCI, preservation, concurrent-save, durable and policy patches. The two new proposals apply sequentially to the disposable export's `analysis.js`. Browser preparation injects the synthetic driver, worker trace and storage pauses only in scratch. See [browser prerequisites](DURABLE.md#reproduction).

Run serially in a dedicated PowerShell process. The affinity example assumes logical CPU 2 is available. These runners stop their own temporary browser processes at named checkpoints. The optional `RECOVERY_LAUNCH_BEFORE` ISO timestamp limits new launches for the boundary, reload and regression suites.

```powershell
(Get-Process -Id $PID).ProcessorAffinity = 4
node scripts/bench/engine-recovery-boundary.mjs prior chrome firefox
node scripts/bench/engine-recovery-boundary.mjs proposal chrome firefox
node scripts/bench/engine-recovery-boundary-reload.mjs prior chrome firefox
node scripts/bench/engine-recovery-boundary-reload.mjs proposal chrome firefox
node scripts/bench/engine-recovery-boundary-regression.mjs chrome
node scripts/bench/engine-recovery-boundary-regression.mjs firefox
$comparison = @(
  'scratch/durable-TqdFmG/chrome.json'
  'scratch/durable-tzkCe3/chrome.json'
  'scratch/durable-Ja97YG/firefox.json'
  'scratch/durable-lK3gqX/firefox.json'
  'scratch/durable-vhM6Ru/chrome.json'
  'scratch/durable-uyufRs/chrome.json'
  'scratch/durable-tu4M0q/firefox.json'
  'scratch/durable-UqedhG/firefox.json'
)
$regression = @(
  'scratch/durable-otv0k1/chrome.json'
  'scratch/durable-6ZSHDu/chrome.json'
  'scratch/durable-9mmMIA/chrome.json'
  'scratch/durable-PyhOjF/firefox.json'
  'scratch/durable-Cd1w8w/firefox.json'
  'scratch/durable-ijY27V/firefox.json'
)
node scripts/bench/engine-recovery-boundary-check.mjs @comparison --regressions @regression
```

Replace the eight comparison and six regression trace paths with the newly printed paths. The combined checker verifies source digests, restart order, paired outcomes, matching application hashes across browsers and that the reload control used the same application as the coordinated-clear candidate. To attempt the separate Edge check, run `node scripts/bench/engine-recovery-boundary-edge.mjs proposal` and only on success repeat with `prior`.

[Clear controller](../../../scripts/bench/engine-recovery-boundary.mjs) · [Boundary scenarios](../../../scripts/bench/engine-recovery-boundary-client.js) · [Reload controller](../../../scripts/bench/engine-recovery-boundary-reload.mjs) · [Reload scenarios](../../../scripts/bench/engine-recovery-boundary-reload-client.js) · [Offline checker](../../../scripts/bench/engine-recovery-boundary-check.mjs) · [Regression driver](../../../scripts/bench/engine-recovery-boundary-regression.mjs)

## Remaining risks

- A real product needs explicit confirmation of scope, clear progress, an error path, a way to resume or inspect pending work and a clear explanation when history is too old. The prototype can stop startup on an inconsistent marker. It may show a blank workspace without explaining a paused session.
- The reload test used a real extension iframe. It did not validate full browser session restoration, every copied tab or simultaneous navigation during a clear. A stale or unmarked old session may be retained locally without replay. With a retired backup, an independently recovered review may need reopening from the library.
- Clearing does not purge every possible copy of a PGN. It excludes other feature stores, one-shot launch jobs, external caches and copies in other open tabs. The second guard checks the current tab on reload. It cannot prove secure erasure or handle nonparticipating writers. Cover pending one-shot handoffs and account changes separately.
- The tests used the storage wrapper's full-read fallback to enumerate analysis keys. Test native key enumeration, large libraries, real quota exhaustion, repeated interruptions, power loss and corruption before rollout. The history contains pseudonymous removal fingerprints, as described in the [lifecycle privacy notes](RECOVERY-LIFECYCLE.md#before-deployment).
- Both engines were available. This is storage and reload evidence only. A single-engine build still needs separate startup, restore and recovery testing. No production code was changed.
