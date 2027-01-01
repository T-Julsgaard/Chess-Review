# E380 · Can three-game variation locate the tails of strength error?

Development only. [E376](../E376-grid-coverage/plan.md) fit capped
ranges on B and H. Before attempting another display rule, test
whether a small amount of variation and support information improves
out-of-fold forecasts of where each end of the range belongs.
No endpoint selection on calibration, new searches or product edits.

## Isolation

Follow [E378](../E378-grid-bound/admission.md) for D001 and D002
training permission and role filtering. Require E376's matched
records, source locks, E315 and E321 external models and exact
training digest. Only compare previous aggregate bytes by hash.
Authenticate the combined E325 June feature archive. Read only the
role on excluded objects and discard all calibration rows before
unpacking. No raw games, timing traces, E344 P or other June-fitted
predictors. Reproduce the 10,445 E376 training rows in original
order. E376 checked disjointness of D025 and the earlier training
accounts including opponents. This study relies on that proof.

Use just the 10,000 general June training players to learn and
evaluate both models. For each zero-based ordinal among general
histories hash the ASCII string `E380:` followed by the decimal
ordinal with SHA-256. Take the first unsigned big-endian word modulo
five. Hold out each whole player exactly once. Fold choice cannot
use a target, account or game content. Keep all 445 targeted
training supplements outside fitting, scaling, fold assignment,
primary evaluation and the decision. For descriptive transfer,
give each supplement the arithmetic mean of the five forecasts for
each arm and tail. Count each person once. Report 76 additional
players below 800 separately from the 369 at 800–999.

The outcome y is the first recorded pregame Lichess blitz rating.
This retrospective diagnostic conditions on three eligible games
with close matchmaking. The participants and labels have been used
in other studies. No independent confirmation, population claim
outside that sample or inference about one game's performance.

## Matched forecasts

B averages the three frozen E315 direct forecasts. H is the E321
plain history forecast. Learn the 5th and 95th percentiles of y − B
separately, without extending to B, rounding, width constraints,
reordering, post-fit calibration or abstention. Report crossings.
The control takes B and H only. Divide all following control columns
by 200 before standardizing.

* Linear B and H.
* Positive parts of B minus each of 1000, 1400 and 1800. Repeat for H.
* Positive parts of H − B minus each of −200, 0 and 200.

The comparison adds exactly three columns.

* log(1 + population standard deviation of the three direct scores / 100).
* log(1 + minimum contested decision count among the three games).
* Total contested count across games divided by the total number
  of nonforced decisions.

Here contested follows E315, best expected WDL points in the closed
interval [0.10, 0.90]. Reconstruct counts from `eligibleCount`
and check the integer, bounds and aligned decision totals. Zero
contested count is valid. Invalid or missing input stops both arms.
Spread alone appeared in E357. This joint comparison cannot isolate
a single column or establish why it helps.

## Optimization fixed before fitting

Center each column and divide by its population SD in the four
training folds, with 0.05 minimum scale. Include an intercept. Let
z = (y − B)/200 and d = fitted linear value minus z. Minimize

```
mean(s log(1 + exp(d/s)) − τd) + λ ||coefficients||² / 2
```

with s = 1/200 (one rating point of logistic smoothing) and
λ = 0.0001, including the intercept. Smoothing adds at most log(2)
rating points to each unpenalized pinball loss and stabilizes the
Newton fit. Initialize only the intercept at training rank ceil(nτ).
Use the analytic gradient and positive definite Hessian, Cholesky
solve and halving from unit step with Armijo factor 0.0001. Require
finite values, a descent direction, successful backtracking within
40 halvings and maximum absolute gradient ≤ 1e-8 within 80 updates
for every fit. Recompute the final gradient and compare the smoothed
and exact training loss. Abort on any unconverged model. Store all
20 fits with convergence and fold metadata and verify prediction
parity after JSON serialization. No tuning or fallback.

## Scoring and decision

Evaluate **exact** pinball loss for each held player. With u =
(y − B) minus predicted residual in rating points, loss is τu if
u ≥ 0 and (τ − 1)u otherwise. Primary loss is the sum of the two.
A positive gain is control loss minus augmented loss. Use equal
player mass. Report mean losses, gains, tail misses and crossings
for all general players, those below 2000, each natural band split
at 800, 1000, 1400, 1800 and 2000, and the two separate targeted
groups. Use 5,000 paired whole-player bootstrap draws with seed
380, holding counts fixed in each band and sample source. Use the
same resampled players for both tails and arms. Report central 95%
limits. Suppress limits and mark unresolved below 50 players.
This minimum is a diagnostic support floor, not assurance that a
5% tail is well estimated. Only 63 general players below 800 are
expected. Resampling conditions on forecasts and does not include
fold refitting, overlapping training sets or prior model selection.

Require a positive lower paired limit on summed gain below 2000,
and nonnegative point gains on the sum and on each tail separately
in both beginner bands and both 1000–1399 and 1400–1799. Any
unsupported required group leaves the screen unresolved. Report
separately whether both intermediate summed lower limits are
positive. Overlap with zero does not establish safety. No interval
display change follows, even with favorable results.

## Reproduction

Freeze study code and protocol first. Run from the repository root
with the existing E281 pinned source. Pass a full committed revision.

```powershell
$study = 'research/experiments/E380-tail-information'
node --test --test-concurrency=1 "$study/tails.test.mjs"
& "$study/replay.ps1" -Revision (git rev-parse HEAD)
```

Two sequential independent clean Git exports, one logical CPU,
6 GiB Node heap, train preflight and tests before each study.
Check the first 36 training inputs and convergence of the first
fold before proceeding. Check the first fold's cumulative projection
with 120 seconds reserved for scoring and audit. Expect a few
minutes per measurement. Reject a projection or measured duration
of 30 minutes per pass or retained output reaching 16 MiB. Require
identical model, result and receipt bytes plus matching scientific
records and inputs. Report convergence counts, iteration extrema,
maximum gradient and maximum training smoothing gap. No individual
forecasts retained. Preserve
failures before revising anything.
