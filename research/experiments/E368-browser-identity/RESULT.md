# E368 · Verification build mismatches reproduced in Chrome

2027-01-01 · [Locked protocol](plan.md) · [Paired results](results.json)

**The secondary search can use a different build from the primary
review after a startup failure.** Both disposable Chrome profiles
reproduced this path. The earlier [queue change](../E366-browser-queue/RESULT.md)
alone cannot protect against it. Keep the candidate isolated.

## Separate real and scripted checks

The two actual packaged engines each received only `uci`, `isready`
and `quit` in a dedicated extension with checksummed files. Both
profiles reported `Stockfish 18 Lite WASM` and `Stockfish 19 Lite WASM`.
Those names support the proposed major-version checks for this build.
A name cannot prove binary or network identity.

A separate extension with no engine binary ran 37 scripted trials per
profile using four invented offers. The classifier, worker lifecycle,
panel rendering path, failure events and queue were exercised in Chrome.
Returned lines and faults were synthetic. The results describe code
paths, without estimating failure prevalence in real reviews.

| Scenario | Current scheduler | Same-build prototype |
| --- | --- | --- |
| Healthy 18 or 19 | Four verified | Four verified |
| One startup error | Four accepted with mismatched path or key | Four verified after a retry |
| Preferred version stays unavailable | Four accepted from the other build | All four pending |
| Preferred version recovers during fallback review | Four mismatches | Four verified with the primary build |
| Wrong or missing UCI name | Four accepted | No search |
| Name changes during second check | Four accepted | Only the first retained |
| Two search crashes | All pending | Four verified after retries |
| Startup fails after explicit stop | New fallback job ran four checks | No new search |
| Every search crashes | One worker, all pending | Three workers, all pending |

In the last scenario the prototype stopped before reaching the fourth
offer. It protects integrity at a cost to availability. With one
valid result followed by a crash and a failed restart, E366's retry
alone lost the earlier visible award and added three on another build.
The prototype kept the first and left three pending. A stopped search
or exhausted retry must not be presented as evidence against a move.

## Verification and next step

Revision `bfdb1e8c`, one CPU, Chrome 159.0.8154.113. The two profiles
took 57.9 and 53.2 seconds. Each ran 69 scripted workers and two real
handshakes. All worker lifetimes closed. Independent [trace replay](check.mjs)
matched the normalized event hash `fd32c42c` in both profiles.
The stop-before-failure case uses an acknowledged stop before a
scripted failure. It does not measure a real 60-second timeout.

Before proposing integration, define how to handle saved evidence with
unknown build, how to retry pending checks explicitly and how to keep
foreground or multiline requests from mixing sources. No production
change.
