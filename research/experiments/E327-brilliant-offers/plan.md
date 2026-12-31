# E327 · How often can a real offer reach the Brilliant board rule?

2026-12-31. Follow [E323](../E323-brilliant-evasions/RESULT.md)
and [E326](../E326-brilliant-verification/plan.md) using the existing
D024 test scores. Research only. The D024 games have been used for
other diagnostics. This is a new mechanics question in an exposed
sample. No new searches or model fitting in this stage. No extension changes.

## Fixed sample and primary question

Use D001 D002 test preflight and E321 admission and replay. Verify
the role, membership, code, score archives and every stored focal
SF19 20,000-node query. All 877 three-game test histories, all
nonforced choices by the designated player. Full legal board and
previous position, actual move, no imagined best-move substitution.
Count observed moves, games and people with qualifying offers.
Show the sampled general players below 2000, each starting band,
general and the separate below-800 supplements. Include inverse
sampling weights only for general per-decision rates. Neither the
sample nor the weights represent extension traffic.

Does disabling the unattacked-piece shortcut only in check remove
a qualifying material offer in any actual game? Check all check
evasions followed by a legal capture of a non-pawn piece, irrespective
of score, and report how many survive the paired quality tests. Run
E323's exact current and candidate board functions with budget
instrumentation. Reuse the identical rule outside check. Report
changed local decisions both before and after the score tests.
A single local difference calls for deeper investigation, subject
to the distinction between the rule and the final award.

## Broader screen

Use the paired best and actual mover-relative scores, SF19 annotation
curve, current Excellent cutoff, soundness floor and winning-mate
preservation. Check non-evasions whenever there is a possible legal
non-pawn acceptance and either the score gates pass or the move is
within a fixed broader window (loss below 5 expected percentage points
and played score at least −1.5 pawns or winning mate).
A legal non-pawn capture is necessary for the current board rule.
For eligible positions count mover exposure versus stationary piece,
accepted versus declined, budget exhaustion and decision changes.
Capture identity means the game reply actually captured the indicated
piece on the indicated square. No reply is unknown. A declined move
may still count.

Separate ordinary offers with root below +5 pawns and no winning mate
from decisive ones. For ordinary offers require the non-refund rule.
Keep only top moves with the applicable mate-in-two exception as
potential decisive checks. Record separately sound local offers that
missed the score gate within the broader window. Preserve a hashed,
compressed case list by D024 game and ply for later deeper evaluation.
The compact roots do not include verification lines. This measures
potential board and score eligibility before book and decisive
verification. It cannot establish how often Brilliant appears, how
many sacrifices are missed outside these rules, or what people find
brilliant. Deeper evaluation, adjudication and UI checks are separate.

## Checks

One CPU per clean export in sequence. Check a 12-game pilot including
a timing projection before proceeding. Allow up to an hour per export
for legal capture trees and under 256 MiB retained. Require pinned
admission, legal move alignment, the same search settings, exact raw
and instrumented board parity, matching results and case hashes in
two committed exports. No tuning on this diagnostic.
