# E406 · How much could better timing thresholds achieve?

2027-01-01. June development only. Register before measurement.
[E404](../E404-pace-risk/RESULT.md) and [E405](../E405-july-pace/RESULT.md)
separated predicting harmful changes from choosing enough safe ones.
Return to June to decide whether to spend any effort on threshold
calibration. Never read or optimize July outcomes in this study.

## Reconstruct the forecasts

Use D001 D002 training permission on the verified E281 source and
the E404 cache with both compressed and decoded hashes. Replay
E400 and E404, matching estimates, features, fit digests and held
prediction proofs. Reconstruct the five held folds again before
using the two fixed risk orderings. B averages E315 across three
games, H is E321 plain, and D rounds to 50 clipped to 0–5000.
Use all 10,000 general D025 June fit players and the exact game-three
pregame target y. Only 4,207 histories have supported timing and
D(H) < D(B). Keep B otherwise. No retraining on held players.

## Necessary conditions for keeping both beginner gains

Allow all risk thresholds including no change. Every admitted person
must receive a visibly lower value between D(H) and D(B)−50. Pool
equal scores including clipped probabilities. Grant hindsight the
best grid value in this interval for each person. Ignore raw scores,
rounded-account tie protection and every non-regression check. Only
count cuts to already-low or tied displays D(B) ≤ y. Relaxing these
constraints favors every bound. Compare both fixed rankings.

Evaluate four nested families. Permit a single cutoff, separate
cutoffs in the five held folds, separate cutoffs by fold and D(B),
then separate cutoffs for each exact E404 cell of D(B), D(H) and
time control. Folds are constant within those cells. The latter
families are retrospective upper bounds on possible gain. They do
not represent a way of learning thresholds for new people.

For each family compute the maximum total error saved at zero
further cuts below 800, at 800–999 and combined, separately. Require
half of each positive H improvement over B in each group. Sum the
two requirements for the combined objective. Also compute the
minimum number of further cuts necessary to meet each objective,
or report infeasibility. Within each stratum enumerate ordered
prefixes and keep the highest total benefit at each exact cost.
Combine independent strata by dynamic programming over total cost.
The largest of these three minima is a lower bound for meeting
both goals. It need not be attainable jointly. Never add minima.
For one shared cutoff also check joint feasibility directly.

Check against exhaustive threshold products on small inputs.
Validate zero-cost results against an independent first-blocker
scan and require that increasing flexibility never worsens the
bound. If a necessary condition fails even in hindsight, stop
tuning that family. No production changes or candidates selected.

## Verification

~~~powershell
$d = 'research/experiments/E406-pace-limits'
node --test "$d/study.test.mjs"
& "$d/replay.ps1" -Revision (git rev-parse HEAD)
~~~

Run two sequential clean exports, one logical CPU and 6 GiB Node
heap, expected 1–3 minutes per stage, at most 15 minutes each.
Interrupt by stopping the command. Rerun both from the frozen
revision. For another verified cache path set E406_CACHE to the
absolute path of either E404 pace.json.gz. Require identical receipts,
features, predictions, result hashes and scientific records.
Retain aggregate evidence only under 8 MiB.
