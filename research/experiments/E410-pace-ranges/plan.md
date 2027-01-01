# E410 · Can pace locate both ends of a three-game strength range?

2027-01-02. Register before training. June development only.
[E380](../E380-tail-information/RESULT.md) found that game spread
and contested choices helped the upper tail at the expense of the
lower one. [E409](../E409-protection-target/RESULT.md) found that
timing improved recognition of already-low estimates but could not
safely lower point values. Test the distinct hypothesis that timing
predicts lower endpoints within a useful width. Preserve B throughout.
Ranges cannot repair point errors. No release or performance claim.

## Same players, new comparison

Use the verified E281 D001 D002 training gate and D025 June fit
only. Reproduce E400 and E404, including the 4,241 eligible timing
records. Extract the 5,759 remaining histories using the identical
E404 protocol with a changed count assertion. Reuse 20,000-node
SF19 results. Check alignment in registered frames, engine and game
hashes, timing features and all three decision summaries. Keep the
10,000 general players, excluding every targeted supplement. Target y
is the third pregame rating as in E409. This changes the reference
and splits from E380. Compare arms within E410 only.

Use E404 whole-cell folds assigned by the two displayed forecasts
and time control. The entire held cell stays out of training. B is
the average of the three E315 direct forecasts, H the E321 plain
history value. Fit E380 smoothed quantile regressions of y−B with
the same scaling, solver, objective and penalty. Use E380's eleven
B,H columns and base and increment seconds in both arms. Append
the twelve E349 pace features in the candidate only. Standardize
on training people with an SD floor of 0.05. Use only supported
histories for both fits. Predict on everyone, falling back to the
matched control in both arms for missing clocks. Report exclusions
and the supported-only sensitivity. No ratings, player IDs, game
results or sample labels enter the features. No hyperparameter search.

## Compare raw and projected forecasts

Estimate the 5th and 95th percentiles independently. Report the sum
of the two pinball losses and each component before any changes,
including crossed predictions. Count crossings, widths above 800
and exclusions of the raw point. For display, choose the 50-point
grid endpoints in [0,5000] bracketing the unchanged rounded B with
width 0 to 800 inclusive that minimize total squared displacement
from the two forecasts. Break ties by narrower width then lower
left endpoint. Record mean absolute displacement per endpoint, width,
miss direction, coverage, new misses, resolved misses, and interval
score (width plus 20 times distance outside). No suppressed cases.

For each intermediate group record new and resolved suggestions of
a possible beginner rating (lower endpoint below 1000), and entirely
beginner ranges (upper endpoint below 1000). A new suggestion is a
cost to track, not proof of an incorrect interval. Also count those
still showing a possible beginner rating when y is at least 1400.

## Decisions

Use E409 bands, under 2000, and all players. Use 5,000 paired draws
of players with replacement within bands holding band sizes and
fits fixed, seed 410, percentile 95% limits. Report paired gains
(control loss minus candidate), coverage differences, new and
resolved beginner suggestions and new misses. The descriptive
limits omit refitting, model selection and fold dependence.

Require positive lower limits on raw combined and displayed interval
score gains below 2000. For each beginner group require a positive
raw lower-tail gain, positive displayed gain, and no loss in coverage.
For both intermediate bands require nonnegative lower limits on
raw combined and displayed gains, no increase in beginner suggestions
and no new entirely beginner ranges. Require at least 85% displayed
coverage in all six bands, no worsening in overall displayed score
and at least 100 players per band for confirmation. Sparse groups
are unresolved even if point estimates look good. Identify failures
separately. Do not select or refit based on the results.

## Verification

~~~powershell
$d = 'research/experiments/E410-pace-ranges'
node --test "$d/study.test.mjs"
& "$d/replay.ps1" -Revision (git rev-parse HEAD)
~~~

Run two sequential clean exports, one logical CPU and 6 GiB Node
heap, estimate 5–12 minutes each, limit 45 minutes each. Pilot
after 36 additional histories. Stop by interrupting the runner.
Restart from the same commit, retaining prior runs. E410_CACHE
can point to another verified E404 pace.json.gz. Require identical
digests for admissions, inputs, clocks, fits, predictions and outputs.
Keep aggregate evidence under 8 MiB and the full timing cache under
4 MiB per run in ignored storage. No new searches or downloads.
