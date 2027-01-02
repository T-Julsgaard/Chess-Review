# E427 · Replicate within-display rank evidence on July players

2027-01-02. Test [E426](../E426-raw-evidence/RESULT.md) exactly
as registered, using the separate D026 July panel and the previously
locked E419 forecasts. July has prior research uses. Treat this as
a transfer check on different players and opponents, with no fitting,
threshold choice or selection among controls. The individual rule
already failed June. Include it for measurement only.

## Admission

Under the verified E281 D001 D002 test gate, require the original
E414 and E419 June locks, both E426 training records, frozen source
code and the strict primary June signal passing all three evidence
conditions. Confirm this before July admission. Verify both E419
test records and reproduce the July pipeline including disjoint
rosters, 24,045 game identities, clock cache, rank estimates, all
decision hashes and complete result. Exclude the 15 supplemental
histories. Restore the median from verified individual estimates
and check the input hash of the 8,000 general histories.

## Decision

Import E426's exact matching, pairing, inference and policy code.
All July players use the same frozen June models. Keep the existing
E404 fold identifier as a matching stratum to maintain the June
comparison. Require the three lower 95% limits on disjoint timed
strict R pairs to exceed 50% for order, 50% for choosing between
opposite outcomes and zero for points gained per pair above random
allocation. Keep 5,000 deterministic paired resamples and seed 426.
Do not promote a secondary grouping or a different signal on failure.
Include reused pairs, plain controls and the broader match as before.
Evaluate individual choices over all 8,000 players including singleton
groups. Keep all earlier rating safety criteria. Report ordering,
assignment and standalone performance separately.

## Reproduction

~~~powershell
$d = 'research/experiments/E427-july-raw-evidence'
node --test "$d/study.test.mjs"
& "$d/replay.ps1" -Task test -Revision <registration-commit>
~~~

Two independent clean exports on one logical CPU. Estimate 1–3 minutes
each, limit 15 minutes, 6 GiB Node heap and 8 MiB per run. Interrupt
and restart from the pinned revision. E427_JULY may supply the
identical E414 July timing cache. No new searches or runtime changes.
