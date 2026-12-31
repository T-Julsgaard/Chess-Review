# Recover unfinished imports and completed reviews after browser termination

2026-12-31 · [Previous restart evidence](RESTART.md) · [Research patch](DURABLE.patch)

**The strongest reason to continue is recovery of a completed review without another engine pass.** In the previous experiment a failed library write left an in-memory retry. Closing the browser lost that result. The proposed change uses a separate local IndexedDB record until the library write succeeds. Recovery requires a click. It does not automatically launch the engine on startup.

This is a research prototype for review, tested only in disposable profiles with synthetic games. Both bundled engines were present. The production extension remains unchanged.

## Results

Chrome 159 and Firefox 162 on Windows each completed eight launches. Independent replay checked seven forced restarts and 44 comparisons of complete analysis records and their library rows per browser. These are repeated checks of a few synthetic games. The queued scores matched their original digests after recovery. The conflicting older scores were never committed.

An early generated client failed to parse. The runner now checks the generated JavaScript before opening a browser. A Firefox debugging connection failed after the sixth launch of a development run. A separate Firefox helper per launch completed the full test. Early Chrome attempts timed out waiting for process exit after the first checkpoint. The successful run terminated the test browser process tree and waited up to 120 seconds for exit. The first exit took about 97 seconds. Edge was not tested.

| Interruption | What the test verified |
| --- | --- |
| Browser stopped during game two of a three-game import | Game one and the original saved reviews were unchanged. **Recover reviews** analyzed the remaining two using the stored queue. Zero archive requests. The partial game restarted from the beginning. |
| A completed review hit a simulated storage quota error. Recovery after restart hit the same error again. | The pending scores stayed available after both interruptions. A subsequent recovery from two competing review documents produced one library write and zero scoring workers. The saved analysis matched the original checkpoint digest. |
| Scoring completed while the library lock was held | The original library scores stayed intact until recovery was requested. The replacement recovered with the exact queued score digest and no search. |
| The library write succeeded but the browser was killed before retiring the checkpoint | The next recovery recognized the matching stored analysis and removed the redundant checkpoint without a duplicate library write. |
| Two top-level tabs reviewed the same game. A failed older save was retried after another tab committed newer scores. | The stale writer was blocked in the original session. After restart the older checkpoint still could not replace the newer scores. |
| A synthetic fault blocked both the checkpoint and library write | No partial library entry appeared. The application warned that no restart backup existed. That review was lost on termination. An import with a failed first checkpoint stopped before starting any engine work. |

The tests retained a separate favorite containing genuine fallback 18 evidence with an incorrect 19 Lite header and a deliberately incomplete historical record. The controller compared each complete analysis and library row against digests held outside the browser. The browser also hashed the queued and recovered review contents independently. A matching digest verifies persistence of the same serialized values. It cannot certify chess quality.

## What the prototype records

- Before starting an import, store the selected rows, including PGNs, account, site, depth and scoring preferences. Keep the queue unchanged while the import runs. On recovery, refresh the library, skip IDs already present and retain the original ordering. A deliberate Stop ends that recovery job.
- Before a completed review reaches the library lock, store its analysis, library metadata and original stored value. A strict IndexedDB transaction must finish before the normal commit proceeds. If this separate checkpoint fails, still try the regular library save. If both fail, tell the user to retry before closing.
- On opening the extension, list unfinished work without automatically resuming it. Use a per-record Web Lock to prevent two documents replaying the same checkpoint concurrently. Re-read the checkpoint after acquiring the lock. A document that finds it already retired does nothing.
- Recheck the saved game, settings, scoring tags, legal moves and rating evidence. Retain the previous stale-write check under the shared library lock. Matching completed writes can retire without another save. Changed evidence leaves a conflict for the user.
- Recovery restores completed scores before trying outstanding imports. The checkpoint database is local to the extension origin. No server, full-engine migration or public release is involved.

## Time and storage cost

The diagnostic uses a 20-ply reference analysis and a larger fixture repeating its roots ten times. The larger fixture stresses serialization and storage only. It does not represent a valid 200-ply game. Reported values cover encoding, a strict IndexedDB put and retirement, including the test timing instrumentation. There were three warm-ups and 15 measured repetitions. Values exclude real engine work, normal library writes and lock wait.

