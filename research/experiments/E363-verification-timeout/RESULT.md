# E363 · Slow verification prechecks

2027-01-01. Synthetic source-path checks only. See [protocol](plan.md), [watchdog proposal](watch.mjs), [fixture](fixture.mjs), [diagnostic](diagnostic.mjs) and [tests](watch.test.mjs). No live engine, application profile, historical game or E351 job was opened. Production and prior studies remain unchanged.

**One failed background search can strand the remaining annotation requests for that context.** The current scheduler in [analysis.js](../../../analysis.js#L6481) stores the job before the loop. Its outer catch ends the whole loop on a rejection. The finalizer clears the worker and pending promise but retains the job. A same-context scheduling call then returns early. The primary review is available throughout. This test establishes an annotation recovery issue and gives no evidence that the whole UI hangs.

With two manually injected pending indices and the unchanged scheduler, index 0 rejected and index 1 never ran. Asking for the same context again with a healthy stand-in still left the call list at [0]. An explicit reset followed by another request produced [0, 0, 1] cumulatively and both secondary results entered the annotation cache. In the isolated proposal, retrying after other requests produced [0, 1, 0]. A persistent failure left only index 0 unresolved. Neither path changed either synthetic primary score pair. The fixture supplies forced pending indices, an inert UI and a stubbed classification step. This is a scheduler and cache test, not a Brilliant award test.

| Controlled scenario | Observed virtual behavior |
| --- | --- |
| Original E326 timer | A 12-second response completed. The 20-second response timed out at 15 seconds. |
| Candidate with advancing progress | Reported slow at 15 seconds and retained the unmodified final response at 20 seconds. |
| Silence | Expired at 15 seconds. |
| Identical depth and node reports | Expired at 19 seconds, 15 seconds after the last real advance. |
| Increasing node counts forever | Expired at 60 seconds. |
| Cancellation, stale ownership or critical error | No tactical result entered the cache. |
| Completed result with mismatched line depths | The existing receiver withheld it. No invented timeout or retry. |
| No closure acknowledgement | Aborted after a further two virtual seconds without starting a replacement. |

The virtual deadlines are stress inputs, not hardware estimates or proposed extension defaults. This cannot identify whether E351 encountered normal slow computation, resource contention, process delay or a stall. A true study timeout must remain a missing observation until a successful matched retry. It cannot count as a completed negative label. Keep the current retry unchanged. For a repeated failure, register a separately bound follow-up capturing coarse progress and process-exit timing and replay the identical tactical protocol in independent exports. For the extension, test recovery of the rest of the queue after an injected rejection in a disposable browser profile before considering integration.

## Reproduction status

Source baseline 0d47896c5b0c88d21172ca58cde2cecf4d1df5c1, Node 26.13.0, one logical CPU. After removing an unused binding from the fixture, both one-CPU passes agreed again. All eleven synthetic prechecks passed, including repeated deterministic summaries. The diagnostic includes hashes for the extracted E326 timer, shipped scheduler, parser and proposal files. Its pretty-printed JSON with LF line endings and a single final LF had SHA-256 `56a1daed9febe16789bfda80e3871b32ce27d38f91e967e896d7ee0faf94b497`. Reproduce with the commands in [plan.md](plan.md). This is a provisional synthetic mechanism check. It requires no new engine search and supports no change to July outcomes.
