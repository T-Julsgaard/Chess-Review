# E454 · Can game pairs teach a better move-loss curve?

2027-01-02 · D025 June development · [E453](../E453-early-influence/RESULT.md)

## Hypothesis

Most E452 Peers regressions occurred outside E453 early selections.
Train one increasing curve across all decisions on within-player
tactical comparisons. This differs from E353's account target and
E330's hand-weighted extremes. Use the same move evidence for two
distinct interpretations. Compare softened Peers against RMS and
an account-free performance percentile against the RMS percentile.
A percentile is an experimental ordering aid for Moves only, never
a replacement for an Elo estimate. Retain the current Moves only
and E315 Direct scores as benchmarks. No extension changes.

## Source and fitting

Pin E453's two compressed caches, E452 aggregate comparison and
E330 general reference. Validate both earlier aggregate hashes,
all original RMS inputs and reference folds and pair identities.
Use one E324 tactical contrast per June general fit player starting
below 1800 when available, without targeted extras or sample weights.
When evaluating general fit, exclude the entire E443 player fold
from both the training pairs and the reference. When evaluating
June calibration and extra beginners use all general fit pairs and
the full reference. Keep all general reference games including high
ratings to match RMS. No other months or fresh engines. Reused June
data cannot provide independent confirmation.

Keep E313 smooth opportunity weights and the same public move quality.
For squared fractional deficit u = ((100 − quality)/100)², split the
interval [0,1] at .01, .04, .16, .36 and .64. Input x is the weighted
mean fraction filled in each segment, with lower segments filling
first. The original RMS has coefficients proportional to the segment
widths. Let b0 be eight times those widths. Fit b by minimizing the sum
of log(1 + exp(−(x_worse − x_clean)·b)) plus .02 times squared distance
to b0. Enforce b ≥ .05 b0 coordinatewise. Use accelerated projected
gradient with a trace bound on smoothness, projected gradient residual
<1e−7 checked every ten steps, at most 5,000 steps. No hyperparameter
search. Use quality 100 × (1 − sqrt((x·b)/sum(b))) throughout.
This keeps a strictly positive slope in each segment of the penalty
and preserves the quality of identical repeated decisions.

## Tests

Compute softened 50-point Peers displays with the existing E452
implementation, replacing the query and all reference qualities.
For Moves only use the unconditional percentage of general reference
qualities below the game plus half of exact ties, rounded to the
nearest whole point. No player or opponent rating enters that lookup.
Also compare unrounded ordering. Check that upgrading the largest
positive-weight move deficit to perfect with fixed board evidence
never lowers continuous quality, Peers or percentile. Report both
visible responses and unchanged three-game displays.

Use the E452 same-player pairs under 800, 800–999, 1000–1399 and
1400–1799. Separate calibration, general fit and extra beginners.
Show all, incomplete (one or both E377 abstentions), E314 exceptional,
E453 cleaner-only and worse-only selections. Include a separate
chronological E315 mate comparison using the first clean mate game
against the first game with a missed or offered mate. Mate labels
are excluded from training but can overlap with adverse decisions.
No tuning on these subgroups.

Rank the tactically cleaner game first with half credit for a tie.
Keep repairs and losses of strict wins. Use E452 paired 5,000 player
draws with seeds starting at 454 in table order, withholding intervals
for fewer than 40 players or degenerate limits. Assess each candidate
against its corresponding RMS baseline. For follow-up require in
both general samples positive lower limits at 800–999 on all pairs
and nonnegative observed changes on incomplete pairs there, all
below 800, and all, incomplete and exceptional pairs in each
intermediate band. Require complete support, successful monotonicity
checks and no supplement rescue. This screen only advances to another
test. Training optimizes a proxy and does not establish chess quality,
player strength or individual protection.

## Verification and restart

Run `./research/experiments/E454-paired-loss/replay.ps1 -Revision <full freeze hash>`
from the root with E281_SOURCE and E453 run
`b1f95b5282274b1f90f5eb205f6b0f7c` present. Restart from the
beginning if interrupted. Two sequential clean exports, one logical
processor, 6 GiB heap, no searches or downloads. Expect under five
minutes each. Stop if first fold exceeds 180 seconds or a pass exceeds
1,800 seconds. Require synthetic checks, matching normalized records,
receipts and results, each file under 4 MiB apart from inherited local
copies. Store the six fitted curves in aggregate results for replay.
