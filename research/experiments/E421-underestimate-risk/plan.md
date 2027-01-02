# E421 · Estimate the chance of an already-low rank forecast

2027-01-02. [E420](../E420-switch-limits/RESULT.md) rules out
a common monotone fraction of the E418 benefit score. Test a new
ordering using an explicit risk estimate trained on the same features.
No independent sources are added. The new feature is a prediction
trained against a different target.

## Design

Verified E281 D001 D002 training permission. Exactly E418's 10,000
general D025 June fit histories, folds, timing support and inputs.
Reconstruct E418, require the same inner training and held decisions,
proof and cache, full results and E420 bounds. Exclude all July games,
supplements and account information from predictors. No new searches.

B averages E315 direct forecasts. R is E414 rank. H is the E321 plain
history forecast. D rounds to 50. For opportunities where D(H) is below
both D(R) and D(B), estimate P that D(R) is at or below the exact rating
before game three. This targets an already-low estimate even if a small
cut would otherwise look attractive. Each outer fit uses only E418's
inner held predictions within the other four folds. Keep conversions
and rank training nested. Test that hidden label changes do not affect
the fitted models and held predictions. Fall back to the plain model
and its R when clocks are absent.

Compare two ridge logistic fits, each trained on supported histories
with equal opportunity weights. The control uses B, H, their displays
and E418's 11 rank and gap terms. The full model uses E418's 201
plain or 213 timed inputs. Standardize on the training set with unit
population deviation, drop constants, minimize mean binary log loss
plus 0.05 times half the squared standardized coefficient norm with
unpenalized intercept. Use a fixed curvature upper bound of one
quarter. Require gradient infinity norm at most 1e-6.

## Evaluation

Primary is timed full risk. Measure Brier error and log loss against
the score-only control on identical opportunities. For each, report
the observed and predicted frequencies in fixed probability bins,
including predictions below 10%. Use 5,000 deterministic paired player
resamples for Brier improvement conditional on held predictions.
Require a positive lower 95% limit for improved risk prediction.
These are development intervals with overlapping training sets.

For an actual action subtract P from E418's weighted predicted
benefit per point and switch from R to H only when the result is
strictly positive. This adds one full-drop penalty in expectation.
Under E418's output keys, natural denotes the score-only penalty and
protected denotes the full penalty. Reproduce the original and audit
the new decisions on raw and displayed ratings, both controls and
all six bands. Report further reductions and changes in the first
four means. Apply E420's exact cutoff and monotone fraction diagnostics
to the adjusted score, including whether the 800–999 raw ceiling still
falls short under intermediate mean protection. Do not select any
alternative cutoff.

Require both beginner gains over B to be positive and retain at
least half the benefit of H, preserve intermediate gains versus R,
meet E418's remaining means and pass all prior individual and support
criteria. Better risk prediction alone cannot approve a rating change.

## Reproduction

~~~powershell
$d = 'research/experiments/E421-underestimate-risk'
node --test "$d/study.test.mjs"
& "$d/replay.ps1" -Revision <registration-commit>
~~~

Two separate exports with one logical CPU and 6 GiB Node heap.
Estimate 3–6 minutes per export, 25 minute limit and 8 MiB per run.
Interrupt and restart from the pinned revision using the verified
E410 timing cache via E421_CACHE. Keep held estimates under ignored
runs. No July evaluation or production changes.
