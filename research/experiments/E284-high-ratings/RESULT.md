# E284 · High-rated players

2026-12-29 · [Protocol](plan.md) · [Numeric rules](supplement.md) ·
[Data](../../datasets/D006-high-ratings/README.md) · [Results](results.json)

**Keep the combined model as a research candidate. Hold release.**
It cleared all eight primary comparisons and the measurable guardrails.
Across both engines the 2200+ error fell by 69–95 points versus shipped
and by 80–83 versus E283. High ratings are still severely compressed.
Among 143 players rated 2500+, only three estimates on each engine
reached 2500 with available clocks. Short games remain unresolved.

![Error in rating points for three estimators](comparison.svg)

## What we measured

Predict the recorded Lichess blitz rating from one game. No names,
ratings, match result or stratum go into the strength estimator.
E284 combines the E283 engine estimate with a separately trained
predictor using development, material exposure, other move patterns,
opening history and optional time use. It corrects most when the two
sources agree away from the typical rating. This is a joint test.
We cannot attribute the gains to a single feature or training quota.

We selected 13,960 new games with 27,920 distinct players from 60
verified historical fragments. No accounts overlap prior panels.
12,000 games trained the predictor, including 3,653 players rated
2200+ and 888 at 2500+. Of 1,400 development games, 1,200 were
ordinary and 200 targeted. The final set had 250 ordinary games and
310 targeted games, including 100 elite, 150 upper and 60 lower.
All 560 games and 1,120 players were evaluated on both engines before
any display filtering. The ordinary group was sampled without rating
targets. Band results pool ordinary and targeted games. They describe
this sample mix. They cannot establish population prevalence.

### Primary result for 2200+

469 players in 264 games. Mean recorded rating 2397.5. Mean absolute
error (MAE) in rating points, lower is better. Independent is the
new predictor alone. Positive gains favor the combined estimator.

| Engine and input | Shipped | E283 | Independent | E284 | Gain vs shipped | Gain vs E283 |
|---|---:|---:|---:|---:|---:|---:|
| SF19 recorded | 448.1 | 436.6 | 434.8 | 353.3 | 94.8 [59.3, 128.5] | 83.3 [61.3, 104.8] |
| SF19 masked | 448.1 | 455.0 | 466.2 | 374.5 | 73.5 [37.9, 107.1] | 80.4 [58.2, 102.4] |
| SF18 recorded | 446.8 | 441.5 | 434.8 | 358.3 | 88.4 [53.8, 121.7] | 83.2 [61.2, 104.4] |
| SF18 masked | 446.8 | 459.7 | 466.2 | 378.1 | 68.7 [34.2, 101.3] | 81.7 [59.4, 103.5] |

Gains use unrounded errors. Each 99.375% interval uses 10,000 paired
game resamples, seed 284, keeping both players together. We average
over eligible players within each resample. Equal-game sensitivity
gains versus shipped were 88.7, 68.2, 82.8, 64.0 respectively. The
eight comparisons share the same games. Each point gain exceeds 40
and every lower bound exceeds zero. The two masked comparisons versus
shipped allow improvements below 40. The criterion applied to the
point estimate. The ordinary training median of 1589 had 808.5 MAE
here and 312.9 on ordinary games.

| Engine and input | Mean prediction | Signed bias | RMSE | Error p90 | Within 200 | Predicted ≥2200 |
|---|---:|---:|---:|---:|---:|---:|
| SF19 recorded | 2048.7 | −348.8 | 417.7 | 663.3 | 27.5% | 124 / 469 |
| SF19 masked | 2024.9 | −372.6 | 433.0 | 665.2 | 23.5% | 108 / 469 |
| SF18 recorded | 2045.7 | −351.9 | 419.8 | 668.3 | 27.9% | 128 / 469 |
| SF18 masked | 2022.0 | −375.5 | 435.9 | 666.1 | 22.8% | 111 / 469 |

With clocks the previous model placed 35 and 39 of these players at
2200+ respectively. Among 477 ordinary players below 2200, the new
model placed two above that threshold on SF19 and zero on SF18.
The 14 ordinary games containing high players are too few to confirm
a separate claim there. See [additional diagnostics](audit-notes.md).

