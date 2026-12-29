# E285 · Recognizing strong play in one game

2026-12-29, starting at f5dc725c. Research only. The existing
isolated research checkout and branch are absent. Stay on local main
with path-scoped commits, preserving unrelated work.

## Why this test

E284 estimates a human's recorded blitz rating. A player deliberately
following engine recommendations tests something else. E282 used
synthetic scores. None of E284's human samples had 90% first or tied
choices. Run new legal lines with actual scores. Test how often a
second build disagrees and whether we can describe the decisions
fairly without guessing a rating. Neither engine establishes a human
performance Elo, a bot rating or what happened in a particular review.

## Design fixed before collection

For each of SF19 and SF18 generate 24 synthetic lines from startpos.
One side plays that engine's top choice on every turn. The other
makes one prescribed first move and then uses the same policy.
For Black as the measured side prescribe White's first move as one
of e2e4 d2d4 c2c4 g1f3 b1c3 g2g3 b2b3 f2f4 e2e3 d2d3 a2a3 h2h3.
For White prescribe Black's first reply from e7e5 c7c5 e7e6 c7c6
d7d5 g8f6 d7d6 g7g6 b8c6 b7b6 a7a6 h7h6. Stop at terminal or 60 plies.
Keep duplicates, shortfalls and all failures. Use no clock annotations
and 180+0 as a fixed scenario for the research predictor. No bot PGN,
account or real-game rating is attributed to these synthetic fixtures.

Score the same legal mainline with each bundled engine using its
E282 20,000-node protocol, full history, cold reset, exact restricted
move score when needed. Guard and reuse matching observations by
protocol, ordered history and restriction. Use D006's verified compact
pairs and older registered caches where available. Hash-bind the
synthetic evidence separately. Maximum 12 workers, pilot first two
lines per pool before scaling. Stop if projected collection exceeds
45 minutes or 256 MiB or available storage below 4 GiB. Checkpoint
each line. No new external sources.

## Fixed comparisons

On each measured side, compare counted exact first choices and exact
score ties (E283) to a conservative near-best count. Include a decision
if it matches first, ties exactly, or loses at most .02 expected points
on BOTH engine WDL and the published CP outcome curve. Do not equate
different forced mate distances with an exact match. Exclude forced
decisions. Use the same rule for all players. Retain the largest loss,
including mate changes, separately. A high-agreement description needs
at least ten decisions, five contested (best WDL strictly between .05
and .95), at least 90% qualifying choices and no loss above .10.
Compare with the same gates using first/tied choices. Report exact
first choice counts separately, including when support is thin.
Never infer a player used assistance. No account rating as an input
and no numerical Elo on the proposed game evidence card.

Primary engineering target per cross-build direction is at least 18/24
high-agreement descriptions, at least six more than first/ties, zero
missed first choices under same-engine review and no assertion of an
exact match when a move differs. Require high-agreement frequency
at most 5% on D006 ordinary human sides, separately for both builds.
Human rates measure selectivity, not false positives. Do not call human
moves weak or assign them ground truth. Report every numerator, coverage,
rating-band sensitivity and direction failures. The 24 scenarios are
a fixed, dependent challenge set, not a population sample. A change of
six represents a quarter of that suite. No IID significance claims.
Use game-cluster bootstrap intervals (10,000 resamples, seed 285, 95%)
for ordinary human rates. D006's 560 scored games are development only.

Report shipped and frozen E284 plain estimates on the synthetic lines,
and shipped contextual routing at assumed headers of 1500, 2200, 2500
and 3200. Use only SF19 WDL for actual contextual adjustments. SF18
depth-16 context is out of scope, report peer support and known fallback
only. Apply display rounding to 50. Also measure the fraction of D006
ratings unchanged at display precision and how often replacing one
material mistake with the engine choice changes the display. For this
isolated sensitivity test hold every other root fixed and choose the
largest loss of at least .10 by the maximum of the two curves, earliest
on ties. It is a list of positions, not a playable alternate continuation.
Report separately where losses are saturated or rounded away.

No threshold tuning from outputs. Check raw legal evidence, preserve
all failures and reproduce from a clean export. No changes to the
extension or published coefficients. A passing result would justify
further user testing only.
