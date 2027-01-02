# E463 · Can rounding explain the remaining order failures?

2027-01-02 · D025 June development · [E462](../E462-pooled-ranks/RESULT.md)

## Question

A 50-point grid can make a small win disappear. On the existing
E454 learned, E460 half and E462 pooled estimates, distinguish signal
from sensitivity to rounding across games. The purpose is to decide
whether rounding alone warrants further work. Never pick an offset
or excuse an earlier failure. No new scores or changes to any
previous release criterion.

## Method

Reproduce the E452–454, E460 and E462 hashes on the same held-player
splits. Compare each of the three formulas with RMS on both Peers
and the account-free percentile. Use E324's pair, one per eligible
player. Keep both general samples and the extra beginners separated,
the same starting bands, all, incomplete and exceptional pairs.
Recheck actual displayed counts and changes against prior results.
Separately compare continuous estimates before any grid or display
clamp, after clamp to 0–5000 for Peers or 0–100 for percentile, and
after rounding. Count affected clamps. For actual strict wins lost
versus RMS, separate unrounded losses, raw ties and still-positive
margins lost only on display.

For sensitivity use the clamped values. Divide by the display step
(50 or 1) and take floor after adding a shared phase t between zero
inclusive and one exclusive. The actual grid uses t = 0.5. Shift both
games and both profiles together. Accumulate all phase boundaries
at which a tie can change. Integrate with exact interval lengths,
without phase sampling. Report shares of one step with negative,
zero and positive changes. Verify against the analytic expectation
of each game pair's order sign, the normalized score gap clipped
to [−1, 1]. Each tie receives half credit. Verify the actual grid
independently with the existing display functions.

For each sample and method report the fraction of a shared step
satisfying all E460 directional requirements simultaneously. Require
strict improvement at 800–999, nonnegative agreement below 800,
on incomplete 800–999 and on all, incomplete and exceptional pairs
in both intermediate bands. For the two general samples together
require both at once with the same phase. No pooling with extras.
Call rounding a sufficient explanation to investigate alone only if
the unrounded **and** phase-averaged directions pass every requirement
in both samples, plus simultaneous passing at a minimum of half the
shared phase width. This is diagnostic only. An offset does not
test calibration, independent transfer, effect size or uncertainty.
No bootstrap or phase optimization. No selection to move to July.

## Verification

Run `./research/experiments/E463-grid-sensitivity/replay.ps1 -Revision <full freeze hash>`
from the root with E281_SOURCE and ignored E453 run
`b1f95b5282274b1f90f5eb205f6b0f7c`. Two independent clean exports,
one logical processor, 6 GiB heap, inherited pilot under 180 seconds,
1800 seconds per pass. Estimate 1–3 minutes each and under 4 MiB per
tracked file. Restart interrupted runs from scratch. Require matching
normalized records, receipts, scores and targeted checks. Reuse
all observations. No additional engine time or runtime edits.
