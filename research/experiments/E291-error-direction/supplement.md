# E291 · Exploratory follow-up, 2026-12-30

The [screen](results.json) frozen at 9d2c2658 found only 36 and 33
of 284 below-800 cases where the extra-data trees predicted a benefit
from lowering the plain estimate by 150. Group safety left <4 points
of beginner gain. Gap reweighting offered essentially no pooled gain.

Use only the identical guarded development checkpoint. No independent
confirmation or retrospective change to the original screen. Use
the same fold isolation for every D010 target. Keep the existing
MAE, bias, clock, subgroup, CRPS, coverage and fifth-frequency rules.
Save all alternatives and repeat in a clean export. No new searches.

1. Estimate smaller shifts directly by minimizing a smoothed absolute
   loss. Compare ordinary and group-balanced objectives, regularize
   to zero and include a penalty for worsening either intermediate
   group in training. Limit corrections to ±200, taper to zero for
   strong predictions and preserve the clock bound. Do not feed ratings
   or opponent covariates to inference. Evaluate both directions.
2. Instead of balancing opponents, compare games of similar length
   and legal move counts. Reweight only the existing expanded peer
   component. Avoid conditioning on the player's move losses or score.
   Retain the old distribution above 1000 and check effective sample
   size. Measure both tail frequencies separately in both groups.
   These context variables can themselves result from good or poor
   play. Even improved distribution accuracy cannot validate an
   exceptional-performance label.
3. Estimate games for a future 1% CRPS effect with game-clustered
   paired variance, 80% power, two-sided family-wise 5% for both
   builds. Projections are planning sensitivities, not a guarantee
   of satisfying subgroup or tail requirements. Do not treat any
   selected gains on development data as validated.
