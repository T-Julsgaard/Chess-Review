# E282 · Rating models, both modes

2026-12-29. User-authorized research only. **No production changes or automatic
promotion.** Baseline bc24c4b3 includes P012. The historical research checkout
and branch are absent. As in E281, keep path-scoped commits on the current
branch, with admission in the existing isolated 8be6edde snapshot. No scheduler.

## Decisions fixed before collecting

1. Can richer information predict a new player's recorded Lichess blitz
   rating from a single game more accurately? No account, rating, result,
   opponent rating, selection band or identity input. Compare against the
   shipped nine-feature model, that recipe refitted on identical training
   games and a training median. E002 nonlinear transformations alone failed.
   Use actual clock use and decision-level evidence rather than a larger
   parameter grid on the same nine features.
2. Can we predict the distribution of quality for a player with a known
   rating better than the existing peer model? Can any derived adjustment
   improve prediction of a separate later result over just keeping the
   recorded rating? Separate these two tests. Do not recover the input
   rating as a target. A later result is noisy evidence about persistence,
   not ground truth for one game's performance.
3. Check discontinuities, short samples, perfect top lines, tied choices
   and out-of-domain ratings separately from predictive performance.
   Never assume synthetic engine play has a known human rating.

## Players, selection and exposure

Guarded reconstruction through E281 panel and D001+D002 preflight using the
pinned parser, registry and dependency checks. No new downloads. Reuse 1,350
train / 450 development index games from D002 and D003 (exposed evidence).
Exclude their reserved games and exclude **all** D001–D003 games and players
from fresh selection. Use the same three registered CC0 standard Lichess
June–August 2026 prefix frames. Prior structural scans and a metadata-only
capacity check included player repetition and clock tag availability.
No new manual ratings, examples, outcome or move quality summaries.
Unknown provisional status, observed blitz-only convenience sample and
exclusion of active repeat players from singles limit transfer.

D004 per month, deterministic hash order (E282 salts in selection source),
no score, outcome or rating-based choices. Prefer 300 disjoint triplets
(one focal player appearing in two chronologically ordered games against
different opponents), then 800 disjoint singles. No username or game
crosses groups or roles. Within each group, hash split independently
100/50/150 pairs and 400/100/300 singles train/development/test.
Require strict legal standard-start index games, 20–400 plies and at least
10 nonforced decisions per side. The later game provides only the result,
color and pregame opponent rating. Never use the focal player's later rating.
Use a later observed game, without claiming it was the very next game.
If capacity falls short, stop and document before changing the design.
Bind raw frame, offsets, byte hashes, normalized games, clocks and roles in
a committed reconstruction manifest before engine collection.

5,100 full index games (2,850/900/1,350) plus 900 later games. Both colors
for the first two tasks, one focal outcome per pair for the third. The
450 future test pairs are a screen for substantial effects only. With paired
game SD 200 points, SE of MAE gain is about 5.4. At SD .15 nats the later
result SE is .0071. Unresolved intervals do not establish equivalence.

## Search and cost

12 single-thread workers total. Cold full initial history, Hash32, maximum
skill, MultiPV 1, WDL, 20,000 nodes, both bundled engines. Same-root
restricted played search unless already best. Use exact recovery, bind
network, engine and budget hashes. SF18 context needs depth 16 Hash16.
Run that separately on all 900 paired index games plus every fourth single
(including old development games, independently within each role, sorted
by E282:depth hash). Use identical comparison games within each protocol.
Do not treat fixed-node estimates as SF18 production context. Reuse
exact matched complete raw queries including E281. No all-legal search
sweep. E274 projected 32 h on a smaller sample, with no established benefit.

Pilot 12 training games per protocol. Freeze raw scores separately from
fits. Project post-start throughput over all requested games and pause
for review above 36 hours combined, 4 GiB projected compressed observations
or below 8 GiB free. E281 suggests ~2–4 h fixed-node plus ~4–9 h depth,
roughly 1.4M queries, 200–600 MiB compressed. Log measured costs. Validate
per-game checkpoint identity, counts and bytes, resume incomplete work and
reject incompatible inputs. Checkpointing may repeat in-flight games only.
Any evidence failure stops the run. No faster substitutions.

## Models and gates

Fixed candidate families, with implementation and parameter grids frozen
in Git before evaluation. Compare robust linear models using phase coverage,
CP and WDL loss distributions, near-best play, position and opportunity
features with and without elapsed/remaining clock features. Compare a
regularized nonlinear tree ensemble with the same feature sets. Use clock
presence checks and retain a no-clock model. Choose by development MAE only.
Report learning curves at 25%, 50%, 100% of training data. Diagnose missing
phase indicators and sensitivity to length, saturation and plausible choices.
No clock silently imputed as an instantaneous move.

