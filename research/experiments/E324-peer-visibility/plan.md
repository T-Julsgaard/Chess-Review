# E324 · Can peer percentiles make different performances visible?

2026-12-31 · Frozen diagnostic protocol before scoring · Research only

## Question

When two games by the same player receive the same displayed Peers
estimate, does a whole-number peer percentile more often favor the
tactically cleaner game or the game with more errors? Measure what a
player could see. [E314](../E314-fresh-800/RESULT.md) ranked unrounded
percentiles for players at 800–999. Here we test **visible tie resolution**
with rounded percentiles, a repeated-player panel spanning ratings below
2000, a control for changes to account rating and the actual sampling
weights. No score, threshold, model or UI will be fitted or changed.

Use only the previously examined D024 test partition from
[E321](../E321-sf19-histories/plan.md). This is an exposed diagnostic.
It cannot validate playing strength, human assessments, actual user
understanding, performance against a bot, cheating or another platform.

## Fixed sample and scoring

* Reuse the guarded E321 test loader, locked selection and replay,
  matching E321 test run and membership, training-only E313 peer model,
  public calibration and frozen D024 SF19 Lite test observations.
  Check permissions, receipts, hashes, game order, source reconstruction,
  engine protocols, focal legal choices and sparse positions. No searches,
  extra samples or D024 training or calibration observations. The stored
  single-thread 20,000-node searches include complete move histories and
  actual-move restrictions when needed. Preserve mates and WDL via
  existing decoders and scoring. Reject any evidence mismatch.
* Each player supplies the same three consecutive eligible games from
  registration. The first pregame rating determines the reporting band.
  Include later games even if the player crosses a boundary. Primary
  group is the unstratified frame below 2000, using the D024 inverse
  inclusion weights for the original strata. Report the full frame,
  below 800, 800–999, 1000–1399, 1400–1799, 1800–1999 and 2000–2499.
  The last two share one sampling weight. Zero-weight below-800
  supplements enter only a unit-weight combined below-800 diagnostic.
  Also show the natural below-800 group separately.
* Apply the frozen E311 and E313 methods to the same focal decisions.
  Compare current SF19 Peers (WDL), hard ending cutoff, narrow .05,
  narrow .05 with smaller swings, its exact peer percentile, and its
  percentile rounded to the nearest integer on a 1–99 display scale.
  Keep a displayed WDL peer percentile and the account rating as
  controls. Use the existing 50-point display rule for rating values.
  The .05 percentile compares quality to a weighted reference of games
  near the supplied rating. It is neither a probability of winning nor
  an estimate of the player's global percentile.
* Run every comparison once with **actual** per-game pregame ratings
  and once with the first rating held **fixed** across the triple.
  Record availability and the minimum effective peer reference size.
  Use only pairs where all methods have support in both conditions.
  Require the existing contextual model's support of 20 effective
  reference sides. Do not silently substitute a fallback estimate.
  Report unsupported games and lost pairs.

## Independent agreement tests

Select pairs **before** consulting scores. Follow E293 and E314 with the
E294 legal audit of missed clean captures and avoidable material exposures,
independent of engine evaluations, current ratings, clocks and result.
Use the pair with the largest adverse-decision rate difference (first in
chronological pair order on a tie), requiring at least five percentage
points. One pair per player. Order it cleaner first. A tactical proxy
can misclassify sacrifices and overlook strategic errors. A reversal is
disagreement with that proxy.

Repeat descriptively on pairs with the same result and the E314
exceptional subset (gap at least ten percentage points, cleaner game
has zero adverse events and at least 20 choices, other game has at least
two events). Separately take the first E315 qualifying pair for each
of two checks, a mating finish without missed or offered mate versus a
missed or offered mate, and a zero-adverse game versus a realized material
drop at the same result. Never pool these overlapping checks.

For each method count cleaner higher, tied and reversed. Award 1, 0.5
and 0 agreement credit respectively. Include the share of cases where
each rating matches the rounded account, all three rating estimates tie,
and the rate of opposite tail flags (cleaner low or other high).
Tail flags mean ±300 displayed points from the corresponding rounded
account, or the top and bottom deciles on the corresponding percentile
scale. Tail frequency is descriptive. Separately report ties on the
current Peers and smaller-swing displays and how often the .05 displayed
percentile resolves each correctly or in reverse. Count paired transitions
between the smaller-swing display and displayed percentile, including
outright reversals and repairs. Show how often holding the rating fixed
changes the ordering.

## Decision and uncertainty

Primary comparison is the displayed .05 percentile on **actual smaller-
swing ties** among general players starting below 2000. For a supplemental
percentile to warrant an independent follow-up require all of the following.

1. At least 250 supported pairs, effective size at least 150, at least
   50 tied pairs with effective size at least 30, and support for at
   least 95% of eligible pairs by weight. Insufficient counts or missing
   bounds leave the screen unresolved.
2. On these ties the lower descriptive 95% limit for the weighted
   difference between correct and reversed resolutions exceeds zero.
   On the same actual ties, using the first rating throughout must
   also give a positive net resolution rate.
3. Across all eligible supported pairs, the lower descriptive 95% limit
   for the difference in agreement credit between rounded percentile
   and smaller-swing display exceeds −0.02.

Report sample count, sum of design weights and Kish effective size.
Use 5,000 deterministic paired bootstrap draws, seed 324. Resample whole
players with replacement within observed reporting strata at fixed size
and mass, including census groups for descriptive variability. For a
tie-specific interval condition on the observed tied players and retain
their stratum counts. Suppress interval bounds for any contributing
singleton stratum. These summaries condition on the observed rating mix.
They do not measure finite-frame uncertainty. The intersection above is
an exploratory screen only. All other views are diagnostic. Do not tune
cutoffs or claim independent confirmation from this panel.

## Reproduction and scope

Commit the plan and code before scoring. Run D001/D002 test preflight
against the verified E281 snapshot before each pass. Use one worker and
two fresh exports of the same committed revision. Require byte-identical
aggregate results and retain receipts and provenance in ignored
research/runs/E324. Retain one aggregate, compact run manifests and the
report here. Allow roughly 10 minutes per pass with archive verification,
one CPU and no engine searches. Target under 1 MiB committed evidence.
Preserve all negative findings and stop on integrity failure. No runtime
or production changes.