### Players at 2500+

143 players in 100 games, averaging 2582.6. Descriptive 95% paired
intervals. Each engine averaged about 2136 with clocks. Only 12.6%
and 14.0% were within 200 points. A lower absolute error alone could
mislead users about the precision of the number.

| Engine and input | Shipped | E283 | E284 | Gain vs shipped | Gain vs E283 |
|---|---:|---:|---:|---:|---:|
| SF19 recorded | 565.8 | 544.9 | 446.5 | 119.2 [72.4, 164.2] | 98.4 [73.2, 122.5] |
| SF19 masked | 565.8 | 566.9 | 470.9 | 94.8 [50.4, 138.4] | 95.9 [70.1, 120.7] |
| SF18 recorded | 559.1 | 545.1 | 446.5 | 112.6 [67.3, 156.9] | 98.7 [74.4, 122.4] |
| SF18 masked | 559.1 | 566.0 | 470.6 | 88.5 [44.9, 131.0] | 95.4 [70.3, 119.7] |

Only 14 players in ten games reached 2700. All their estimates missed
by more than 200 points. No side met the perfect or ≥90% exact/tied
match diagnostics. These games cannot validate an all-engine game
against a bot or an extrapolation to 3200.

### Protecting the rest of the pool

| Ordinary 500 players | Shipped | E283 | Independent | E284 | Bias | Within 200 |
|---|---:|---:|---:|---:|---:|---:|
| SF19 recorded | 300.6 | 241.0 | 244.9 | 231.9 | −20.4 | 50.0% |
| SF19 masked | 300.6 | 250.9 | 256.3 | 242.1 | −14.5 | 49.4% |
| SF18 recorded | 300.4 | 242.1 | 244.9 | 231.7 | −17.9 | 50.8% |
| SF18 masked | 300.4 | 253.0 | 256.3 | 241.5 | −11.9 | 48.0% |

All four beat both baselines on ordinary MAE and had bias within
±35. Timing was available for 497 ordinary players. Each recorded
prediction stayed within 100 of the masked value. Masking measured
the fallback on the same games. Naturally missing clocks and other
platforms remain open.

| Guard | Games / players | SF19 E283 → E284 | SF18 E283 → E284 | SF19 / SF18 masked E284 |
|---|---:|---:|---:|---:|
| Below 1000 | 79 / 128 | 339.9 → 290.9 | 334.3 → 286.6 | 324.0 / 318.6 |
| 1000–1799 | 186 / 332 | 207.8 → 210.9 | 210.9 → 211.2 | 216.3 / 214.5 |
| 1800–2199 | 128 / 191 | 271.0 → 242.1 | 268.0 → 241.3 | 256.6 / 257.1 |
| 2200–2499 | 221 / 326 | 389.0 → 312.3 | 396.0 → 319.7 | 332.3 / 337.5 |
| 10–14 decisions | 34 / 62 | 338.7 → 301.1 | 337.8 → 301.1 | 308.2 / 308.9 |

The 1000–1799 group lost up to 3.1 points versus E283. No qualifying
band lost over 25 versus the better baseline. With only 34 games the
short group missed the 40-game minimum. Opposite sides can fall in
different bands, so game counts need not add up.

## The known-rating method

The [secondary check](peer-plan.md) deals with a different question.
For SF19 we compared observed game quality to peers using the recorded
rating. A lower continuous ranked probability score (CRPS) means a
better prediction of the distribution of quality.

| Sample | Shipped CRPS | E282 peers | Mean peer percentile | E283 comparisons shown |
|---|---:|---:|---:|---:|
| Ordinary | 2.100 | 1.787 | 48.3 | 488 / 500 |
| 2200+ | 1.319 | 1.256 | 59.3 | 432 / 469 |
| 2200–2499 | 1.370 | 1.330 | 61.8 | 314 / 326 |
| 2500+ | 1.201 | 1.087 | 53.8 | 118 / 143 |

