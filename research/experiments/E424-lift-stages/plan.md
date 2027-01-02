# E424 · Separate the two upward decisions

2027-01-02. Determine where [E423](../E423-joint-restoration/RESULT.md)
lost accuracy. Test whether requiring support in at least two games
can prevent an outlier from driving a harmful raise. No training.

## Admission

Verified E281 D001 D002 training gate. Reproduce E415 and E418 from
their held June caches and verify the E423 records, code, compressed
and decoded cache hashes, exact alignment, nested proof and full
report. Verify the E325 feature records and compressed and decoded
hashes, discard calibration before unpacking and match all June fit
triples to the E423 training digest. Use only 10,000 general D025
June histories. Require exact identity of every target and three-score
mean. No July panel, new searches, account inputs or parameter fits.

## Factorial comparison

B averages E315 direct forecasts. R is E414 rank. S keeps R or picks
the lower history forecast H using E418 weighted benefit. On players
with S = R compare keep, E423 natural and E423 weighted. On S = H
also allow each learned response capped at R. On both stages duplicate
every learned option with a corroboration check. If the raw median of
the three E315 forecasts is at or below R keep S. This requires two
forecasts above R. They share a model. Agreement cannot rule out
common bias.

Use the 5 × 9 stage combinations for each of plain and timed. Keep
the original timed weighted model as the primary diagnostic, with
and without corroboration. Account for all 10,000 players when
splitting gains. Isolate raises on R, restorations from H up to R
and movement beyond R, always using the same final predictions.
Report changed and worsened displays, including before and after the
check. For every combination use the E418 and E423 raw and display
requirements versus B and R. Count further decreases from already-low
references and rounded ties. Keep the 100-player minimum per band.
No selecting a winner based on development outcomes.

## Continuous mixtures

Even when a fixed pair fails, a different mixture of actions may work.
Allow two separate shared convex combinations of the raw predictions,
one on each stage. For each intermediate group bound the best possible
mean raw gain relative to rank R. Also bound that gain plus a
nonnegative multiple of the excess gain over the 800–999 requirement
versus B. If the latter requirement is met the sum upper-bounds
intermediate gain. Use multipliers 0 and powers of two from 1/64 to 4.
These are mathematical certificates, not deployable weights.

Use concavity of negative absolute error. At any mixture the supporting
plane upper-bounds the objective at all other mixtures. Its maximum on
a simplex occurs at a vertex. Start at keep and take 128 conditional
gradient steps toward the best supporting vertex with step 2/(t+2),
t starting at 0. Keep the smallest bound and largest evaluated value.
Tighten it with a nonnegative normalized combination of visited
supporting planes. A packing linear program proposes weights. Normalize
the weights and directly check the combined plane at every vertex,
so the bound does not require solver optimality. Add up to 32 trial
mixtures from normalized dual weights to refine the supporting planes. This addition follows
a synthetic kink example with a loose single-plane bound, before the
registration and any June evaluation. Check that every discrete option
lies below the bound. If strictly
negative beyond 1e-7 the group target is impossible in this class.
A nonnegative upper bound is inconclusive. This sample calculation
cannot establish generalization or rule out player-dependent rules.

## Reproduction

~~~powershell
$d = 'research/experiments/E424-lift-stages'
node --test "$d/study.test.mjs"
& "$d/replay.ps1" -Revision <registration-commit>
~~~

Two independent clean exports on one logical CPU. Estimate 1–3 minutes
each, 15 minute limit, 6 GiB Node heap and 4 MiB output. Interrupt and
restart from the pinned revision. E424_CACHE, E424_DECISIONS and
E424_LIFTS may point to identical E415, E418 and E423 caches. No
production changes.
