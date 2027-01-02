# E416 · Can agreement with the history forecast supply safe reductions?

2027-01-02. Register before measurement. June development only.
[E415](../E415-direction-costs/RESULT.md) found that even the best
possible choice between B and the two E414 individual scores cannot
retain half of H's beginner gains. Adding the E321 plain history
forecast H supplies enough numerical range. Test a direct agreement
rule and examine a class of monotone combinations. [E409](../E409-protection-target/RESULT.md)
ordered warnings of harm. Here the coordinates are predicted levels
of strength and the restriction applies to the actual output score.

## Inputs and actions

Use D001 D002 training permission through verified E281. Require
the two E415 June runs, registered D025 inputs and both hashes of
their agreed held forecast cache. Reproduce the full E415 result
from this cache and E414 training aggregate before proceeding.
All 10,000 general June histories, same game-three target y, bands,
B, plain, pace, H and exact and displayed error as E415. No other
sample or engine access. Test a clock-free rule using B, H and
E414 plain, then add E414 pace (plain fallback). When every other
raw score is strictly above B or every one is strictly below B,
take H. Otherwise retain B. Compare to the separate E414 forecasts
and the E415 gain requirements. No training or parameters chosen
from the results. Report gross harm and individual losses separately.

## Class bound

For each set of three and four raw forecasts, suppose the combined
output is between their smallest and largest and nondecreasing in
each coordinate. This includes fixed convex weights, medians and
other order-preserving choices. Agreement itself can violate this
assumption. The check applies separately from the agreement rule.
Allow arbitrary precision. No dependence on identifiers, fold, y or
other game features. D rounds to nearest 50 clipped to 0–5000.

If another row p has all forecasts ≤ those of row r, monotonicity
requires output(r) ≥ output(p), including equal inputs. First impose
only that displayed estimates starting at or below exact y may not
be lowered. Thus a protected p forces D(output(r)) ≥ D(B(p)).
At allowance k violations across the whole population the (k+1)th
largest such floor is still necessary. Always keep the minimum and
maximum of the forecasts as bounds. For each row let an oracle
choose the closest display to y inside the resulting interval.
This ignores dependence between choices, so gives an optimistic
upper bound on gains. Find the first k at which the two beginner
targets separately become reachable in the relaxation. Use binary
search on the nonnegative integer count. A positive k is a lower
bound on total violations, never an achievable rate. Zero does not
prove feasibility. If even unrestricted choices fail, report null.

Repeat with raw scores, protecting B ≤ y and using the unrounded
floors. Both checks deliberately ignore other safety requirements.
Compare the zero-violation bound with E415 unrestricted capacities.
Verify these necessary conditions by exhaustive monotone policies
on tiny synthetic grids. Test ties, incomparable rows and the effect
of an extra coordinate with no range change. Assert all floors stay
at or below the corresponding B since B is itself a coordinate.

## Decision and replay

Keep the E415 half-gain conditions on both scales, no average loss
at 1000–1399, 1400–1799, 1800–1999, under 2000 or overall, no
further cuts at or below y, no lowered rounded ties and at least 100
people per band for confirmation. No selection, no production change.

~~~powershell
$d = 'research/experiments/E416-four-forecasts'
node --test "$d/study.test.mjs"
& "$d/replay.ps1" -Revision (git rev-parse HEAD)
~~~

Run two sequential clean exports on one logical CPU and 6 GiB Node
heap. Expected 1–2 minutes each, limit 15 minutes each. Interrupt
to stop and restart from the pinned revision. E416_CACHE accepts
the byte-identical E415 held.json.gz from either independent run.
Match receipts, code, sources, inputs, and results. Target under
4 MiB aggregate evidence.