CRPS includes every side, even those with weak support. Despite the
4.8% reduction at 2200+, 62 of 469 players landed in the top decile
and 28 in the bottom decile. The prototype withheld 36 comparisons
for thin support and one for too few contested decisions. At 2500+
it withheld 25 for support. A lower average error does not establish
tail calibration. A rating adjustment would still need validation
against later play.

On these high-rated SF19 games the published contextual formula had
enough peers for all 469 sides. Its raw output changed by 220 points
on average in absolute value. 92 stayed within 50 points and one
rounded to the recorded rating at one-point precision. We did not
exercise the extension UI, old releases or bot data.

In a separate maximum-quality probe with 30 decisions and a recorded
3200, the shipped effective peer counts were only 7.6 for SF19 and
4.6 for SF18. Both fell below the required 20. The current [review
code](../../../lib/calibrated-review.js) checks the adjustment flag.
If the comparison fails and complete move evidence exists, it uses
the moves-only estimate. The internal unchanged value alone cannot
explain the player's exact screen. With a recorded 2500 the same
synthetic probe instead produced contextual values of 3617 and 3275.
Neither outcome supports interpreting that formula as an independent
rating. SF18 requires depth-16 accuracy for actual contextual scoring,
so the fixed-node observations here were used only for strength.

## Progress and decision

1. **Selection complete.** [D006](../../datasets/D006-high-ratings/manifest.json)
   records eligibility, exact exclusions, hashes and source receipts.
   Test labels were used automatically for quota assignment, integrity
   and final evaluation. No test tuning. Rechecked game and account
   separation independently in both runs.
2. **Fit complete.** At 00a64d68 the training run took 500.2 seconds.
   Both routes selected depth 4 and 320 rounds. An initial run at
   59e82843 stopped because the optional elite diagnostic was empty.
   The [repair](supplement.md) changed reporting only. Development had
   322 high players and none at 2500+. Their independent MAEs were
   356.37 recorded and 381.17 masked. Ordinary development centering
   is part of selection. [Freeze](train.json) 6fa543a2. Supplemental
   peer reference from 5,700 E282 training sides frozen at 246ddfc2.
3. **Collection complete.** The 12-worker [search](../../datasets/D006-high-ratings/scores.json)
   ran for 1,571 seconds including admission. The 12-game pilot per
   engine projected 32.3 minutes of search. Both used 20,000 nodes
   and full history with the E282 single-thread settings. 40,014
   plies per engine, 117,120 calls and 12,044 cache hits. Exact
   matching prior searches were reusable independently of player
   selection. Verified compact scores committed at 47cab19c.
4. **Evaluation complete.** [Test](test.json) and [clean replay](replay.json)
   ran from 47cab19c with Node 26.13.0 on an i7-14700K. The clean
   export rebuilt both new predictors, checked model and development
   digests and repeated the evaluation using the frozen observations
   and peer reference. Both produced identical unrounded results,
   SHA-256 `3a343a02edb5d1ff4df56c6ec35060278f069094ca81b15008388e25c5b8aa96`.
   This verifies repeatability on the same players. All D006 roles
   are now development only.
5. **Release held.** No production changes. Keep explicit top-move
   evidence for exceptional games. For the next study, evaluate a
   calibrated probability of clearing 2200 and 2500 with a prediction
   interval on a new period. Reserve high and elite players separately
   in every split, including validation. Check false positives on an
   ordinary sample, short games and naturally missing clocks. Compare
   single-game uncertainty with several games per player before
   suggesting precise strength. A fixed bonus would also inflate
   ordinary games.

For reproduction restore the approved snapshot and fragment cache
as described in the [data notes](../../datasets/D006-high-ratings/README.md).
From PowerShell at the repo root run
`./research/experiments/E284-high-ratings/replay.ps1`. The script
preflights the sources, exports committed files, runs focused tests
and replays the locked comparison. Compare the printed digest with
the one above. Search and acquisition need no repetition when the
verified cache is present. The isolated research checkout was absent,
so work stayed in research paths on local main.
