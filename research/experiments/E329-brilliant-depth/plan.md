# E329 · Stability of apparent sacrifices at ten times the nodes

2026-12-31. [E327](../E327-brilliant-offers/plan.md) established
a pre-book exercise on D024's exposed test set. Reuse its exact
score pairs, membership and case list. [E328](../E328-real-brilliant-labels/plan.md)
checks the final award path for the changed decisions separately.
No production changes. This test does not require the extension
to run more searches and does not change move classification.

## Question and cases

How many offers that pass the ordinary material and quality screen
with SF19 Lite at 20,000 nodes still pass at 200,000? Are potentially
important moves immediately outside the normal thresholds similarly
unstable? Count the following groups in order of game and ply with
no substitutions.

* All 95 ordinary candidates from E327, including supplements.
* All 40 possible decisive verification requests. This is eligibility
  for verification, without testing alternative winning lines.
* All 130 near misses in the wider E327 window, including any
  that might also fail another condition. Keep all existing offer
  and refund information. Do not select by a deeper result.

Expose the complete transition table for the unchanged board rule
at both budgets. The combined screen is ordinary or decisive.
Primary endpoint is loss of that combined screen among the 95
ordinary offers. Break down by general and supplemental, by starting
rating below 2000, by acceptance, by the piece being moved and by
matching the first engine choice. Report the count retaining the
ordinary status as well. Split loss reasons into failing to retain
mate, below soundness floor, expected-point loss ≥2, a winning
alternative implied by a non-top move in a decided position, or
refund. Report all score gate failures independently as overlapping
diagnostics and count serious reversals (winning to losing mate
or a move previously sound scoring at most −150 cp or losing mate).
Potential gain among near misses is secondary.

## Deeper search protocol

Guarded D001 D002 test preflight and E321 replay with D024. Verify
E327 matching runs, exact hashes, membership, scores, case classes
and with E327's own functions the unmodified analysis thresholds.
Reuse each D024 search. The 200,000-node query is new for these
inputs. Use exactly the same hash-checked SF19 Lite build, one
thread and line, 32 MiB hash, cleared for each search, full history
from standard start, with only the node budget increased. Use the
maintained search harness and exact-score recovery. When a different
best move is found, make the paired restricted search. Deduplicate
identical prefix and restriction within a run. Recheck legal roots,
played moves and compact score encoding. Store deterministic ordered
pairs and node counts and bind to exact input digests.

Two independent sequential committed exports. One engine at a time
when other measurements permit. Pilot the first 12 decisions, stop
if the extrapolated study exceeds 45 minutes per run or compressed
proof exceeds 16 MiB. Expect 265–530 root searches per run plus
rare exact-score recovery. Keep time and peak resident memory in
run metadata. Require exact replay of aggregate and case proofs.
Log failed attempts. No reclassification of the rest of the sample.

## Interpretation

Any serious reversal or at least five ordinary candidates leaving
the combined screen warrants a follow-up on targeted verification
cost and consistency before advocating a change. Even a single
result merits case-level accounting. A deeper search is an
imperfect reference using the same evaluator. It does not provide
independent human validation, forced proof, or a full measure
of missed Brilliant moves. These are selected and potentially
dependent offers, not a population survey. No release decision.
