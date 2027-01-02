# E420 · Limits of a more selective history switch

2027-01-02. June diagnostic. Can we retain the beginner gains
without giving back the intermediate gains of rank alone by changing
only how aggressively we act on the [E418 score](../E418-switch-benefit/RESULT.md)?

## Admission

Use the verified E281 D001 D002 training gate. Recreate E415 through
E416 admission with its original cache. Verify both E418 records, code,
compressed and decoded hashes, exact alignment of every forecast and
target and the entire E418 result from cached decisions. Only the
10,000 general D025 June histories. No test panel, supplements, fitting,
new features or engine work. Keep all four registered arms separate.
Primary analysis uses the weighted timed arm. Include every opportunity,
even negative benefit scores, to cover every threshold. No serving
rule will be selected on these outcomes.

## Cutoffs

B averages E315 forecasts. R is E414 individual rank. H is the E321
plain history estimate. Compare against exact rating before game three.
Take H instead of R for any prefix ordered by descending benefit score,
including empty and full prefixes. Treat equal scores as one block.
Reproduce the original positive-only rule. For each prefix measure
display and raw gains vs B. Require positive beginner gain and at
least half of H's positive gain over B in each beginner band and no
loss to B in both intermediate bands, 1800–1999, under 2000 and overall.
Then check both intermediate bands against R as well. Count further
reductions of R at or below target among intermediates, with separate
rounded ties. Report the first prefix meeting the beginner targets,
least intermediate cuts, and best 800–999 gain with both intermediate
means preserved versus R, even if other groups fail. No individual
safety claim can follow from averages or from protection versus R
alone. Inherited harm versus B remains a release blocker.

## Gradual weighting

Allow a common arbitrary nondecreasing function of the score choosing
fraction f in [0,1] of the move from R to H. No cut where E418 has
no opportunity. For each beginner, grant the best attainable answer
independently, even if these choices conflict. At a cost of at most k
further cuts among intermediates with R at or below the exact rating,
f cannot exceed the (k+1)th smallest safe fraction among those at a
higher or equal score. For raw protection that fraction is zero.
For 50-point displays it is (R − display(R) + 25) / (R − H) with
half-up rounding. Use 1 for an absent constraint. Favor the model
at numerical boundaries. Count rounded ties separately in the cutoff
analysis and omit them as a separate restriction here. Compute upper
bounds with zero cuts and binary search for a lower bound on cuts
needed to retain both beginner targets on each scale.

Also test the weaker raw **mean** condition even when individual
cuts are allowed. For each beginner band add a nonnegative multiple
of the mean gain vs R in either intermediate band or their pooled
population. If those intermediate gains cannot be negative, the
weighted sum upper-bounds beginner gain. Add the beginner gain of R
over B. Use multipliers 0 and powers of two from 1/16 through 16.
Absolute-error improvement as a function of f is concave. Integrate
an upper step approximation to its derivative over 512 equal bins,
using the favorable slope at a kink. In each bin separately allow
the best prefix including empty. Dropping consistency across bins
only inflates this upper bound. Report the smallest bound and its
witness. A bound strictly below target rules out this family on this
sample. A bound above target cannot demonstrate feasibility.
This is a deterministic constraint audit, with no sampling inference
or relaxation of earlier safety and support requirements.

## Reproduction

~~~powershell
$d = 'research/experiments/E420-switch-limits'
node --test "$d/study.test.mjs"
& "$d/replay.ps1" -Revision <registration-commit>
~~~

Two separate exports on one logical CPU. Estimate 1–3 minutes each
with a 15 minute limit, 6 GiB heap and 4 MiB output budget. Interrupt
and restart from the pinned revision. E420_CACHE and E420_DECISIONS
can supply identical E415 and E418 held caches. No production changes.
