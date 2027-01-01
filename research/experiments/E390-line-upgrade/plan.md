# E390 · Can a review gain a third analysis line without a false conflict?

## Decision

[E382](../E382-full-reviews/RESULT.md) found an older tab could restore outdated scores. Its prototype compares the full opened analysis under the library lock and rejects any change to an existing annotation. Its single-tab control went from one line to two and back to one. What happens when that same tab requests **three**?

The [setting](../../../analysis.js#L7491) offers all three counts. The [scheduler](../../../analysis.js#L6510) only reuses an annotation at least as wide as requested. The [receiver](../../../analysis.js#L6452) replaces the annotation in memory. A grade change triggers an immediate save and a dirty queue triggers a final save. [E382](../E382-full-reviews/policy.js#L27) treats a different annotation as a conflict. That can affect later settings saves even without another tab. The question is whether a narrow exception can preserve all existing evidence.

## Frozen design

Run an entirely synthetic Node experiment with no engine binary, browsers, internet, profiles, customers, training data or rating evaluation. Use one logical CPU. [Source assembly](source.mjs) verifies the experiment against the frozen revision and the imported source against E382 revision `42175aab308a0f1b3081d053a723e958d4d1659c`. Keep every run separate. No shipped code or data changes.

Use [E367's eight-ply synthetic rook fixture](../E367-verification-identity/driver.js), its fabricated completed SF19 Lite review and calibration, and [E366's assembly](../E366-browser-queue/source.mjs) for the application classification and panel queue. Extract the settings, save, retry and restore paths from [E382's two generated application arms](../E382-full-reviews/assemble.mjs). Invoke the actual settings handler and background scheduler. Substitute an in-memory JSON store, serialized promise queue, virtual timers, inert rendering helpers and legal scripted engine replies. No foreground panel requests or simulated clicks. The save warning is measured by pending state and the conflict flag. There is no rendered UI.

1. **Stock** keeps the existing save behavior.
2. **Guarded** uses the exact E382 guard. A matching baseline is required but any changed existing annotation is rejected.
3. **Upgrade** keeps the E382 approvals and permits a narrow additional [case](policy.mjs) only for immediate annotation or queue flush. Recheck the opened version, archive status, ID and PGN. Capture the context from the tab at snapshot creation. Require the same root build and context and [E372's original two-line checks](../E372-saved-verification/policy.mjs), including a matching engine name and major tag, legal first moves and sufficient depth. Require the same saved value after reducing each new triple back to its original pair. No other change, even to the other settings, may accompany the promotion. Require a legal distinct third first move, matching depth, exact bound, correct rank and a finite centipawn or nonzero integer mate score. The whole batch succeeds or fails together. No merge with a second writer.

## Prespecified tests

Seed a complete review with one line. Request two and await all writes, then three. The two-line script gives the second offered rook a winning alternative. Require three positive awards and one negative, three immediate annotation saves and a final flush. Require the primary score digest, both prior line ranks and awards to stay fixed through a compatible promotion. At three lines the classifications stay unchanged and the dirty queue flushes. Except in the collision case, restore in a fresh VM with the saved three-line preference and run the background queue. Then select one line and change the rating mode from Moves only to Use recorded rating. Verify stored and local widths, score and annotation hashes, award indices, calls by save site, transient warnings, conflict flags and the stored mode. Count repeated decision searches separately from the terminal array entry, which has no following move and never receives an annotation.

| Control | Stock | Guarded | Upgrade |
| --- | --- | --- | --- |
| Tagged, unchanged original pair | Accept | Conflict | Accept |
| No build tags on either width | Accept | Conflict | Conflict |
| Second rank changes by 1 cp on one decision | Accept | Conflict | Conflict |
| One new triple says Stockfish 18 | Accept | Conflict | Conflict |
| Same-build stored primary changes during search | Overwrite competing value | Preserve | Preserve |
| Reject the first three-line write before storage | Retry succeeds | Conflict before injection | Retry succeeds |

An accepted promotion must avoid all eight repeated decision searches on reopen and save the later mode without losing annotations. A conflict at three leaves the two-line record in storage, so expect eight repeated decision searches, another conflict and a blocked mode save. The competing-write fixture replaces the stored primary score and row timestamp after the line setting save and before the first reply. Check the entire simulated store against that replacement before any reload. It tests stale detection, not real interleaving. The fault fixture invokes the original retry handler only after the queue settles. Require a pending warning only for a rejected submission. A guard conflict is distinct from a storage error.

## Limits

The new exception is deliberately narrow. Production replies do not carry the synthetic verification tag. A legitimate wider search can reorder moves or change scores. The strict comparison will block those cases. A matching tag cannot prove worker identity. Only first moves are validated. This study does not check all PV continuations, numeric ordering, mate distances, arbitrary old reviews or first-time annotation admission. Existing E382 approvals are unchanged. The injected stale store is synthetic, and these results cannot quantify browser latency, the probability of contention or the proportion of real searches eligible for promotion. An unresolved annotation change should be distinguishable from an actual competing write before considering a release.

## Reproduce

From the repository root in a fresh PowerShell process, run only the synthetic prechecks before freeze. After freeze invoke each study sequentially on the same revision. A run has a 120-second deadline. Interrupt with Ctrl+C and restart the unfinished run. Each complete stdout document includes the locked hashes, a digest of every raw step and the 18 scenario summaries. Add `--trace` to retain the steps. Require two complete runs with identical digests and summaries. No partial output counts.

~~~powershell
(Get-Process -Id $PID).ProcessorAffinity = 4
$d = 'research/experiments/E390-line-upgrade'
node --test --test-timeout=20000 --test-concurrency=1 "$d/study.test.mjs"
$rev = git rev-parse HEAD
node "$d/run.mjs" $rev --trace
node "$d/run.mjs" $rev
~~~
