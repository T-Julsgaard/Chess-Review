# E479 · Can a conditional switch keep the beginner gains?

2027-01-02 · D025 June development only

[E478](../E478-sustained-play/RESULT.md) lost useful beginner flags
when the second half lacked support. Test a fallback to the original
whole-game E477 RMS percentile in both methods. This concerns additional
high flags, with no change to strength, accuracy, engine or extension.

## Fixed comparisons

Keep the E477 high, low, abstention, lost-mate and joint severity
protections. Use its RMS-only whole-game additions as the baseline.
Repeat separately on all eligible games and on its disagreement subset.
No flags from other games, results, age, audit or weights enter the
selector. Test two choices in each rating method.

* Primary uses the E478 chronological weaker-half rank when supported.
  Otherwise retain the whole-game decision.
* Alternative places the cut to minimize the absolute difference in
  the two contested counts. Search only cuts with at least ten
  decisions and five contested ones per half. Break ties by distance
  to the midpoint, then earlier cut. Use E478 WDL opportunity criteria.
  Apply exactly the same rule to the reference pool and queries.
  Include all nonforced decisions when scoring. No qualifying split
  or insufficient reference support means the same fallback.

Verify that the alternative supports every chronological query before
peer support and report any differences afterward. Separate the effect
of new eligibility from changes to the chosen cut or reference by
reporting three strata of queries (both supported, newly supported,
neither). Include lost support as an explicit fourth check. Retain
whole-game and E478 matching precision, threshold, ratings and folds.

## Decision criteria

Preserve corrected pairs and all denominators. Count all flags, gains,
displacements, cleaner and worse sides, positive and negative changes
per player and safety outcomes. Include all, incomplete, exceptional
and symmetric comparisons. For a volume control, within each starting
band, sample, held fold and eligibility group, use each switch's
fallback unchanged. Among routed games take the same number of flags
by original whole-game rank, splitting cutoff ties equally. Report a
separate change against this control and the unrestricted baseline.
Within common support only, compare each rank with the baseline
at its original number of whole-game flags in each block. This
extra diagnostic isolates ranking from shifts in coverage and volume.

Use E476 stratified player bootstrap with 5,000 draws and seed 479
onwards. Require E476 gates on all additions, no decline in net rates
against unrestricted or matched flags in either main 800–999 or
intermediate sample on all pairs, no loss in the net on exceptional
pairs vs baseline and no new offer of mate, unresolved missed mate,
realized loss or wrong-side exceptional flag. Show improvement and
regression counts even with a nonnegative net. Evaluate both samples
below 800 and the supplemental players separately. Conditional
bootstraps hold the volume cuts fixed. These outcomes can reject
rules, but do not validate them for release.

## Verification

Run ./research/experiments/E479-supported-switch/replay.ps1 -Revision
with frozen hash and the same E281_SOURCE and ignored inputs as E478.
Require paired inputs and E478 replay, identical normalized records
and results across two independent exports. One processor, 6 GiB heap,
target under five minutes per pass with an 1800-second limit. Each
tracked JSON under 4 MiB. Restart interrupted passes in fresh exports.
No new engine work, raw records in reports or July access.
