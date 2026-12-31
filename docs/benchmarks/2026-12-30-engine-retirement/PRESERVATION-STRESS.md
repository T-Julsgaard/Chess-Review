# Keeping a saved review when two documents finish the same game

2026-12-31 · Windows · [E313 preservation policy](PRESERVATION.md) · [Additional proposal](preservation-stress.patch)

**The E313 prototype protects damaged records at open, but a stale writer can still replace a newer review.** Chrome 159 and Firefox 162 reproduced the same failures. I recommend checking the saved analysis again under the library lock immediately before writing. Stop a bulk import on the first failure to save, even if the engine finished successfully. Keep the existing retry available for a transient storage failure.

This is a research proposal. No production code, existing patch or historical score was changed. The evidence comes from synthetic games in disposable extension profiles with both bundled engines present.

## What changed in the experiment

“E313” here means the [build](review-build.patch), [worker](uci-reliability.patch) and [preservation](preservation.patch) proposals together. The right column adds only [preservation-stress.patch](preservation-stress.patch). Results agreed in both browsers.

| Scenario | E313 | With the additional proposal |
| --- | --- | --- |
| Two automatic saves for a previously unseen game wait on the real library lock. 19 Lite queues first, then fallback 18. | The second result replaces the first. | The first committed result stays. The second reports a conflict. |
| Two documents open the same 19 Lite review. One reanalyzes it with 18. The older document then saves. | Older 19 Lite scores overwrite the new 18 result. | The entire newer analysis and library row remain unchanged. |
| Same sequence, but the older save initially fails with a simulated quota error and is retried later | Retry overwrites the newer result. | Retry reports a conflict. Retrying again leaves the newer result intact. |
| A stored analysis key explicitly contains `null` | Opening starts a worker and replaces it. | The existing protection warning appears. Zero worker starts. |
| A two-game import cannot save game one. Tested with fresh and already computed scores. | Both paths proceed to game two and report “All done.” An unsaved review warning is also present. | Both stop at “1 of 2 analyzed” with a save warning. The second game remains untouched. Retry saves game one. |

The choice of engine never decides which writer wins. A saved result is replaced only if storage still matches what that document opened or last saved successfully. The first example retained 19 Lite. The two stale-document examples retained 18.

### What stayed intact

- Concurrent saves to different IDs retained both reviews, a changed favorite and solved status. Two saves queued by the same document both succeeded, including a change from Moves only back to Context.
- A failed analysis read via either the library or direct game loading launched no worker and left both records intact. Simulated failures reading the library index, writing a review and exceeding quota each retained the original. A retry then succeeded. With the proposal, failure of the new pre-write read behaved the same way.
- The import form used synthetic monthly archive rows. Stopping while a worker was held on game two of three restored the first completed game and saved neither later game. A separate import encountering unverified historical evidence at game one stopped without starting a worker or overwriting it.
- A library row with a genuinely absent analysis key was analyzed normally and kept its favorite and solved flags. A compatible review without a build header restored without a worker. Missing calibration tags, a missing rating observation and a truncated settings array all resulted in protection.
- Running the original E313 browser checks with the additional patch retained the previous header repair on explicit save, protected records, canceled review and checkmate results. The storage fault adapter and timing probe are disabled in regression mode.

### Historical layouts

The browser fixtures use the settings array and calibration fields from the repository's historical `analysisSettingsKey`, `analyseCalibratedPosition` and `data/calibration.json`. All share calibration version `2026-10-02`. Versions 1 and 2 omit the 19 Lite context version in both settings and scoring tags. Versions 3 and 4 include it. The fixture removes later optional display metadata and checks the expected candidate identifiers before running.

| Public scoring version | Historical revision | Result in both browsers |
| --- | --- | --- |
| 1 | `7afa66f4` | Protected |
| 2 | `dc8c4e73` | Protected |
| 3 | `a80d678b` | Protected |
| 4 | `6486d5ba` | Restored |

Every historical fixture retained its original analysis and library row without a worker start. These tests recreate metadata around current synthetic 19 Lite observations. They neither run historical engine binaries nor establish the prevalence or numerical quality of actual old reviews.

## How the proposal works

The existing Web Lock serializes library updates across cooperating documents. By itself it allows a writer that opened old scores to run after another writer. The proposed change retains a stable JSON representation on mount before annotations can mutate the live roots. While holding the same lock, it resolves the final storage ID, reads that ID and compares the stored value with the expected base. Missing and explicitly null values are distinct. Object keys are sorted so browser property order does not trigger a conflict.

