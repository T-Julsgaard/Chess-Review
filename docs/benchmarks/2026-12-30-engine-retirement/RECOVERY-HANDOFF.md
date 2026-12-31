# Can an unopened review return after a clear?

2026-12-31 · [Earlier clear and session reload study](RECOVERY-BOUNDARY.md) · [Isolated proposal](RECOVERY-HANDOFF.patch) · [Reproducer](../../../scripts/bench/engine-recovery-handoff.mjs)

**Yes, in the earlier clear prototype.** A game waiting for its tab to open could acquire the new storage generation after a clear. In five distinct schedules that let an old review start, the synthetic completed review also wrote a library row and an analysis. The added guard prevented all five starts and writes. A deliberate new launch of the same PGN succeeded. Shared profiles still opened.

The shipped extension has no corresponding general clear command. The experiment exercises the shipped launch writer and one-shot reader together with a proposed clear. Keep the patch isolated until the storage, migration and interaction questions below are resolved.

## Why this happened

`openAnalysisTab` stores a payload under `job:<id>` before opening a tab. `loadJob` can read it even if the tab has no session copy. Startup normally removes the key only after successfully copying the game to session storage. A blocked tab, failed startup or session quota error can leave the original key behind. The existing reload guard handles a session copy. The pending job had no generation and the earlier clear skipped those keys. Even deleting the key alone would miss a payload already read into memory.

## Paired observations

Each of the first five rows starts with an initialized history. A start means the app called `startAnalysis`. A saved result means the app wrote both the row and its corresponding synthetic analysis through `persistReviewSnapshot`. These are deliberately selected schedules, with no estimate of real-world frequency.

| Point when another document requested a confirmed clear | Earlier prototype | With guard |
| --- | --- | --- |
| Job write dispatched, paused before mutation | Cleared first, then stale write, start and save | Clear waited for write and removed job. No start or save |
| Job written, tab lookup paused | Start and save | No start or save |
| Job read snapshotted, response delayed | Start and save | No start or save |
| Job returned to caller, before application | Start and save | No start or save |
| Identity lookup paused during application | Start and save | No start or save |
| Game already mounted, result still pending | Already started. Save blocked | Already started. Save blocked |
| First write with no lifecycle record yet | Clear returned false. Game started and saved | Clear waited, completed and prevented start and save |
| Old producer ignoring locks finished a legacy write after clear | Start and save | No start or save. **Raw job remained in simulated storage** |

Separate startup cases ran the application entry point in jsdom. Stale launches before startup or during identity lookup opened a blank workspace with the guard. A fresh game after clear created its reload copy and consumed its job. A shared profile reached the Playstyle route intact and consumed its own job in both arms. Jobs were also preserved for profiles whose writes or reads overlapped a clear. The focused save schedules omit startup cleanup so the harness can inspect job keys independently of the save.

## What the proposal changes

1. A participating review launch requests the library lock then the lifecycle lock, using the same order as clear. It records the current origin and removal counter with the job, initializing history on a first launch. It releases both locks before tab APIs. Profile launches stay on the original path.
2. A confirmed clear handles the first-write race, removes PGN jobs while skipping profiles and unrelated keys, then marks the next generation as requiring stamped handoffs. Both `getKeys` and full-read enumeration worked. A failed key inventory or removal kept the prior clear intent. Resuming the operation completed it and allowed a fresh launch.
3. The reader checks the generation and removal history, carries that original evidence through asynchronous setup, then checks again under the library lock immediately before mounting. A missing guarded job opens a blank workspace. A mount ordered first can still start. Existing save checks reject its stale result. The ordinary session path keeps its previous behavior.

A launch queued behind an active clear counts as a new launch. A launch admitted first is subject to that clear. This boundary is at handoff admission, so it does not cancel a fetch started earlier that reaches `openAnalysisTab` only after clearing.

## Verification and cost

The run passed **62 scenarios** on Windows with Node 26.13.0 and jsdom 30.1.3. There were 23 scenarios in each arm and 16 extra guard checks. The extra checks include both ledger read boundaries, a mount winning the final lock, concurrent first launches, queued cancellation, session write failure, invalid stamps, targeted removal and retry after interruption. Another 17 existing tests passed in the isolated proposed version.

For a warm synthetic handoff from `openAnalysisTab` through the first analysis request, storage reads rose from three to five. Both variants made one storage write. The guard added three exclusive lock grants and 75 serialized UTF-8 bytes to the sample job value. These counts exclude the full startup shell, result persistence and real identity processing. They measure neither browser latency nor engine throughput.

From the repository root, with installed test dependencies, Git and tar available, run the following. The harness verifies that the control keeps the pinned launch producer and storage fallback unchanged, applies nine earlier layers from `c34c99ecb42ecc025e3ec87a83357573bea74971`, then checks and applies the new patch in a second disposable export. The earlier engine test edit is excluded. No working-tree application file is patched.

```powershell
node --check scripts/bench/engine-recovery-handoff.mjs
node scripts/bench/engine-recovery-handoff.mjs --verbose
```

The printed `scratch/recovery-handoff-*/` directory retains `results.json` with per-case traces and both exports. From its `guard` subdirectory, repeat the selected unchanged regression tests.

```powershell
node --check analysis.js
node --check analyze-flow.js
node --test --test-concurrency=1 tests/review-session.test.mjs tests/startup.test.mjs
node --test --test-concurrency=1 --test-name-pattern='pasted analysis|pending storage handoff|canceling tab creation|canceling a source lookup|blank workspace opens|canceling a blank launch' tests/analyze-flow.test.mjs
```

Two independent exports produced byte-identical result files and patched application sources. On this setup the SHA-256 digest of `results.json` was `1c24a4524cac9998874152ea0ad0ace128226cccc994babdf507588a5fcf1250`. The report includes the Node version, so use the assertions when comparing across environments.

## Before deployment

- An unstamped job before the first recorded removal or guarded clear is accepted for compatibility. A prior prototype's unmarked generation cannot prove when an inherited job was written. Later ambiguous jobs remain quarantined. A mixed-version writer can still leave a PGN in storage. Decide how to expire or explicitly recover such jobs and how to explain a blank tab.
- The clear covers the specified review stores. It does not erase player history, caches, open displays or every PGN copy. Identity work can already have begun before the final check. No privacy-erasure guarantee follows.
- These tests use synthetic PGNs, mocked browser tabs and storage, FIFO exclusive locks, an in-memory journal and an analysis-start spy. Startup renders in jsdom with book loading, identity, recovery display and profile navigation stubbed. Focused cases also skip rendering. The harness never runs an engine.
- Check browser lock sharing across popup, worker and extension pages, worker termination with a dispatched write, actual IndexedDB and quota behavior, and large job inventories. Incognito and missing-lock checks only confirm the unchanged direct launch path. Cross-context capability differences and simultaneous mixed-version producers still need real-browser coverage.
