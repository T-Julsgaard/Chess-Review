# E288 · Supplemental depth check

2026-12-29, during blind D008 collection. The [primary plan](plan.md)
cannot compare shipped SF18 context at fixed nodes. Use already exposed
D004 validation and test games with their original depth-16 SF18 and
paired fixed-node observations to check how that path behaves. No new
searches. This diagnostic cannot rescue a failed D008 comparison or
confirm a candidate. Do not select or alter candidates from it.

Include decisive index games with two players below 2500 and ratings
within 200 points. Keep both sides and use only games with both shipped
peer comparisons supported and ≥30 effective candidate sides on each
build. Compare the winner and loser *within the same game*. This is a
different question from D008. Give each game one vote. Report eligibility,
win-above-loss frequency, separation by ≥20 percentile points, top-fifth
wins and bottom-fifth losses, opposite flags and their joint counts.
Check agreement on extreme flags between the two reviewing engines.
Report exact denominators. Include the same fixed-node Moves only
baselines and performance candidates. Use the same frozen D004
training reference. Outcomes play no role in the score and can disagree
with quality. No threshold optimization, no human inference.

The diagnostic reuses the E282 SF18 context procedure. The depth
search supplies public game accuracy to the shipped model. The proposed
context score deliberately uses the same fixed-node inputs as the new
Moves only view. Differences reflect the whole pipeline including
budget. Rebuild from registered observations in a clean replay.
Expect under 10 minutes per run and <1 MiB per aggregate report.
