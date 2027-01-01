# E375 · Can a delayed verification replace a newer review?

**Yes, under a specific sequence of saves.** In both Chrome profiles, retrying an older failed verification replaced the newer primary review in storage. The original build tag returned with its original scores. This is a rollback of saved work. The study found no case of SF18 scores being relabeled as SF19. It cannot estimate how often users encounter this sequence.

## Evidence

On 2027-01-01 UTC, two fresh Chrome 159.0.8154.113 profiles each ran six paired controls on one logical CPU. All 24 trials matched the [planned expectations](plan.md), including the expected failures of the existing save path. The [paired record](results.json) includes raw and lifecycle hashes. The [checker](check.mjs) validates the simultaneous winner separately before comparing normalized records.

- Frozen study `4abb197218b25d4acd208cd4269ff9f036ecf54f`, application baseline `04d8d996dccbaa97c8d6e813dfd2006209639aee`.
- Stable SHA-256 `241e871b50347f1c2eb6802b697cbac5c7258c81b6f2054172de10ed543afb24`.

Separate extension documents shared real Chrome local storage and Web Locks. The [harness](source.mjs) extracted application functions and supplied synthetic positions, legal scripted replies and invented scores. No engine workers ran. Scores below are in centipawns. Indices identify positions before moves.

| Control | Existing save path | Isolated guard |
| --- | --- | --- |
| SF18 verification retried after a new SF19 primary save | SF18 +650 and award 0 replaced SF19 +810 | SF19 +810 remained intact, one failed retry retained |
| Same sequence with both primaries on SF19 | Earlier +650 replaced +810 | New +810 remained intact, one failed retry retained |
| Two successful writes for different indices | Only 2 survived in both profiles | Both 0 and 2 survived |
| Negative verification followed by a contradictory positive at 0 | Positive replaced negative | Negative retained, no award, second save blocked |
| Close before submission, then reopen and repeat | 0 survived, then 0 and 2 survived after acknowledgement | Same outcome |
| SF18 removed from the registry | Restore declined | Read-only view retained awards 0 and 2, left 4 and 6 unresolved |

## How this can happen in the application

1. **Two live documents share a saved game.** [New reviews can open in separate tabs](../../../analyze-flow.js#L26). Both must resolve to the same [library ID](../../../analysis.js#L8779) in the same profile. The study used separate same-origin frames with a common synthetic game ID.
2. **Document A has a completed review and a failed save.** An accepted [annotation](../../../analysis.js#L6441) can change a grade and trigger an immediate save. [Saving](../../../analysis.js#L8951) clones the whole analysis, including the primary scores and build. A failed write leaves that snapshot in [document-local memory](../../../analysis.js#L8904). A must stay open and the failed snapshot must remain current for that pending key.
3. **Document B finishes a replacement review.** For example, the [Build selector](../../../analysis.js#L7472) can [schedule reanalysis](../../../analysis.js#L8272) and [save the completed review](../../../analysis.js#L9743). The study called the save path directly with changed primary evidence. The same-build control deliberately changed scores to test whether a build check alone would suffice.
4. **A retries after B's write succeeds and storage is writable again.** The [Retry saving button](../../../analysis.js#L8863) resubmits the snapshot. The [library lock](../../../analysis.js#L8875) serializes writes and the [commit](../../../analysis.js#L8915) preserves the favorite flag. It never compares the stored primary analysis with the snapshot's original primary. A later write can therefore undo B's completed work.

The [script](protocol.js) invoked the retry handler directly and reopened with the build found in storage. A user still preferring SF19 may instead hit a [restore rejection](../../../analysis.js#L8835) and [automatic reanalysis](../../../analysis.js#L9904). That path was outside the test. The [driver](driver.js#L90) injected one rejection before submission and issued one save per annotation. In normal background work, a [final dirty save](../../../analysis.js#L6533) may supersede an earlier failure or may itself arrive after B's save. A single early failure is insufficient to predict a visible retry.

## Implications for retirement

A primary reanalysis intentionally replaces the review. Secondary verification should only add evidence to the exact primary that requested it. The [proposal](policy.js) compares the opened, proposed and currently stored primary under the lock, excluding only nested verification results. It merges a validated single-index change and recomputes summaries. It explicitly allows B's primary replacement. It cannot resolve competing primary saves, decide which contradictory reply is correct, or recover failed retries after closing A. The harness explicitly identified secondary writes. Carrying that intent through every real save, including batched changes, remains untested.

The archive control distinguished readable SF18 metadata from a runnable build by removing a registry entry. With SF18 registered and selected, both arms restored. Changing the preference alone caused both to decline. The guarded archival view used document-local settings and refused extra verification. This did not exercise a missing binary at startup, run SF19 against SF18 evidence or test a complete upgrade. Closing a document before submission or after acknowledgement also leaves interruption during a storage call and power loss unresolved.

**Next check.** Reuse the two synthetic documents with scripted engine replies, the actual background scheduler and the rendered Retry saving button. Compare one rejected immediate write with rejection through the final dirty save. Put B's acknowledged replacement before A's final flush or retry. Verify that neither can undo the new primary, that the UI distinguishes a superseded verification from a retryable failure, and that reopening under B's unchanged preference needs no new analysis.
