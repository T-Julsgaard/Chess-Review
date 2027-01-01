# E363 · Slow two-line verification and recovery

2027-01-01. Synthetic mechanics only. One E351 application pass reportedly timed out at the depth-16 verification call. Its cause and position are unknown here. Do not inspect, replay or alter any study inputs, active jobs, engine files or production behavior.

## Distinct failure paths

- [E326](../E326-brilliant-verification/engine.mjs) wraps startup and verification in separate hard 15-second operations. A timeout terminates the worker. The timer knows nothing about completed depth or nodes. [E351](../E351-july-awards/search.mjs) saves deep queries individually and completed application checks only after the root's analysis returns. An exception there is a failed attempt. It cannot be counted as an ordinary label or a withheld award. Keep the existing binding and checkpoints on an unchanged retry. Never edit a registered timeout in place.
- [The shipped wrapper](../../../engine/uci.js) has a 120-second renewable silence timeout. Repeated messages can keep it alive as shown by [the reliability study](../../../docs/benchmarks/2026-12-30-engine-retirement/RELIABILITY.md). [E358](../E358-cancel-check/plan.md) covers cancellation of a separate node-limited pass. Neither tests the two-line scheduler after a failure.
- [The extension](../../../analysis.js) does not wait for this background annotation to show primary results. Its scheduler catches exceptions outside the position loop. Test whether a failed attempt strands the rest of the checks and whether asking for the same context again retries them. Verify the effect of an explicit reset separately.

## Frozen synthetic scenarios

Use no engine, game records, fitted model, browser, application profile or network. A virtual clock supplies deterministic wall times. Extract the original E326 timer and the current application scheduler and annotation receiver unchanged. Provide only controlled legal opening roots, predeclared pending indices, synthetic scores, a promise stand-in and stubbed UI, persistence, waiting and busy state. A pending index is forced in the fixture. The test makes no claim that its opening move deserves an award. Only the maintained receiver decides whether the returned tactical evidence is eligible to be stored. Classification and user-facing rendering are outside this fixture.

Test timely natural completion, a progressing result after 15 seconds, silence, duplicate chatter, counters that advance forever, a late reply after termination, cancellation, stale context, failures, and completed yet invalid two-line evidence. Preserve the actual score object and all lines on natural completion, with no guessed result on any interruption. Require zero changes in the synthetic primary best and played scores. Use the same exact terminal result for the fast and slow controls. No fallback to a different engine, depth, line count, node budget or replacement score.

## Candidate for a future amendment

On an exclusive depth-16 MultiPV2 job only, report 15 seconds as a **slow marker**. Expire after 15 seconds without credible progress or at 60 seconds absolute, whichever comes first. Renew the idle bound only for increasing node counts on valid scored rank 1 or 2 messages or a newly completed, strictly deeper coherent two-line iteration. A heartbeat, repeated score, shallower iteration or malformed rank does not provide progress on its own. Deadline equality belongs to timeout. Check monotonic time again on output and completion, not just timer firing. Cancel or fail closed by invalidating ownership before termination. Never publish from a late promise. This virtual-clock stress policy is uncalibrated. Do not apply it to intentional live analysis.

Separately exercise a bounded continuation policy. Try each requested index once in order, then retry only transient timeouts or worker failures once, after later indices have had their chance. Require a new, exclusively owned worker per attempt and no overlap. Require explicit closure before replacing a failed worker. A closure failure aborts further work. Preserve unverified status after exhaustion and never busy-loop. Stop on changed context or explicit cancellation. Existing PowerShell jobs and production remain untouched.

For a real follow-up keep the original engine identity, full position history, fresh worker, depth 16, Hash 16 MiB, Skill 20, MultiPV 2 and ucinewgame protocol. Register any timeout change separately. Require matched complete main and replay evidence with process exits and no substitutions. Keep elapsed time and retry counts separate from outcome hashes. Gate aggregate research reporting on full completion. Prior verified checkpoints require explicit binding checks before reuse across revisions. Preserve the E351 total application cap. If an engine process cannot be reaped by the parent, stop launching replacements and fail the run.

## Reproduce

From the repository root pin one logical CPU. Run both synthetic test passes with the same source revision. Record source fingerprints and deterministic summaries from the diagnostic. Runtime should be seconds.

~~~powershell
(Get-Process -Id $PID).ProcessorAffinity = 4
$dir = 'research/experiments/E363-verification-timeout'
node --test --test-concurrency=1 "$dir/*.test.mjs"
node "$dir/diagnostic.mjs"
~~~
