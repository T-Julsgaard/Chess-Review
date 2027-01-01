# E375 · Can an annotation save replace another review?

2027-01-01. Synthetic browser reliability screen. [E372](../E372-saved-verification/plan.md) simulated reopens and companion records in memory. [Earlier conflict tests](../../../docs/benchmarks/2026-12-30-engine-retirement/PRESERVATION-STRESS.md) protected whole reviews under a shared lock. Neither established whether late, independent annotation saves can safely coexist. Here the primary scores must survive, compatible annotations should combine, and an unavailable SF18 binary must not make its old scoring metadata unreadable.

## Boundary under test

Use one logical CPU and one local headless Chrome via private pipe. Each run creates a new, empty profile and a temporary extension whose only permission is storage. No engine binary, site access, downloaded code, profile data, user games, fitted weights or network connection. Disable background networking, updates, sync and hostname resolution. Reject external requests, any worker targets or preexisting extension records. Use the same extension origin for separate iframe documents with independent review state, real chrome.storage.local and navigator.locks. Destroy documents and load fresh ones at defined boundaries. This does not restart the browser process.

[Assemble](source.mjs) the reviewed sources from 04d8d996dccbaa97c8d6e813dfd2006209639aee. Verify source hashes at that baseline, at the study revision and locally. Use the original saveToLibrary, persistReviewSnapshot, Retry, updateLibrary, trimLibrary, readmission checks and restoration assignments. Keep the primary scoring, grading, annotation receiver and both summary builders. Stub unrelated presentation, practice and metadata. Use the previous four-rook [synthetic position](../E367-verification-identity/driver.js), invented primary scores, synthetic game IDs and legal scripted two-line replies. No real analysis is launched on a rejected restore. Log injected storage errors at the production catch boundary. Only the two documented pre-set injections change storage behavior.

The stock arm follows the current save path. In the [guarded arm](driver.js), identify a single verification delta at submission. Compare the opened, proposed and currently stored primary review under the same library Web Lock. Compare canonical serialized PGN, settings, build, evaluations and full roots excluding only optional annotationSearch fields. Require the existing entry and matching library record. Admit validated entries using [E372](../E372-saved-verification/policy.mjs), merge only the incoming index, refuse conflicts and project awards, pending checks and button summary from the union. An intentional new primary save uses the ordinary path. The guarded version retains the existing review record format and updates nested evidence directly. This screens a narrower alternative to E372's detached record. Do not extrapolate it to general primary-write conflict resolution.

Separate runnable builds from historically readable metadata in the archive control. Remove SF18 from the disposable script registry while retaining the ability to interpret its old score tags. In the guarded arm only, try a read-only SF18 view with local settings for that one document. Leave the normal PGN, settings, score and rating checks in place. Do not change any stored preference or send SF18 work to SF19.

## Gates

[Fixed schedule](protocol.js), alternating the leading arm. Twelve trials per profile use distinct synthetic IDs and retain a favorite flag. Check the original and reopened scores by value and SHA-256 of canonical primary evidence. Require matching stored and recomputed indices, one library entry per game, correct build, no unrelated keys and no worker activity. Timestamp and simulated boundary diagnostics are excluded from primary evidence.

| Case | Shipped behavior to test | Guarded requirement |
| --- | --- | --- |
| Missing SF18 | Restore gate declines the archived review | Read-only with two known awards and two unresolved roots. Preserve the analysis unchanged. |
| Stale retry across builds | An injected write failure queues an SF18 annotation. Retry can replace a newer SF19 review. | Refuse retry under the lock, retain the unsaved item and keep the replacement unchanged. |
| Stale retry on the same build | Repeat after primary score changes from 650 to 810 on SF19. | Detect changed evidence even with the same build and game ID. |
| Simultaneous disjoint replies | Two contexts save indices 0 and 2 concurrently. Both writes can succeed with only one result left. | Preserve both independently confirmed awards. |
| Contradictory replies | A second writer proposes a positive for an index with an already verified negative. | Keep the first evidence and empty award list, flag a conflict and retain the second save for review. |
| Interrupted update | Close after the second annotation is snapshotted under lock but before storage.set. Then reopen, save again and close after acknowledgement. | Both arms must preserve the first result before acknowledgement and both results afterward. |

For the missing-binary case, include separate controls with SF18 still registered, with its registry entry removed but preference unchanged, and with a changed preference alone. Distinguish the admission result from the actual full application response. For interrupted writes wait for another lock holder after document removal. This is a controlled interruption before submission. It cannot show what happens during an in-flight browser storage call, power loss or disk corruption.

## Freeze and reproduce

Prechecks compile both modules and exercise the [oracle](oracle.mjs) with an in-memory adapter only. Decisive evidence requires two post-freeze profiles. Run sequentially in a fresh PowerShell process without moving HEAD. Browser watchdog 60 seconds per profile. Allow roughly 100 MB per profile and tens of seconds per run. No random seed. Retain the printed ignored run directories and local traces. Compare results with [offline replay](check.mjs) without opening the profiles. Verify each simultaneous control independently before normalizing which single winner remained. Other than its winner and elapsed time, events must agree across both profiles.

~~~powershell
(Get-Process -Id $PID).ProcessorAffinity = 4
$dir = 'research/experiments/E375-interrupted-save'
$rev = git rev-parse HEAD
node --test --test-timeout=20000 --test-concurrency=1 "$dir/*.test.mjs"
node "$dir/run.mjs" $rev
node "$dir/run.mjs" $rev
# Use the two newly printed directories.
node "$dir/check.mjs" research/runs/E375/run-XXXXXX research/runs/E375/run-YYYYYY
~~~

A failure to reproduce an expected hazard requires investigation. This does not validate normal UI status, an unavailable primary worker during new analysis, legacy migration across all settings, arbitrary archive provenance, library limits, quota exhaustion, cleanup, competing primary reanalyses, other browser versions or other browsers. A verified negative is stored even when there is no award. An absent worker leaves unresolved checks unavailable. No production edits or release conclusion.
