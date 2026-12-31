# E319 · Can a longer history support a confidence claim?

2026-12-31 · Frozen development protocol before the new evaluation

## Scope and evidence

Does a six-game board-only estimate warrant a claim of being within 200
points for some players? Does the fifth or sixth game matter? Use only
[D017](../../datasets/D017-longer-history/README.md), a previously
examined Lichess blitz panel. Its 2,215 focal players have six chronological
eligible games each at one time control, with distinct opponents and no
account reused between sets. Target the rating **before game one**. This
tests retrospective strength in players who qualified for six games.
It cannot establish single-game performance, likelihood of mistakes, fit
to another platform, or the behavior of an SF19 model.

Reuse [E297](../E297-longer-history/RESULT.md) and its frozen clockless
E290 per-game estimates, guarded via the same E284 train permission,
receipt, D017 manifest, feature binding, code and compressed artifact
checks. No searches, engine parameters, additional data or runtime edits.
Reproduce the published one-, three- and six-game means of absolute error
to one decimal for general and both beginner groups. E297 already saw
a 13.6 point improvement from three to six in general, with beginner
sample limitations. This is an exposed development exercise even where
individual predictions are cross-fitted. No new confirmation or promotion.

## Locked approach

At 1, 3, 5 and 6 games compute the unrounded mean of the corresponding
prefix of E297 plain estimates and the population standard deviation.
Hit means absolute error at most 200, including the boundary. All estimates
count even when confidence is withheld. Never use clocks, results, starting
rating, group, later games or identity as predictor inputs. Compare
histories for the same focal players.

For each held-out player fold f from 0 to 4, reserve fold (f+1) mod 5
for calibration and fit on the remaining three folds. Use **only general**
players to fit and calibrate. Every player including supplements receives
one out-of-fold assessment per length. No fit or calibration on that
rotation's evaluation outcomes.

* Find the 100 nearest training players by squared Euclidean distance
  using prefix mean divided by 300 and spread divided by 150. Resolve
  ties in fixed panel order. Group by training hits 0–49, 50–59, 60–69,
  70–100. The coarse bins limit sensitivity to individual neighbours.
* Within each bin estimate coverage using only the calibration fold
  as (hits + 1)/(count + 2). With fewer than 30 calibration players in
  the bin fall back to the same formula across the full calibration
  fold and withhold confidence. Use this unconditional fold estimate
  as the Brier score control for all players.
* Issue a confidence claim only at calibrated probability at least
  0.70 with adequate bin size. No display rounding. This decision does
  not modify the estimate. A claim here is an experimental flag only.

## Reporting and decision

Weight the 1,500 general players equally for the main estimate. Audit
actual starting bands below 800, 800–999, 1000–1399, 1400–1799, 1800–2499
using all players in each band with equal weights, including targeted
supplements. Never combine these into a population estimate. General and
bands overlap. Only two general players are below 800.

Report hit rate, signed and absolute error, over/under misses, predicted
coverage, flag frequency, selected and withheld accuracy, fallback counts
and mean squared probability error (Brier). Compare fixed-estimate MAE
for 1→3, 3→5, 3→6 and 5→6, reporting improvements, setbacks and downward
moves when the earlier estimate was already at or below target. Use paired
player bootstrap percentile intervals for those gains only, 10,000 draws,
LCG seed 319 reset per comparison, descriptive 95% without multiplicity
inference. Fitted folds overlap, so confidence outcomes are descriptive.
Store summaries to six decimals. No post-result threshold or length search.

Primary screen at **six games**. Carry confidence forward for further
independent study only if general Brier improves by at least 0.005 over
the unconditional control, at least 25% of general players are flagged,
and observed coverage among flags reaches 70% in general and every band.
Require at least 30 flags covering at least 20% of each band and no band
Brier loss above 0.02. These are exploratory usefulness and protection
criteria. A sparse band is unresolved, never evidence of safety. Keep
the E297 minimum of 75 players below 800 for any beginner safety conclusion.
Earlier lengths and differences are diagnostic. Even a favorable screen
requires fresh, player-disjoint data before use.

## Reproduction

From the repository root in PowerShell, pass the full plan commit to
`research/experiments/E319-history-confidence/run.ps1 -Revision <sha>`.
Run one CPU process at a time in two separate clean Git exports of that
revision. Each pass runs D001/D002 train preflight on the existing pinned
E281 source, synthetic tests and the guarded study, retaining its receipt,
run metadata and aggregates under ignored research/runs/E319. Require
byte-identical aggregate SHA-256. A failure stops the sequence. A fresh
invocation makes a new run without overwriting prior attempts. Retain the
aggregate, run manifests and compact report here, targeting under 100 KiB.
No raw observations, model refits or additional feature copies to commit.