A successful write advances a shared base for snapshots queued by that mount. Another mount has its own base. On mismatch, no write takes place. The pending snapshot stays in memory with a visible conflict warning. The import callback now distinguishes completed analysis from confirmed persistence for both the newly computed and already cached paths.

### Cost of the extra check

The diagnostic timed one extension storage read and two canonical serializations with equality checks inside the analysis frame. Measurements include 15 timed samples after three warm-ups. The 20-root record came from a real bundled-engine run. The larger fixture repeats those roots ten times as a serialization workload. It is not a playable 200-ply game.

| Serialized analysis | Chrome median / maximum | Firefox median / maximum |
| --- | --- | --- |
| 20 played positions, 13,977 bytes | 2.8 / 8.0 ms | 1 / 1 ms |
| 200 repeated positions, 134,082 bytes | 9.8 / 10.5 ms | 3 / 4 ms |

An earlier run on the identical patch observed a 61.4 ms maximum on the larger Chrome fixture. These are small, headless samples on a machine doing other work. Timer granularity also differs between browsers.

These timings exclude the normal library write, engine work and waiting for the lock. The user impact will vary with device, number of lines, record size and background load. The guard keeps a serialized base per mounted or pending source. Repeated background saves could add noticeable work for large games. Measure full saves on slower machines before rollout.

## Reproduction

From the repository root with dependencies installed and an ignored `scratch` directory, run the three commands sequentially. The baseline intentionally asserts reproduction of the failures. The follow-up asserts the changed outcomes. The last command runs the original E313 client against the combined proposal.

```powershell
node scripts/bench/engine-preservation-stress.mjs chrome firefox
node scripts/bench/engine-preservation-stress.mjs --with-proposal chrome firefox
node scripts/bench/engine-preservation-stress.mjs --with-proposal --regression chrome firefox
```

[Runner](../../../scripts/bench/engine-preservation-stress.mjs) · [Scenarios](../../../scripts/bench/engine-preservation-stress-client.js) · [One-shot storage fault adapter](../../../scripts/bench/engine-preservation-stress-storage.js)

Each run creates an isolated export and disposable profile per browser. The runner checks patch paths and whitespace, uses a loopback reporter and records source hashes and events in the printed directory. Browser executable overrides are `CHROME_PATH`, `FIREFOX_PATH` and `EDGE_PATH`. The paired browser runs used revision `14ce1b99`. Local output directories under `scratch` were `preservation-stress-9FyR92` for E313, `preservation-stress-1vaWM0` for the additional proposal and `preservation-stress-Bp4G0o` for regression. The earlier timing run used `preservation-stress-ke51uo`. These outputs are ignored by Git.

For Node checks, follow [the E313 disposable-copy instructions](PRESERVATION.md#reproduction) and apply `git apply --whitespace=error-all "$d/preservation-stress.patch"` after `preservation.patch`. The 13 selected suites passed **382/383** with the existing import test and **383/383** with the separate E313 fixture adjustment. The original fixture was byte-identical under a distinct filename in the disposable run. Its known failure still comes from the illegal untagged mock move, which the strengthened guard rejects. No new test fixture changes are needed for this proposal.

## Limits before release

1. The concurrent documents are separate extension iframes sharing a real storage area and origin lock. The launcher clears their shared session handoff between reused frame IDs. Test top-level tabs in separate browser processes, suspension, abrupt shutdown and restart. Edge previously closed the debugging pipe before extension load and remains unverified.
2. Storage faults are one-shot exceptions injected before specific API calls. The experiment does not fill a physical disk, emulate partial writes, or guarantee atomicity across extension versions or writers that bypass the lock. Without Web Locks the existing queue is local to one document. Retest orphan cleanup and capacity eviction under concurrent writes.
3. Conflict recovery is deliberately conservative. A changed record cannot be forced through Retry. The unsaved snapshot is memory-only and can be lost when closing or superseded by later saves. Design a clear compare, save-copy or discard flow, including localized text, before deployment. An import stopped by quota does not automatically resume after Retry. Restart it to process remaining games.
4. The comparison covers serialized analysis, including annotations. It can reject a harmless difference. It does not version every library field or distinguish two writes that return to the same serialized value. Validate real older archives with permission and measure the cost of large records before choosing a storage format.