For context compare shipped peer distributions and training-only marginal
quality with conditional distributions using rating, length, time control
and position difficulty features known before each decision. Never include
the quality target, top-match rate or played loss in these predictors.
Choose by development CRPS. Treat position mix in an observed game as
descriptive conditioning. Compare published adjustment against a smooth
regularized score based on peer rank with partial pooling by evidence,
including an unchanged-rating control. Fit any magnitude using only training
pairs with out-of-fold peer ranks. Freeze the adjustment before test.
Use the same logistic expected score mapping (400 points per factor of ten)
on both ratings vs the later opponent, fractional draws. No result-based
feature selection on validation or test. No silently switching scales.

One held-out evaluation after code, model choice and evidence freeze.
For each engine separately require:
- Moves-only MAE reduction >= max(25 points, 5%) over both shipped and
  refitted baselines, beat median, no coverage loss. Report RMSE, signed
  bias, within-200 fraction, 90th absolute error and eligible counts.
- Context CRPS reduction >=5% over shipped peer distribution, beat marginal.
- Later-game fractional log loss gain >=.01 nats over both recorded and
  shipped adjustment (including P012 fallback), no Brier deterioration.
  A CRPS gain alone is not validation of displayed rating units.
- Positive development gains and positive lower paired percentile bounds,
  10,000 resamples of games or disjoint triplets, seed 282, 99.5% two-sided
  intervals (ten primary comparisons). Aggregate both sides within games.
  Guard against deterioration >25 MAE, 5% CRPS or .02 nats for groups of
  >=50 independent games: rating <1000/1000–1399/1400–1799/1800–2199/
  2200–2499/2500+, decisions 10–14/15–29/30+, color, month and increment.
  Smaller groups unresolved. No inference to unobserved 3200 strength.
  Never exclude failures to inflate metrics. Report speed, memory and
  search cost apart from predictive metrics. Fresh disjoint data and
  independent clean replay required before confirmation.

Stop after the fixed comparison. No further searches on the basis of test
results. A new cohort or model requires separate registration. Preserve
failures. Review with the user before any production decision.

## 2026-12-29 · Candidate specification before any real fit

The pilot checked throughput and integrity only. Freeze the following grid
and tie order in moves.mjs and peers.mjs. Fit independently per engine.

- Use the original nine-feature Huber settings from E002 for each refit.
  Rich Huber uses penalties 10/100 and transitions 100/250. Histogram
  boosting uses 80/160 rounds of depth 2/3 with rate .05, clipped gradients
  at 250, 32 quantile bins, minimum leaf 40 and leaf penalty 10. Run all
  eight options without and then with clock annotations. Time control
  remains available to both. Impute missing timing summaries from training
  means only and retain coverage. Report separate winners so missing clocks
  need no assumption about transfer. The single minimum development MAE
  determines the primary comparison. A clock-dependent result applies only
  where such information can be obtained. Do not select on the test set.
- The rich model pools phase summaries toward each player's game mean
  with weight five. Include explicit phase support. Saturate mate and
  extreme CP at signed 1,500 for CP features only. Preserve WDL handling
  and raw search evidence. No top-line score floor or strength label.
- Conditional empirical peers use Gaussian rating widths 200/400,
  position mix weights 0/.25/1 on standardized squared differences
  capped at nine per feature. Quality units are points on 0–100. Include
  the shipped kernel mathematically even where effective support falls
  below 20 for paired CRPS and report its unsupported subset separately.
  Use the actual P012 fallback when comparing the visible adjustments.
- For the winning peer specification, order training games by E282:fold
  hash and assign cyclically to five folds. Exclude both sides of a
  held-out game. Shrink the tie-aware, smoothed centered rank by
  n/(n+20) and effective peer count/(count+20). Fit a nonnegative scale
  of 0–400 points with a 100-point Gaussian penalty using training-only
  out-of-fold shifts. The zero endpoint allows no detectable persistence.
  Pair order is chronological within each triplet. All roles come from
  the same months, so this is not a forecast into a new calendar period.
- For learning curves use nested prefixes by E282:curve game hash. Keep
  settings fixed at the full-training development choice. Report the
  smaller cases descriptively on development. The confirmation sample
  stays locked through the development and model freeze.
