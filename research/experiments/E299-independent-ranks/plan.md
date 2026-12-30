# E299 · Independent ranking and stability test

2026-12-30. Research-only continuation at local main `cb95960e`.
The original isolated branch and checkout remain absent.
[E298](../E298-performance-loss/RESULT.md) improved separation but
cost cross-engine stability and failed a beginner peer safeguard.
Do those findings replicate? Can a weaker change retain useful
ordering gains without those costs? No new fitting on this panel.

## Locked sample

Use [the new July window](terms.md). Same selection and D017
eligibility rules (standard rated Lichess blitz, normal finish,
non-BOT, ten or more nonforced decisions per side, both players
below 2500 and within 200), now taking the first three eligible
games at distinct times under one clock with different opponents.
Exclude all games and accounts through D017. No overlapping
accounts between groups or filter on results. E299 hash order.
Take 1,200 general players first, then up to 140 additional starters
below 800, 150 at 800–999, 130 at 1000–1399 and 100 at 1400–1799.
No replacement windows. Count general players in starting bands.
Do not pool this confirmation with previous development scores.

Guarded full-history cold single-thread Stockfish 19 and 18,
20,000 nodes, exact played restrictions as E298. Reuse hash-matched
observations through D017 including the E298 subset. 12 workers,
per-game verified checkpoints, pilot 12 games per build. Budget
up to 5,160 games per engine, about 80–115 minutes search plus
admission and final verification, under 150 MiB checkpoints.
Stop if projection exceeds three hours or 256 MiB or free space
below 4 GiB. Never overwrite completed evidence. Freeze scoring,
membership and paired observations before opening results. Rebuild
selection and scores in independent clean exports.

## Two predeclared candidates

Use the frozen E298 reference and loss exactly. Score the same
6,300 training sides per build. Baseline E288 equal weighting.
Moves only uses the global training distribution below 2500.
With rating uses the frozen E292 local reference. No outcome,
audit label or opponent rating enters the new scores.

1. **Full** is E298's bounded centipawn candidate unchanged.
2. **Blend** uses 60% of the control percentile and 40% of
   the full percentile. Blend ranks after their separate reference
   lookups. A convex combination keeps both endpoints and limits
   a single candidate's influence. The combined score is an index,
   not necessarily a calibrated percentile. Neither changes a
   player's recorded strength.

## What counts as improvement?

Retain E298's paired contrast. For each player select the pair
with the largest legal-move tactical issue rate gap ≥5 percentage
points, ties chronological. Clear lead or reversal requires ≥20
percentile points. Net separation is the fraction of leads minus
the fraction of reversals. Reference controls and both proposed
variants use the same pairs. Require ≥75 pairs and ≥30 in each
starting band below 1800. Require ≥3 percentage points more net
than control with strictly positive lower confidence bound, ≤2
points more reversals, ≤3 points more cleaner games in the bottom
fifth or other games in the top fifth overall, in the general
group and in each band with ≥30 pairs. No human preference claim.

Additional cross-engine gate, fixed before observation. For the
same method and variant across both engines, compare all games
and separately the general sample. No more than 1 percentage
point increase in games ranked at least 20 points apart, no
more than 0.5 points increase in mean absolute rank discrepancy
and no more than 1 point decline in agreement on bottom fifth,
middle or top fifth. An additional large disagreement in more
than one of 100 games or small systematic divergence is a
material reliability cost for this screen. These are engineering
limits, not proven thresholds of player preference. Apply to
both engines together. Require both builds to pass performance
and stability for each method and variant. Report band-specific
stability descriptively.

Eight paired comparisons (two candidates, two methods, two
builds). Same player-level bootstrap with 20,000 draws, seed 299,
two-sided Bonferroni 5% family. Show all results, including
unsuccessful checks. No post-test tuning. Separately report
same-result and E294 event contrasts, changes in extreme rates,
and SF19 shipped display matches. Include three-game E284 and
shipped Moves only strengths versus the recorded pre-first rating
by band as descriptive diagnostics. No deductions, no scoring
a supplied rating against itself. Do not infer the original
bot behavior, human accuracy or actual chess strength from these
rank tests.
