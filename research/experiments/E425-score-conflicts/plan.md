# E425 · What can the displayed scores distinguish?

2027-01-02. [E424](../E424-lift-stages/RESULT.md) found a strong
difference between raising an unchanged rank forecast and restoring
a player after a history switch. Test the separation within matched
forecast groups, and whether a shared answer from visible scores can
protect low estimates and preserve the beginner gains.

## Admission

Use E424's D001 D002 training gate through the verified E281 checkout.
Require all prior hashes, both E424 records, the complete E424 result,
and the exact joined digest of 10,000 general June D025 fit histories.
No calibration, supplements, test panel, fitting or new searches.

B averages E315 direct forecasts, R is E414 rank, H the E321 plain
history forecast and S the E418 weighted choice of R or H. M is
the median of three direct forecasts. D rounds to 50. Use the exact
blitz rating y before game three. Analyze plain and timed separately.
The timed analysis is primary.

## Separation

On E418 opportunities only, D(H) below both D(B) and D(R), match
a player switched to H with one kept at R. Match exactly on D(R),
then D(R) and D(B), then also D(H). Report the probability that
the switched person has the lower true rating (ties half), the
mean exact rating difference, and the difference in risk of already
being at or below target with D(R). Report pair and player counts.
Include an equal-weight average across switched players with matches
to check dominance by large groups. These are descriptive dependent
pairs. Do not treat them as independent observations or infer causality.

## Display bounds

For all 10,000 players require one common displayed prediction per
group. Include D(B), D(R), D(H) in every key. Compare adding the
switch indicator, then D(M) as well. This gives progressively finer
information. Allow any multiple of 50 from D(S) to max(D(B),D(R))
for each person, taking the intersection within a group. Require no
further cuts if D(B) or D(R) is at or below y or equals D(y). Raise
the group floor to every such protected reference. A label-informed
oracle is for analysis only.

Report the best possible separate gains in the first four bands using
the better of both clipped grid neighbors of a group median within
each band.
Compare beginner gains to the E418 requirements against B and the
intermediate means to R. Evaluate with no protection and with the
joint protection floor. Requiring at least 2, 5 or 20 players in a
group forces a fallback to the higher reference in smaller groups.
Also count groups spanning multiple original E414 outer folds. A
second support check requires at least one player in a different
fold before permitting a lower prediction. No cross-validation claim
is made by this support diagnostic.

For unrestricted support and joint protection, check the best joint
trade between 800–999 and 1000–1399 by maximizing each group's weighted
sum over every allowed display. Use the gain over R at 1000–1399 plus
a nonnegative multiple of the gain above the required 800–999 target.
Consider 0 and powers of two from 1/64 through 8. A negative upper
bound excludes simultaneous success. Nonnegative bounds and separate
group optima cannot establish feasibility. The study considers
display safety only, a necessary condition under the earlier raw,
display and support requirements. It cannot certify any policy or
rule out unrounded information and move-level evidence.

## Reproduction

~~~powershell
$d = 'research/experiments/E425-score-conflicts'
node --test "$d/study.test.mjs"
& "$d/replay.ps1" -Revision <registration-commit>
~~~

Two separate clean exports, one logical CPU and 6 GiB Node heap.
Estimate 1–3 minutes each. Limit 15 minutes and 4 MiB output per run.
Interrupt and restart from the pinned revision. E425_CACHE,
E425_DECISIONS and E425_LIFTS may supply identical E415, E418
and E423 caches. No changes to production.
