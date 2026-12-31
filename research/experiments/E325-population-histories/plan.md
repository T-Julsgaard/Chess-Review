# E325 · A fresh population test below 2000

2026-12-31 · Research only · [Source and permission](terms.md)

[E322](../E322-weighted-histories/RESULT.md) found that removing
the D022 supplements alone did not prevent harm to intermediates.
D017 required six games and already enriched some rating bands.
Change the training population to a larger, initially unstratified
three-game sample. Recheck the frozen E321 and E322 research scores in
fresh data. Test three-game direct and residual training as well as a
single-game fit used on the first game and averaged over three games.
Declare the detailed candidate menu in rules.md before training.
Keep D025 August sealed for evaluation until the fits and decision
rules are frozen. No production, engine settings, Peers or accuracy
changes. A score of playing strength cannot validate brilliance.

## Enrollment

Require D001 D002 admission, frozen range inventories and the D024
exclusion roster, including previously unscored people and all older
sources. Select the June window first, then August, excluding every
previously chosen participant in either role. Require three eligible
standard rated Lichess blitz games, normal ending, same initial clock
and increment, each player below 2500, ratings within 200 in every
game, no bot titles, 20–400 plies, at least ten choices each and
three distinct opponents. Sort candidate account, clock and source
month groups by the E325 hash and games by UTC start time and ID.
Use increasing timestamps and no shared account, opponent or game.
This need not include every consecutive game. Fit to the first
pregame rating for histories and the game's own pregame rating for
single-game development. Do not feed ratings, identity, game result,
selection strata or weight to the predictors.

* June target 18,000 general histories. Assign first five out of each
  nine to fit and the rest to calibration. Score every fit history.
  Then select up to 180 additional histories below 800 and 400
  at 800–999 for separate training sensitivity experiments only.
* August target 16,000 general histories. Then up to 180 below 800
  for expanded subgroup evaluation. No test accounts enter any fit.
* If the general target cannot be reached use the available histories
  when at least 9,000 in June and 8,000 in August, otherwise stop.
  Accept supplement shortfalls without seeking replacements. Reserve
  every chosen account including the unscored ones for later exclusion.
* For general calibration and test, score all below 1000. Use a second
  hash to select up to 750 / 1,250 at 1000–1399, 750 / 1,250 at
  1400–1799 and 450 / 700 at 1800–2499 respectively. Restore each
  stratum by its inverse inclusion weight. The 1800–1999 and 2000–2499
  diagnostics share one sampling weight. General figures always exclude
  supplements. Below 800 report both natural and expanded results. The
  mix describes this specific eligible population of repeated blitz
  players and close matches. No claims about extension traffic.

## Search and reproducibility

Two independent selections from committed sources must agree on every
membership, count, input hash and file hash. Cache raw observations
separately. E321's sparse SF19 Lite protocol, 20,000 nodes, one thread
per worker, at most 12 workers, full move prefix and restricted search
only when necessary, focal nonforced decisions. Reuse matching prior
observations through D024 with exact history and restriction. Validate
per-game checkpoints before reuse. Budget 36 evenly spaced pilot games,
six projected hours of search and 512 MiB of checkpoints. The E321 rate
suggests about 3.5 hours of search for 50,000 games, additional time for
input reconstruction, cache validation and final verification, roughly
220 MiB of checkpoints and 40 MiB of compressed game and score archives.
Registration estimate 45 minutes per run with under 9 GiB resident per
process during each monthly scan. Use committed exports for repeat
selection, fitting and evaluation. Compare checksums before promotion
to each next research stage. No new candidate fit on August outcomes.

## Decision and interpretation

Primary comparisons against the frozen E315 first score for one game
or E315 three-game mean for histories. Both use identical observations.
Report the shipped SF19 Moves only scores as another baseline. Report
weighted mean absolute error below 2000, unweighted counts, signed bias,
display error on a 50-point grid, and harmful changes including further
cuts where already at or below target. Report the two beginner bands,
1000–1399, 1400–1799, 1800–1999, 2000–2499 and the weighted full mix.
Use 5,000 fixed-mix player bootstrap draws stratified by those six bands
and by supplemental status. The expanded below-800 group is primary
for the rare-band error check. Natural data alone determine prevalence.

Preselect using June only. Require positive MAE gains in both beginner
bands retaining at least half the positive E321 plain gains for three
games, no MAE regression in 1000–1399, 1400–1799, 1800–1999, overall
or below 2000, and no further raw or displayed cuts in general or
supplemental evaluation. Require positive lower paired 95% limits for
improvement below 2000 and in both beginner groups and at least 100
observed evaluation players per protected band before advancing.
For one game require both beginner gains positive in place of the
history retention requirement. Additional calibration, ablation and
guard diagnostics cannot override a failed screen. Keep the prior
research reference if selection fails. Even passing evidence requires
review before any change in the extension.
