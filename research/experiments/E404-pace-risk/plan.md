# E404 · Does pace identify harmful three-game corrections?

2027-01-01. June development only. Register before examining outcomes.
[E349](../E349-time-evidence/RESULT.md) found lower average strength
error with timing. [E392](../E392-time-allocation/RESULT.md) lacked
support for a separate one-game allocation study. [E403](../E403-cut-capacity/RESULT.md)
showed that smaller three-game cuts cannot rescue a poor selection.
Test whether pace discriminates helpful from harmful changes at
otherwise similar forecasts. This is diagnostic work on a clock-aware
alternative. Leave Moves only, Peers and production unchanged.

## Inputs

Use the usual D001 D002 training permission on the verified E281
source. Reproduce E400 D025 June fit inputs, estimates and aggregate.
B is the average of three E315 forecasts, H the E321 plain forecast.
D rounds to the nearest 50, clipped to 0–5000. Use the same 10,000
general histories, game-three pregame target y and six reporting
groups. Exclude all targeted supplements. Extract timing only for
the 4,241 eligible players with D(H) < D(B) from E402. Check hashes
and clock alignment against June frames as in E392, now for all
three games. Verify the E325 engine protocol, 20,000-node SF19
observations, legal decisions and E311 measures. Reuse E349's
12 general pace summaries, no loss associations. Require all three
games supported under its original checks. Never substitute zero
for missing clocks. Report invalid reasons and leave B unchanged
for missing clocks or ineligible people. No fresh games or searches.

## Risk comparison

Primary outcome is a strictly worse absolute error after changing
D(B) to D(H), measured against exact y. Count equal errors as zero
for prediction and exclude them from contrasting pairs. Form cells
by D(B), D(H) and exact base plus increment. Assign a whole cell to
one of five folds using the first eight hex digits of SHA-256 of
`E404:` plus the colon-separated grid values and time control,
modulo five. Hold out each fold in turn. No player, opponent or cell
shared between fitting and evaluation within a split.

Fit two ridge regressions of this binary outcome, minimizing average
squared error plus 0.05 times squared coefficient norm after training
standardization, unpenalized intercept. Clip predictions to [0,1].
Use exactly the same people. The matched control includes raw B, H,
their difference, both displays and each raw deviation from the
display, starting seconds, increment, E315 span and median, and all
179 E321 rich features. The second model adds all 12 pace inputs.
No ratings, identifiers, outcomes, opponent clocks or stratum flags
enter either predictor. Do not select among features or tune penalties.

Compare Brier scores (mean squared probability errors) on all
supported eligible players. Within each cell compare predicted risk
for every worse vs strictly improved pair. Count half for ties,
pool pairs, and report a sensitivity restricted to pairs differing
by at most 10 raw points in B and at most 10 in H. Also compare
already-low or tied displayed estimates (D(B) ≤ y) vs improved.
Check matched support before interpreting results. Require at least
100 disjoint pairs over at least 30 informative cells for each main
pair comparison, measured by summing the smaller side within cells.
The 10-point sensitivity is descriptive only.

Use 5,000 paired cell bootstrap draws, resampling whole cells with
replacement within held folds, preserving all players in each drawn
cell. Seed 404 and the E322 generator, percentile indices 125 and
4874 counting from zero. Recompute weighted denominators. An empty
contrast in any draw makes that interval unresolved. Intervals
condition on the fitted forecasts. They do not measure fit
uncertainty or account for all prior study choices. Require positive
lower limits both for the reduction in Brier score and for better
worse-vs-improved ordering to pursue this specific timing signal.
The protected comparison and close pairs assess interpretation.

## Separate check of actual changes

For each model allow H only when predicted risk is at most 0.05.
This is a fixed stress test. Predictions need not be calibrated at
that threshold. Evaluate all general people including fallback.
Report average raw and displayed gains over B, further cuts of low
or tied B, lowered rounded-account ties, worse errors and counts
per group. Require half of each positive H beginner improvement,
positive improvement in both, no average loss in either middle
group, 1800–1999, under 2000 or overall, and no further cuts or
lowered ties. Below 75 people in a required band safety remains
unresolved. No promotion, even on a favorable result.

## Verify and resume

~~~powershell
$d = 'research/experiments/E404-pace-risk'
node --test "$d/study.test.mjs"
& "$d/replay.ps1" -Revision (git rev-parse HEAD)
~~~

Two independent clean exports sequentially, one logical CPU,
6 GiB Node heap, expected 3–6 minutes each, maximum 45 minutes
per study stage. Project after 36 histories, allowing five extra
minutes for models. Stop the command to interrupt and rerun both
short stages at that revision. Verify replay invariants, raw frame,
input, pace, feature, fit, prediction, aggregate and receipt hashes.
Retain aggregate evidence under 8 MiB. Keep an anonymous compressed
cache of the 12 pace summaries by fit ordinal in each ignored run
directory, without clocks, moves, labels or identifiers. Bind its
hash for reuse. Never commit the cache.
