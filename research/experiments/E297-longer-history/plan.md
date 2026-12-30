# E297 · Can more history distinguish beginners from stronger players?

2026-12-30. [F040](../../findings/F040-protected-history.md) found
the second model prevented every action. Only two calibration
starters were below 800. The test panel remains closed. New
development data only. No human work, no production changes and
no extrapolation to a single game against a bot. Local main at
`4b06dcc8` was the starting point. Prior isolated branch and
checkout absent.

## Data

[Bounded acquisition](terms.md). Retain the SHA-256 index of
prior account and game exclusions locally with a guarded rebuild
and frozen receipt. Include calibration players in exclusions.
An initial exclusion script failed before opening historical
panels due to a missing declaration. Fixed in `255071d3` before
registration. Reproduce in a separate clean export.

Use the first six qualifying games at distinct times with different
opponents, one focal player and time control. No repeated accounts
across groups. Hash-order candidates with E297 and apply the D016
blitz, normal finish, non-bot, rating, legal decision and clock
extraction rules. No result or stability filter. Select 1,500
unstratified players first, then up to 240 additional starters
below 800, 240 at 800–999, 240 at 1000–1399 and 180 at 1400–1799.
No replacement windows. Assign folds 0–4 by position modulo five
within each sample as selected. Estimate general errors on the
unstratified sample only, each player weight one. Supplemental
players receive zero weight there. Report each band separately,
including eligible general players. These active Lichess players
do not represent extension traffic.

Pilot first frame then process sequentially. Budget about 10–25
minutes for selection, 5–15 minutes for rebuilding board features,
and under 5 minutes for fits, plus clean replay. Allow up to 12
workers, favor a single process when possible. Keep raw frames,
selected games and per-batch feature checkpoints separate from
scoring. Do not start new engine searches for this screen. Freeze
source hashes, cohort and scoring before inspecting estimates.

## Generalization and safeguards

Use E290's locked board model. Predict strength at the start of
game one, averaging its first 1, 3 or 6 predictions. Test with
available clocks and also with clocks hidden. Profile ratings,
identifiers, outcomes, calendar times and opponent ratings are
ineligible as features. Keep the With rating input separate.
No credit for predicting that input. This tests history for Moves
only and how to identify when a reduction is dangerous. It does
not measure E284 directly. No game ranking is validated by
recovering a player's strength.

The primary development comparison is the paired change in mean
absolute error (MAE) from three to six games per route. Require
at least 1,000 general players, at least 75 below 800, at least
10 points general MAE gain with a positive lower bound and no
band worse by over five points. Bootstrap by player 20,000 times,
seed 297, two-sided 97.5% interval per route. Show signed bias
and large errors, including the cost of more history. Compare
within-person changes only. Additional games may be unrepresentative.

Also screen a selective 75-point reduction to the three-game
estimate. Fit a new probability of overestimation by at least 100
points in four folds, predicting the remaining fold exactly once.
Use the same folds to compare first-three evidence against first
three plus three further games. Fixed depth 3, 160 rounds of the
repo's boosted model with a binary 0/200 training target divided
back by 200. Train on all sampled strata, without stratum as a
feature. Scores are not population probabilities. Compare retained
benefit and harm at fixed scores 0.80, 0.90 and 0.95 and an
always-cut reference. Never pick a cutoff from these results.
Report false action counts when already low or correct, crossings,
worsened errors, gain, helpful actions, total harm and largest harm.
Also show the proportion of correct pair orderings (AUC, ties
half) for recognizing a ≥100 overestimate versus already-low
estimates. Exclude ambiguous small positive gaps from AUC only.
Require zero harmful actions, ≥30 actions, positive general gain,
≥20 gain below 800 and at most five points harm in each 800–1799
band to justify spending on confirmation of any reduction.
Any hits would still need replication and a frozen independent test.

A descriptive comparison will fit a direct six-game strength
regressor on the general training folds only with the same tree
settings, paired against the frozen six-game mean. Use means of
game features, frozen predictions and their dispersion. Record
performance of the three-game counterpart. All fits are
cross-fitted, so they cannot constitute external validation.
Keep all failures and both clock routes. No deployment decision.
