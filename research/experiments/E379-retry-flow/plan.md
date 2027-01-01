# E379 · Can a background verification undo another review?

## Question

[E375](../E375-interrupted-save/RESULT.md) showed that retrying a failed whole-review save could overwrite newer primary scores in Chrome. It called the annotation receiver and retry handler directly. In the actual application a dirty verification queue [saves again on exit](../../../analysis.js#L6544). That can clear an earlier failure. It can also submit a second stale snapshot.

Test the actual scheduler and its two save sites, the DOM status and the Retry saving button. Is there a retryable snapshot after the queue ends? Can either automatic save overwrite a newer review without any write rejection or manual retry? Can a guard preserve that replacement and still retry a genuine failure? This is a controlled reachability test. No field incidence, timing, rating quality or deployment inference.

## Fixed design

Use [E375's pinned source assembly](../E375-interrupted-save/source.mjs) at `4abb197218b25d4acd208cd4269ff9f036ecf54f`, including the runtime locks against `04d8d996dccbaa97c8d6e813dfd2006209639aee`. Two independent sequential local Chrome profiles. Each runs [six pairs](protocol.js) with alternating first arm, distinct synthetic game IDs and fresh same-origin extension frames. One logical CPU, no external requests, no engine files, no worker activity. The two frames A and B share real Chrome local storage and Web Locks. Stub presentation outside the save banner, metadata and practice as in E375.

Seed one complete primary analysis at +650 centipawns with two preserved verified awards at indices 4 and 6. Open it in both frames. Frame A schedules the existing targeted background queue, including its initial idle delay, context and history checks, dirty tracking, inter-search delay, termination and final save. The [driver](driver.js) supplies two scripted same-build replies instead of starting Stockfish. Index 0 earns an award and changes the grade, triggering [immediate saving](../../../analysis.js#L6457). Index 2 resolves negatively, so only the dirty flush persists that new evidence. Require exactly two writes **requested** by the scheduler in each trial. The harness never adds a compensating save.

Gate the first reply until the specified replacement, if any. Hold the second reply until A's first save settles and the controller observes its status. Release after any specified replacement. This imposes the order of events without racing timers. A failed submission is injected immediately before the indicated call to storage.set, only in A. This models a rejected call with no effect in storage. B's replacement uses the ordinary application save of a fabricated completed SF19 Lite review at +810. The same-build replacement deliberately changes scores. It supplies no follow-up annotations. Reopen with SF19 Lite selected regardless of which review survived. The harness stops at a restore rejection. A real application [starts analysis](../../../analysis.js#L9904) at that point.

| Scenario | Injected rejection in A | B replaces primary | Expected existing path | Expected guarded path |
| --- | --- | --- | --- | --- |
| transient | First write | Never | Early error clears on flush | Same |
| recover | Both writes | Never | Retry saves both replies | Same |
| stale-retry | Both writes | SF18 to SF19 after flush, before retry | Retry restores old SF18, reopen declines | Preserve SF19 and report replacement |
| stale-final | Final write only | SF19 to SF19 after flush, before retry | Retry restores original score | Preserve newer score and report replacement |
| late-flush | None | SF18 to SF19 between writes | Automatic flush restores SF18, reopen declines | Preserve SF19 and report replacement |
| late-both | None | SF19 to SF19 before either write | Both writes use original primary | Block both writes and report replacement |

## Save status and guard

Create the actual [save banner element](../../../analysis.js#L1798) using the existing DOM helper. Use the existing [renderer and listener](../../../analysis.js#L8849). Measure banner text, button text, nonempty layout rectangles, aria-disabled, pending map size and beforeunload warning registration. Only click if the Retry saving button exists and is available after the final save. Call its DOM click method and observe the synchronous Saving… state and the settled state. No direct handler invocation. The harness does not test production CSS, translated strings, pointer accessibility, how long a player sees the banner, or whether the browser would display a native unload warning. No one interacts during a search.

In the isolated [guarded assembly](source.mjs), label the immediate and final scheduler saves as secondary. Keep explicit primary replacement unchanged. Carry the original canonical primary evidence and the subset of unresolved indices now verified into both snapshots, including retries. Under the existing Web Lock, check the current PGN and record, compare the primary evidence and [merge each delta](../E375-interrupted-save/policy.js) only if it passes [E372 validation](../E372-saved-verification/policy.mjs). Recompute summary projections from the union. Compare the full primary excluding only optional annotations. Previously stored verification for this fixture must survive unchanged. Do not retry a superseded snapshot. Remove only that exact pending snapshot and show “This review changed elsewhere. Reopen it to see the saved version.” Ordinary write failures remain retryable. The old working view is never silently switched to B's review.

This prototype covers one open game per document, known trustworthy seeded annotations, an explicit primary replacement and a fixed queue. It gives no general solution for conflicting primary writes, in-flight retries during an active search, unknown older annotations, overlapping changes within one document, deleted records, permanent errors, notice dismissal after navigation, browser shutdown or stale settings. The continuation of a synthetic search after B's save is intentional. A changed review may require explicit reload. The same-index policy retains E375's conservative conflict rule.

## Gates and reproduction

The [oracle](oracle.mjs) checks the first save, final flush, retry availability and result, exact storage calls and injected errors, both searches, one termination and the fresh reopen. Require canonical primary, analysis, original annotations and library hashes, excluding the row's wall-clock savedAt timestamp. Check scores, builds, exact indices, favorite, unique library rows, pending checks and awards. A protected replacement must equal B's saved record, including the absence of earlier annotations. A retry against an unchanged primary must keep its two historical annotations and both new results. No additional keys or engine workers. Both profiles must agree exactly after dropping trial durations. Unexpected outcomes trigger investigation.

Run from the repository root in a fresh PowerShell process. Prechecks use a lightweight DOM adapter, in-memory storage and shortened waits. They validate wiring only. Freeze all study sources before the browser steps. Use one clean, fixed revision for both profiles. Allow a 60-second watchdog per profile. Keep the two printed run directories and verify them offline. No deletion is required.

~~~powershell
(Get-Process -Id $PID).ProcessorAffinity = 4
$dir = 'research/experiments/E379-retry-flow'
node --test --test-timeout=20000 --test-concurrency=1 "$dir/*.test.mjs"
$rev = git rev-parse HEAD
node "$dir/run.mjs" $rev
node "$dir/run.mjs" $rev
node "$dir/check.mjs" research/runs/E379/run-XXXXXX research/runs/E379/run-YYYYYY
~~~

Any positive result is evidence for an implementation review. This study makes no production changes.
