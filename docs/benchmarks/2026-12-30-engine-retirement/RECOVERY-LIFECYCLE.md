# Avoid recreating removed reviews during recovery

2026-12-31 · [Earlier backup policy](RECOVERY-POLICY.md) · [Research patch](RECOVERY-LIFECYCLE.patch)

## Finding

**A restored import could recreate an evicted game, and an open review could save a discarded result again.** The controls here use the earlier experimental recovery design. The shipped extension has no equivalent durable queue or per-item discard action. These findings concern an isolated design under consideration.

Matched Chrome 159 and Firefox 162 trials on Windows used the same synthetic games and fresh disposable profiles in each arm. Each arm ran through three browser processes and two forced restarts per browser. Both browsers produced the same outcomes below. Across these four arms the test observed 12 browser launches and eight forced restarts.

| Scenario | Earlier policy | Lifecycle proposal |
| --- | --- | --- |
| Game 701 had finished before interruption and was subsequently evicted from a 500-entry library | Analyzed 701, 702 and 703 again | Analyzed only 702 and 703 |
| An older open review tried to save after the same saved bytes were removed and restored | Save accepted | Save declined, existing metadata preserved |
| Another document confirmed discard of a completed review after a failed library write | Retry saved it again | Retry declined |
| The original document then requested a fresh save of that same mounted review | Save accepted | Save declined |
| Browser restarted again | 701 and the discarded result were in the library | Both stayed absent |

The synthetic three-game queue grew from 989 to 1,055 encoded bytes. Four removal entries occupied 338 JSON bytes in extension storage. The 512-entry limit would use roughly 34 KB of JSON. Additional work includes a lifecycle read on opening a game, an extra read during library updates and a fingerprint for each removed identifier. A read of the backup header follows a failed save. None of these operations require an additional Stockfish pass. There is no matched latency benchmark for this change.

## How it works

The [earlier proposal](RECOVERY-POLICY.patch) skipped queue IDs still in the library and checked current analysis contents before replacing them. Those checks cannot tell that an absent row used to exist, or that identical content was removed and added back. Discarding the durable backup also left a separate in-memory copy in its original tab.

1. Store a random local origin identifier and a removal counter. Each newly mounted game and queued import records the current pair. A recovered import carries its original pair into every save. This makes changes after the queue snapshot visible even while the next game is running.
2. Keep the 512 most recent removal fingerprints. Record both library and platform IDs where they differ. Submit updates to this history alongside the library in one storage call under the existing library lock. Clean up removed analysis keys separately. A failed cleanup still needs the earlier retry handling.
3. Filter previously removed game IDs before resuming the queue. Recheck the history under the write lock before a review is committed. A newly requested analysis can use the current counter. A changed origin, missing history or counter outside the available window blocks the old work.
4. Associate a failed backup with its source object in the open document. Check the expected backup version under its Web Lock before a retry or another save from that same source. If another document already retired or replaced it, leave the current results in the tab and direct the user to reopen the game. Keep normal retries available after failures that never created a durable backup.

## Test details

The browser loaded one 20-ply Stockfish 19 Lite reference, saved a six-ply import and stopped during the next game at one of six plies. After restart the test populated the library index to exactly 500 rows. It placed the first imported game last, then used the actual library writer to add a game and trigger the existing trim. The fixture verifies both the row and its stored analysis disappeared. Filler rows are index entries only.

Two same-origin review documents share a profile. Recovery uses the local queue with the archive hook disabled. A third document opens the saved reference under another ID. The test removes that row through the library writer and inserts the exact original row and analysis again, then asks the older document to save. This simulates a future deletion action. There is no general manual game-delete command at the pinned revision.

For discard, a separate six-ply review hits a simulated quota failure at the primary storage API. The second document confirms discard through the actual button handler with a stubbed confirmation. The original tries both Retry and a fresh save. The final restart checks the expected saved rows, matching analysis digests, no unfinished backup and no new scoring worker on reopening the reference. The proposal also checks a fresh counter, a removed ID, an unrelated ID and synthetic stale, missing, future and reset history through the actual comparison helper.

