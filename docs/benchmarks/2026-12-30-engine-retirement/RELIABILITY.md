# Can a failed search block reviews?

2026-12-30 · [Migration decisions](MIGRATION.md) · [Standalone check](../../../scripts/bench/engine-reliability.mjs) · [Runtime wrapper](../../../engine/uci.js)

**Hold the default change until finite searches have a recovery path.** A real 19 Lite worker returned a critical diagnostic on a deliberately malformed synthetic board. The review wrapper was still waiting 1.5 seconds later. The same wrapper also allowed simulated workers to keep finite jobs pending for 30 minutes by repeating one progress line every minute.

All legal positions completed in the real smoke check. These tests do not establish how often players encounter problems. We did not reproduce the external depth-16 report or use its position. The wrapper is shared by 18 and 19. The real engine in this check was 19 Lite only.

## Results

The normal and strict runs gave the same **11 passes and 9 unmet checks**. Several checks measure the same underlying weakness. The durations below are virtual unless explicitly marked real.

| Scenario | Observation |
|---|---|
| Silent worker | The 60-second handshake cap worked. A silent search rejected the active and queued requests and terminated the worker within 120 seconds. |
| Finite jobs with repeated output | Both a 20,000-node and a depth-16 job were still pending with another request behind them after 30 minutes. The stub repeated an identical depth-5 line each minute. Both failed within 120 seconds once that output stopped. |
| Stop and cancel | Cancelling pending work discarded the queued job. A responsive live search received stop, completed and allowed a fresh exact search. An unresponsive worker emitting status text each minute held the live job six minutes after stop. Explicit termination released it. |
| Worker crash and retry | The simulated crash terminated the worker and rejected both jobs. A fresh worker completed a retry. The rejection message contained the synthetic position marker from the injected worker error. This measures the low-level error path. It does not show whether any UI displays the message. |
| Invalid position | With history, the wrapper rejected malformed input before sending it. Without history, a plain unrestricted search sent the invalid position to the stub. Actual review scoring normally supplies validated history. One helper path can omit history for a changed target position in [analysis.js](../../../analysis.js). No actual invalid game or user input was involved. |
| Critical UCI error | The synthetic critical diagnostic failed to reject immediately during startup and during an active search. After the simulated search diagnostic, a deliberately injected late exact PV and matching bestmove resolved the job. No such late result was observed from the real engine. |
| Real 19 Lite | One verified single-threaded build handled a stop request following live progress, then returned identical fixed-node rating evidence twice after the synthetic opening move d4. Both searches had legal best moves and WDL totals of 1,000. For the last request the wrapper sent a malformed bare board. Native stdout included `info string CRITICAL ERROR:` and no synthetic position marker. The request remained pending at the real 1.5-second cutoff. The harness terminated the worker there. |

## Why this matters

[Engine._onLine](../../../engine/uci.js) resets the search silence watchdog on nearly any output while a job is active. The watchdog cannot distinguish a deep search making progress from a stalled worker repeating a status. It also treats a critical UCI diagnostic as ordinary text. The worker error callback separately propagates the supplied message. A critical diagnostic and a browser Worker error are distinct events.

### Proposed acceptance checks before switching

1. Keep the startup and silence watchdogs. Add an independent, nonrenewable deadline to finite jobs, including cold readiness. Bound the wait after stop. Select deadlines with measurements on slower hardware and higher depths. The 30-minute and six-minute simulations are stress horizons, not suggested timeout defaults. Do not interrupt intentional live analysis that has not been stopped.
2. Reject a critical UCI diagnostic promptly, also during startup. Terminate the affected worker, settle active and queued promises once, discard stale output and avoid saving partial scores. Retry from a fresh worker with a finite retry limit. If falling back to another build, restart scoring consistently for that build.
3. Validate bare positions before submission. Preserve legal setup positions and Chess960. Redact worker diagnostics before surfacing errors to callers, logs or UI. Retain a stable reason code so the user can distinguish an unsupported device, invalid input and a timeout.
4. Repeat in unpacked Chrome, Edge and Firefox with injected worker faults. Check cancellation, restarting a review, interrupted imports and saved-record integrity. These browser and persistence checks are outside this wrapper test.

## Run locally

From the repository root with the usual development dependencies installed, run each command separately.

```powershell
node --check scripts/bench/engine-reliability.mjs
node scripts/bench/engine-reliability.mjs
node scripts/bench/engine-reliability.mjs --strict
```

The diagnostic run reports gaps and exits zero when the harness completes. Strict mode exits one on any gap, as expected on this revision. Either mode fails if a harness assertion fails.

The script uses Node's virtual timers and a fake Worker for failure sequences. It then restores real timers, verifies the shipped JS and WASM via [engineConfig](../../../tools/calibration/engine.mjs), and adapts the upstream Node CLI to the actual wrapper. It exercises [the production scoring coordinator](../../../lib/calibrated-search.js) at Hash 32, one line and 20,000 nodes. The single child has a 15-second deadline. The adapter reports process closure generically and inspects stdout without logging native diagnostics. Browser error delivery, background throttling and store packaging can differ. The live stop check verifies a response and reuse, without measuring stop latency. No extension files, saved games, user profiles or installed settings are changed.

## Isolated candidate

[Proposed UCI patch](uci-reliability.patch) · **Review only.** The installed wrapper and its tests are unchanged. The patch also replaces invalid placeholder strings in the worker tests with legal synthetic positions and adds four regression tests.

* Reject a critical diagnostic before interpreting any control tokens. Terminate the failed worker, clear timers and position cache, reject the queue and use a stable error code without forwarding worker text. Validate and canonicalize bare positions with the local Chess parser before sending a command.
* Keep the silence watchdog. Start a separate **10-minute** absolute timer when each finite depth or node job enters service, including its cold readiness step. Use a separate **10-second** grace period after an explicit stop. Repeated stop requests cannot extend that period. These provisional limits have **no hardware calibration**. Neither limit is a deadline for an entire review or time spent waiting in the queue.
* The wrapper currently issues finite depth and node jobs, including finite searches shown in the live panel. The absolute timer is scoped to these finite jobs. No lifetime deadline was added for indefinite live analysis. A continuous search would still need silence detection and stop handling.

In an ignored, disposable copy the unchanged strict benchmark exited zero with **18 applicable checks passed**. Two further checks measure recovery after a 30-minute stall and only run if the job is still pending. Both jobs had already terminated. The real worker completed the two legal scoring passes. The invalid synthetic board was rejected locally without being sent. A separate serial test run passed **321/321** with no skips. The patch passed `git apply --check --whitespace=error-all` and reproduced both tested files in a second scratch copy after line-ending normalization.

To verify in a disposable copy with local dependencies, apply the candidate there only. Run the strict benchmark above, then run the following command.

```powershell
node --test --test-concurrency=1 --test-timeout=20000 tests/engine.test.mjs tests/chess960.test.mjs tests/hardware-compatibility.test.mjs tests/reliability.test.mjs tests/exact-scoring-recovery.test.mjs tests/analysis-reuse.test.mjs tests/engine-setting-scores.test.mjs
```

The check covers a responsive live stop, hung stop, worker replacement, Chess960, cancellation, stale-result protection and exact-score recovery. It does not measure a real hung legal search, native browser critical-error delivery or peak latency under memory pressure. A fresh worker retry was driven by the harness. The patch does not add automatic retries, change the scoring engine, or resolve interrupted-import and historical-cache policy. Browser timers may be delayed when a tab is suspended. Validate the provisional limits on slow devices, deep analysis and large MultiPV searches before considering a rollout.