| Browser | Workload | Encoded bytes | Median | Maximum |
| --- | --- | ---: | ---: | ---: |
| Chrome 159 | 20 plies | 30,782 | 20.9 ms | 27.8 ms |
| Chrome 159 | 200 repeated positions | 285,770 | 22.6 ms | 28.9 ms |
| Firefox 162 | 20 plies | 30,782 | 4 ms | 13 ms |
| Firefox 162 | 200 repeated positions | 285,770 | 7 ms | 18 ms |

The machine was under load. In the full Firefox run, the initial queue put took 31 ms and the first six-ply review took 22 ms to checkpoint plus 18 ms to retire. These observations are not a performance budget. They include strict transaction latency and browser scheduling.

The three-game synthetic import queue encoded to 989 bytes. A newly completed 20-ply review encoded to about 15 KB. Replacing an existing review required roughly 25 KB because the guard retained a copy of the previous evidence. These are JSON sizes. Physical IndexedDB usage may differ. The draft rejects records over 8 MiB individually and imposes no aggregate limit.

## Reproduction

The controller exports application revision `716eb11a983aac498e2d70f1c12398d431fc573a` with Git and applies the earlier [build](review-build.patch), [worker](uci-reliability.patch), [preservation](preservation.patch) and [concurrent save](preservation-stress.patch) proposals in order, followed by [DURABLE.patch](DURABLE.patch). It checks target file paths and whitespace. The runner records source hashes and browser events in the printed ignored scratch directory.

Run from the repository root with dependencies installed, Git, tar and a writable ignored scratch directory. Browser executable overrides are `CHROME_PATH` and `FIREFOX_PATH`. Each browser uses only newly created disposable profile directories. Commands intentionally terminate the associated browser processes at named checkpoints. On Windows the Chrome harness targets the newly launched headless PID tree after checking its unique disposable profile. The last command uses the recorded run path. Substitute the newly printed trace paths when reproducing.

```powershell
node scripts/bench/engine-durable.mjs firefox
node scripts/bench/engine-durable.mjs chrome
node scripts/bench/engine-durable-check.mjs scratch/durable-aXBMDl/chrome.json scratch/durable-Ds0ytE/firefox.json
```

[Controller](../../../scripts/bench/engine-durable.mjs) · [Scenarios](../../../scripts/bench/engine-durable-client.js) · [Firefox helper](../../../scripts/bench/engine-durable-firefox.mjs) · [Offline checker](../../../scripts/bench/engine-durable-check.mjs)

The 13 selected Node suites from the [prior preservation study](PRESERVATION.md#reproduction) passed **383/383** in the isolated copy with the separate E313 import fixture adjustment. These Node tests do not exercise IndexedDB. They cover existing behavior when browser checkpoint support is absent. Real browser runs provide the recovery evidence.

## Limits before any rollout

- The checkpoint and primary store can both fail under real disk pressure. The quota and checkpoint failures were injected at API boundaries. Abrupt process termination is different from power loss, filesystem corruption or a crash inside an unacknowledged write.
- No partial position search is saved. The prototype protects completed reviews after the checkpoint transaction and the selected import queue before analysis. Work before those boundaries can be lost.
- The prototype retains PGNs, names, account and review information in a second local store. It needs a reviewed retention policy, a total storage bound, explicit controls to clear pending data and integration with deletion, sign-out, private browsing and extension upgrades before shipping.
- The first unresolved conflict pauses the remaining recovery list. Add per-item selection, compare, save-copy or discard actions. A recovered replacement can require reopening the game to display the new results. Test localization and accessibility. An obsolete or corrupt checkpoint must never silently become authoritative.
- Check settings changes, partial imports resumed after library eviction, duplicate IDs, other platforms and real older archives with permission. Measure startup and save overhead on slower machines. This prototype loads full outstanding records to build the notice, so many failures could consume substantial memory.
- The recovery feature needs a separate trial in the proposed single-engine package. There is no evidence here about rating accuracy, engine strength or behavior after removing the 18 worker.
