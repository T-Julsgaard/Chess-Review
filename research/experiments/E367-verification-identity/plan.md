# E367 · Which engine verified the offer?

2027-01-01. Synthetic follow-up to [E366](../E366-browser-queue/plan.md). The question is whether a different engine can supply verification evidence for an existing review and whether a worker restart can invalidate a result from the original build. This is a deterministic application diagnostic, with no engine binary, browser, network, player data, real game, trained weights or product changes. There is no random seed.

## Prior evidence and gap

- The main worker pool in [analysis.js](../../../analysis.js#L9667) keeps one build. [The numerical search](../../../lib/calibrated-search.js#L26) rejects a reported major mismatch if a name is present. Existing hardware and public calibration tests exercise these paths. [Migration work](../../../docs/benchmarks/2026-12-30-engine-retirement/MIGRATION.md) covers saved build headers and helper startup.
- [createEngine](../../../analysis.js#L3155) attempts the preferred build, then a different build if startup fails. On success it records the selected path and can change the active build. Success of the preferred build does not necessarily clear an older fallback. [Engine](../../../engine/uci.js#L199) remembers a reported name. The background worker [starts independently](../../../analysis.js#L6517) from the primary scoring pool.
- The [annotation receiver](../../../analysis.js#L6441) checks legality, depth, lines and a [context key](../../../analysis.js#L6390) based on mutable build state. That does not establish which binary produced the lines. A new build can trigger a render, another panel request and a replacement job before the original attempt finishes.
- E366 covered cancellation and worker failure after startup with two offers. E367 includes the original render-to-request connection, failure during startup and a longer queue. Its results cannot be called browser confirmation.

## Reproducible test

Lock runtime modules and E366's snippet assembler to 5f0e35954dc9ac5058fdaaaba0f8fabd358486e1 and record source digests. Run each case in a fresh VM with the same production snippets as E366, adding renderEngineCurrent. Stub visual rendering, persistence and device boundaries. Record save snapshots and accepted replies without changing the receiver's decision. A scripted worker answers the real UCI wrapper. Virtual timers run to quiescence with a 500-task limit, natural asynchronous continuations and no parallel worker ownership.

Use the [invented position](driver.js) with four white rooks and four black pawns. A sequence of four separate rook offers and pawn captures must independently trigger requests 0, 2, 4 and 6 through the classifier. The numerical scores are invented to force this branch and are not evaluations of the board. The actual engine is never run. Use the appropriate null context tag for a setup board and allow unsupported numerical fields to remain null. Assert unchanged numerical outputs and primary root records at saves and receipt. Supply legal depth-16 MultiPV2 interim messages in full-history searches. A transport failure occurs before bestmove. For each acceptance record the primary tag, worker path, all names seen so far, cache build, any explicit verification metadata, classifications, stored and usable annotations. Request the same context after completion except on the explicit interruption controls.

Compare three policies on every [script](study.mjs).

1. Use the unchanged production scheduler.
2. Use E366's bounded tail retries, which constrain additional requests but may still create a fresh worker at every original root.
3. For targeted verification only, pin one recognized build consistent across primary roots and current context. Use [an isolated worker](pinned.js) that cannot change global build labels or fall back. Require exactly one reported name matching the expected major before and after a search. Record its build and name with new evidence. Require ownership, generation, position and build consistency at use. Limit starts to three per job including one possible delayed boot retry, while retaining E366's search retry policy. Give up on a handshake timeout or an identity discrepancy. Preserve unresolved requests. This budget is an engineering hypothesis.

Use healthy 18 and 19, a transient preferred startup failure, persistent preferred startup failures in both directions, a fallback-scored review after preferred recovery, wrong or absent major, a changed name with and without restoration, both builds failing, a virtual 60-second handshake timeout, one or two transient search faults, failures at every request, fallback after an earlier acceptance, stop during ordinary startup, silent startup and search, an isolated generation bump without replacing positions and contradictory primary metadata. Require the shipped complete-analysis and scoring/rating evidence checks to pass in every case except the intentionally mixed fixture. Stop controls invoke the scheduler's stop function directly with the review still visible. They do not model every side effect of a full game or settings change. The generation-only and mixed-root cases are defensive controls, not evidence that these inconsistent states arise in normal use.

Require full healthy results in all arms. The pinned arm must finish the healthy, recovered-primary, transient boot error and recoverable search fault controls. Any wrong-build, wrong-major, ambiguous, stale or partial acceptance in the pinned arm fails the check. Require no change of preferred or fallback display in that arm, no more than three starts, no unbounded retry on navigation and no abandoned worker. Record skipped work and losses of availability. Compare real application behavior in the other two arms to explicit trace assertions, including whether prior results remain usable after a restart.

## Commands from repository root

~~~powershell
(Get-Process -Id $PID).ProcessorAffinity = 4
$dir = 'research/experiments/E367-verification-identity'
node --test --test-timeout=15000 --test-concurrency=1 "$dir/*.test.mjs"
node "$dir/diagnostic.mjs"
~~~

The last command prints deterministic synthetic evidence only. Keep the SHA-256 of pretty-printed JSON with LF line endings and one final LF. Expect a few seconds on one CPU. The full trace is regenerable. This mechanism check has no hardware timing, frequency, engine quality, historical trust, browser or release inference. A UCI name cannot authenticate the binary, identify a distinct same-major network or establish search correctness. Explicit provenance on newly produced evidence does not migrate saved legacy annotations. Shared foreground/multiline and analysis-mode searches are out of scope.
