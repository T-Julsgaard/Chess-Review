# E412 · Personalized placement at matched width

2027-01-02. Register before training. June development only.
[E411](../E411-range-capacity/RESULT.md) rules out expanding only
the lower end at the current width limit. [E378](../E378-grid-bound/RESULT.md)
rules out a fixed 50-cell menu for a different protocol. Test
whether a continuous distribution based on [E410](../E410-pace-ranges/RESULT.md)
can choose both endpoints while explicitly charging for new
misses. Keep the three-game B point. No change to either mode.

## Design

Use verified E281 D001 D002 training permission, D025 June fit only.
Reproduce E410 exactly, including all 10,000 general histories,
clock cache, features and five held folds. Preserve the third
pregame target and E410 bands. Never use July, calibration or
supplements to fit, evaluate or select. For missing timing use the
same clock-free forecast as E410, unchanged in every arm.

Within each outer training set rotate through its four remaining
folds, fitting E410 on three and predicting the fourth. This is a
new inner loop. No held outer outcomes, true bands or model fits
from outside the training split enter the adjustment. For timed
histories use raw endpoint midpoint m and half-width s floored at
50. Learn the sorted empirical distribution of (y−m)/s across
timed inner predictions. For a query, map the full training residual
distribution back by its m and s. Ignore physical tails outside the
rating scale only when constraining endpoints. Do not truncate
the simulated distribution. No assumption of exact calibration.
The distribution pools residuals, which could miss differences
between levels. Inner predictions and residuals jointly train
the policy. Only outer predictions measure its performance.

## Choose a pair

Exhaust all intervals on the 50-point grid from 0 to 5000 containing
rounded B with width ≤800, including width zero. Minimize empirical
mean interval score (width plus 20 times distance outside), adding
a nonnegative penalty for each simulated miss according to the
simulated rating band. Resolve exact ties by smaller width then
smaller lower endpoint. Compute tails using sorted residuals and
prefix sums. Verify against direct summation on small examples.

Learn six penalties on inner training histories only. Start at zero.
After each of 24 rounds update each price by
3000 / sqrt(round) times (observed training miss rate in band − 0.10)
with round starting at one. Project prices to [0,20000] in score
units. Use the final prices. This fixed schedule is an attempted
coverage adjustment, without a convergence claim. Training rates
use timed histories and their observed labels. Prediction only uses
the distribution of simulated values, without access to the actual
label. Require identical predictions and learned parameters after
permuting held labels, on synthetic data and every outer fold.

Controls are the original E410 clock-free and timed intervals, the
same distribution with zero prices, and a fourth placement using
zero prices with exactly the proposed width per person. Compare
the latter two to distinguish placement from extra width. Retain
forecast and training digests, prices, observed inner rates and
aggregate results. Never use adjusted prices as a change in Elo.

## Assess gains and harms separately

For each control use E410 paired fixed-mix player draws (5,000,
seed 410). Report mean widths, coverage, interval score, new and
resolved misses and suggestions extending below 1000. Additionally
count upper and lower misses newly introduced among previously
covered players and total distance missed. Positive score gains
favor the proposed interval. Report both intermediate bands and
each beginner band separately. Limits condition on the fits and
ignore model selection and fold dependence.

Require ≥85% coverage in all bands. Against both E410 controls,
require positive average coverage and score gains in both beginner
bands, no coverage loss, no increase in beginner suggestions or
new wholly beginner ranges and nonnegative lower 95% score gain
limits in both intermediate bands. Require nonnegative mean score
gains overall and under 2000 against those two controls. Require
strictly better beginner scores at equal width in each beginner
band to credit placement. Flag any new intermediate misses even
if net coverage improves. Require at least 100 players per band
for confirmation. Ranges leave point error untouched. No release
or independent replication claim.

## Reproduction

~~~powershell
$d = 'research/experiments/E412-paired-endpoints'
node --test "$d/study.test.mjs"
& "$d/replay.ps1" -Revision (git rev-parse HEAD)
~~~

Run two sequential clean exports, one logical CPU and 6 GiB Node
heap. Expected 2–5 minutes each, limit 20 minutes each. Stop by
interrupting, restart from the pinned revision. E412_CACHE can point
to an identical E410 timing cache. Require exact agreement on receipt,
hashes, predictions and outputs. Budget 8 MiB aggregate evidence.