The [eight-phase durability regression](DURABLE.md#results) passed separately with this layer in Chrome and Firefox. Each browser completed seven forced restarts and 44 comparisons of stored analysis and library rows, including interrupted import, repeated quota failure, two competing recovery requests, acknowledgement before checkpoint cleanup and a stale writer in a separate tab. Local traces are `scratch/durable-svnQhL/chrome.json` and `scratch/durable-xhKqF4/firefox.json`. Edge remains untested.

The 20-ply strict checkpoint and retirement probe measured 18.8 ms median on Chrome and 14 ms median on Firefox for 30,848 bytes. Individual saves under load took much longer. Firefox's first six-ply import took 186 ms to checkpoint plus 60 ms to retire. These measurements include storage and scheduling delays under a one-processor affinity limit. They cannot isolate the cost of the new guard or predict latency on a specific machine.

An early draft of the experiment used a 20-ply review for the final quota fault. One run timed out waiting for the failure under contention. Both final arms use the same shorter game, longer bounded waits and additional diagnostics. The timeout's cause is unconfirmed.

## Reproduction

The controller exports revision `f241be4238dca9e8a3292b97935361dd5e95aaf9` and layers the earlier build, UCI, preservation, concurrent-save, durable and backup-policy patches. Only the proposal arm adds [RECOVERY-LIFECYCLE.patch](RECOVERY-LIFECYCLE.patch). The underlying profile guards, synthetic archive and worker fault hooks come from the pinned restart harness. The scripts use one engine worker. The example runs serially with CPU affinity set for a dedicated PowerShell process. Choose an available processor on your host. See [browser prerequisites](DURABLE.md#reproduction).

```powershell
(Get-Process -Id $PID).ProcessorAffinity = 16384
node scripts/bench/engine-recovery-lifecycle.mjs prior chrome
node scripts/bench/engine-recovery-lifecycle.mjs proposal chrome
(Get-Process -Id $PID).ProcessorAffinity = 4
node scripts/bench/engine-recovery-lifecycle.mjs prior firefox
node scripts/bench/engine-recovery-lifecycle.mjs proposal firefox
node scripts/bench/engine-recovery-lifecycle-check.mjs scratch/durable-yrucrD/chrome.json scratch/durable-0QOWPW/chrome.json scratch/durable-S85nKP/firefox.json scratch/durable-YCE3JV/firefox.json
node scripts/bench/engine-recovery-lifecycle-regression.mjs chrome
node scripts/bench/engine-recovery-lifecycle-regression.mjs firefox
```

Substitute the new printed trace paths when reproducing. The offline checker validates ordered launch, completion and termination events, source digests, stable retained rows and opposite outcomes for the matched arms. The regression driver also accepts an optional ISO timestamp in `RECOVERY_LAUNCH_BEFORE` to prevent new browser launches beyond a deadline.

[Controller](../../../scripts/bench/engine-recovery-lifecycle.mjs) · [Browser scenario](../../../scripts/bench/engine-recovery-lifecycle-client.js) · [Offline checker](../../../scripts/bench/engine-recovery-lifecycle-check.mjs) · [Regression driver](../../../scripts/bench/engine-recovery-lifecycle-regression.mjs)

## Before deployment

- The retained SHA-256 fingerprints use a locally stored random prefix. They are pseudonymous. Someone with access to local storage and likely game IDs could test guesses. Review retention, account separation and data clearing. The limit is a trial choice.
- Work older than the available history, including older unmarked prototype checkpoints, can remain blocked even when a game was unaffected. Add explicit guidance for comparing, discarding and intentionally starting a new review. A failed lifecycle read can block saving. Measure the impact and design a safe recovery path.
- The guard applies to participating writers and mounted sources. It cannot revoke a copied PGN or a different newly opened review. Direct out-of-band storage edits and older extension versions can bypass the removal history. A clear racing a pending write still needs a coordinated protocol. A resumed item removed during an active search may still consume that search before its commit is refused.
- The test covers automatic eviction and simulated library removal. It does not prove complete erasure from other caches, history, copied jobs or system backups. Browser termination between primary write and cleanup, read failures, ring rollover in real use, real disk pressure and broader platform testing remain open.
- No production edits or release were made. Engine strength, chess accuracy and a package without Stockfish 18 are outside this test.
