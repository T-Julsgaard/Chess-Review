# E325 · Candidate and safety rules

2026-12-31. Freeze before fitting or calibration. The [plan](plan.md)
defines the frame, checks and evaluation criteria. June supplies fit
and calibration. August supplies one confirmation after coefficients,
thresholds and selection are frozen. Only the focal player's first
pregame rating is the evaluation target. All candidates use exactly
the same cached SF19 Lite searches. Keep Peers separate.

## Inputs and comparison

* Reconstruct all 118 E315 single-game fields on the designated side.
  Include the E321 17 tactical mistake rates, their three-game means,
  counts and peaks in separate tests. Use E321's 128-field plain
  history, its 179-field tactical history, and its 135-field single
  game with tactics. Preserve raw E311 decision measures for independent
  peer checks. No extra search to obtain any of them.
* One game uses only the first game, even to decide whether to defer.
  Three games summarize the same side's chronological qualifying games
  with different opponents. The control B is the frozen E315 direct score
  on game one or the arithmetic mean of those three scores. Report
  the shipped Moves only counterpart. For three games include frozen
  E321 plain, E322 direct and residual at 1/16 supplement mass. Restore
  natural sampling weights in every development and test comparison.
* Refit E322's fixed weighted booster (240 rounds, depth 4) at 0,
  1/4 and unit weight on targeted June supplements, with general
  June training cases at weight one. For each weight, predict the
  current pregame rating on each of the three single games and the
  first pregame rating on the plain history. Predict residuals
  separately on both scales using the E315 score as offset and feature.
  Include the E315 span on histories. The prior models have zero
  accounts in this sample, so all E315 features are out of sample.
  The three single-game observations from a player always stay in
  the same role. Average the new singles over all three for the
  matched history comparison. At zero supplement weight fit the
  additional direct tactical variants on each scale. Report these
  ablations against the respective plain versions.
* At each supplement weight, include the mean of the direct and
  residual single estimate for one game. For histories include a
  four-way mean of direct history, residual history, mean single
  and mean residual single. Averages are raw, with no clipping.
  Also assess June's weighted least-squares affine recalibration
  of each E315 control separately. No calibration on August.

## Agreement and further cuts

For a downward adjustment on a history let H and R be the two
new history levels, and let d be the positive part of the smallest
of B minus H, B minus R and the median of the three same-game gaps
(E315 minus new direct single). A lone outlier cannot authorize a cut.
For a single game use the smaller of the two E315 minus new single
gaps, truncated at zero. Reverse all gap signs for the analogous
upward adjustment u. Evaluate the unrestricted B + u − d, downward
only B − d and upward only B + u. The last is a negative control for
whether the zero-cut criterion can hold without helping beginners.

For each horizon and weight calibrate a strict downward threshold
T on June. Mark a change unsafe if it lowers a raw B already at or
below the actual rating, or lowers a displayed B already at or
below the displayed rating. Use E322's 50-point grid, clamped
to 0–5000, for this test. Count equality. Both displayed and raw
errors use the unrounded target. Let T be the largest unsafe d, or
zero if none. Permit the full downward adjustment only when d > T.
Keep ties together. Test that rule with and without the upward path.
Use the same threshold for every player within the fitted variant.

Report a June diagnostic for this specific rule family. Even if
one could keep only individually beneficial cuts beyond T, how
much absolute error could be removed in each beginner band divided
by all players in that band? If this optimistic bound misses the
required gain, no stricter threshold with the same downward amounts
can get there. This deduction applies only to cuts alone on June.
Do not use the oracle as a predictor. If a stricter prefix could
work, record the best beginner retention among safe prefixes meeting
the protected mean error conditions. No threshold is retuned on test.
Observed zero cuts in one sample cannot guarantee zero harm to
future players with unknown ratings.

## One selection per horizon

Among the new fits, recalibrations, tactical variants, averages and
agreement rules, choose only candidates meeting the plan's directional
and retention conditions on June. Zero further cuts and protection
of 1000–1399, 1400–1799, 1800–1999, below 2000 and overall are mandatory.
Require some actual change. For each beginner group require a positive
gain, and on histories at least half the positive E321 plain gain
if any. Rank by lowest weighted MAE below 2000, then overall, then
ASCII name. Without a qualifying candidate retain the E315 control.
Also lock the best unrestricted new fit by the same rank for a
diagnostic. Show all planned comparisons on August with no reselection.
The uncertainty and minimum-count conditions apply to confirmation
only. A small or missing June band cannot pass by default.

Use E322's fixed-mix paired 5,000-draw interval, seed 322. Evaluation
requires n ≥ 100 in each protected band including expanded below 800,
800–999, 1000–1399, 1400–1799 and 1800–1999. Report 2000–2499 separately.
Intervals for exploratory candidates are descriptive. All changes
remain research-only. A lower error to account ratings is evidence
about strength estimation, not exceptional play or human perception.

## Reproduction

Run guarded feature extraction twice per role from raw sources and
verified compact scores. Preserve the compressed ordered features
and training-only models, role-specific hashes and compact results.
Check complete game and player alignment, coding and forecast
invariance with synthetic inputs. Pilot extraction on the first
36 games. Allow two hours and 256 MiB retained per role for derived
features, fits and analysis, in addition to the registered search.
Independent main and replay runs must agree byte for byte before
freezing selection or evaluating the next stage. No engine workers
during fitting. Keep the two roles in separate artifacts.

### Clarification before registration and training · 2026-12-31

Require at least 25 observed calibration players per checked band
and 100 on confirmation. The unrestricted diagnostic ranks direct,
residual, tactical and matched averages including the combined fit.
Exclude affine recalibration and every agreement variant from this
diagnostic. These are still eligible for selection with all safeguards.
Confirmation must fail closed if either frozen selection is missing.
