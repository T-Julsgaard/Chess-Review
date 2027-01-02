# E455 · Single-move influence and display changes

2027-01-02 · D025 June development · [E454](../E454-paired-loss/RESULT.md)

## Question

Does the fitted move-loss curve put more of the actual weighted game
penalty on a single decision? Does that explain why the Peers display
slips below 800 while the account-free percentile holds or improves?
Reproduce E452, E453 and E454 including all six fitted curves and fold
exclusions. No new searches, fitted choices, later months or runtime
edits. This study diagnoses the two performance displays only.

## Design

For each of 29,385 games starting in a history below 1800, retain the
original quality, E313 weights, reference and fold. Compute the share of
the weighted pre-root penalty carried by the largest term under each
curve. Separately select the E454 largest quality deficit with positive
weight, first on ties, identically for both formulas. Count majority
(>50%) shares, disagreement with the largest term and shares arising
above the final knot (squared deficit over .64, only the part above
that knot). Verify reconstructed totals. Replace only the selected
quality with perfect in both formulas, preserving every weight and
the denominator. Require both score paths to be nondecreasing. Count
display increases of at least 300 Peers points or 25 percentile points.
This fixed-trace calculation is a sensitivity test. It cannot infer
what a different continuation would have looked like.

For each E324 pair compare RMS to the learned score using raw quality,
the unconditional percentile display, shared first-game anchor peer
percentile and raw rating, shared rounded display, actual peer
percentile, actual continuous rating and actual rounded display.
Track where a strict win becomes a tie or reversal and vice versa.
Decompose the difference between the curve gains on the two displays
along the path from unconditional display to raw quality, fixed raw
Peers, actual raw Peers and actual displayed Peers. This path is
descriptive and depends on that ordering. Also count lost or gained
strict wins that disappear when correcting both games' selected moves.

Keep calibration, general fit and extra beginner samples and four
starting bands as in E454. Separate all, incomplete, exceptional,
early loss only in the cleaner or worse game, and neither. Report
half-tie changes for both displays before and after the edit, plus
changes in raw quality order. Use E452 paired 5,000 player draws for
these changes with seeds starting at 455 in table order, withholding
degenerate limits and those below 40 contributors. Within each set,
evaluate one pair per player. Retain all support. Pooled counts are
descriptive and include extra beginners.

Only pursue a restriction on influence for below-800 Peers losses if
both general samples have worse raw order, increased majority shares
and improvement in the learned-minus-RMS raw ordering difference
after correction. Otherwise prioritize the stage accounting for
the observed difference. Report 800–999 and intermediate results
regardless of outcome. This cannot promote either method.

## Reproduction

Run `./research/experiments/E455-move-leverage/replay.ps1 -Revision <full freeze hash>`
with E281_SOURCE and E453 run `b1f95b5282274b1f90f5eb205f6b0f7c`
from the root. Restart from the beginning if interrupted. One logical
processor, 6 GiB heap, two independent clean exports. Expect two to
four minutes per pass with E454's 180-second first-fold guard and a
1,800-second total per pass. Require passing tests and matching
receipts, normalized records and results. Limit retained aggregate
files to 4 MiB each, excluding inherited local copies.
