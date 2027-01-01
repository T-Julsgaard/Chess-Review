# E377 · Broad high and low loss flags

**Pending paired verification.** The [protocol](plan.md) fixes the scoring, subgroup checks and failure criteria. The real-game analysis has not run yet.

From the repository root run `powershell -NoProfile -File research/experiments/E377-broad-tails/replay.ps1 -Revision <full committed hash> -ReferenceRun 317c7ab5f12b416587772f75628d82d1`. The ID is the ignored E371 run containing the two training references. Do not commit the reference. After interruption restart with the same arguments in a fresh export. No new searches or acquisition.

Check each month's `screen` and `groups.under2000.metrics`. Inspect the two directions of `exceptional.netHigh` and `exceptional.netLow`, the `all.cleanerLow` and `all.otherHigh` rates in the two beginner bands, and `lowTwice`, `highTwice`, `unsupportedTwice` and the corresponding `Thrice` rates. Counts are unweighted, rates use each sample's design weights. Combined net divides signed flags by two per selected pair. Only raw percentiles decide the screen. The July summary also requires the June and prior controls. Neither an unsupported game nor a central score provides evidence for a high or low flag. These are descriptive comparisons with a broad blitz reference.
