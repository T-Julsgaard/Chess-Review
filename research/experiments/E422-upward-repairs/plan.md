# E422 · Who can an upward adjustment repair?

2027-01-02. Development diagnostic. [E421](../E421-underestimate-risk/RESULT.md)
predicted when the E414 rank forecast was already low. Subtracting
that probability from E418 benefit missed the beginner targets.
Before fitting another policy, test whether restoring estimates after
the E418 decision can meet the targets on the same people.

## Admission

Use the verified E281 D001 D002 training gate. Reproduce E415 from
its registered June cache through E416 admission. Check both E418 and
E421 records, code, dataset and forecast identities, held cache hashes
and exact alignment. Require the complete E418 and E421 reports from
held predictions including the E420 checks on the adjusted scores.
Only the 10,000 general D025 June fit histories. No test panel, new
features, fitting, searches or production work.

## Bounds

Use plain and timed E418 weighted predictions separately. Primary is
timed. B averages E315 forecasts. R is E414 rank and S is the E418
decision to retain R or use the lower E321 estimate H. Target y is
the exact rating before game three. For every person compare these
upward actions, each capped at 50 points, 100 points or unrestricted.

* Restore switched players up to R. Everyone else stays at R.
* Lift only unswitched players toward B if higher. Keep H unchanged
  on the original switches. This is a negative control for individual
  repairs, even if it helps a group mean.
* Allow anyone to rise to the larger of B and R.

In each case give a clairvoyant policy any value between S and the
capped upper endpoint. Clip y into the interval. This one answer
minimizes absolute error both raw and rounded to 50. It also avoids
every protectable further reduction from a baseline at or below y
and from a rounded tie. Verify the same counts at the upper endpoint.
Report unavoidable further reductions relative to both B and R.
Assess the joint feasibility of all average and individual conditions
on one vector of answers. These are optimistic limits. Label use is
restricted to evaluation. An attainable ceiling with known labels
does not establish that a predictive rule exists.

For each intermediate band and reference identify people with worse
error at S, any improvement for them, full recovery, remaining excess
error and newly harmed players. Split gains into repairs versus gains
elsewhere. For R also report a lower bound on actions to recover the
band mean by summing the largest possible individual gains first.
This lower bound alone does not guarantee simultaneous protection.

## Available decisions

Scan every common threshold on E421 held risk, highest first including
ties. Among original switches alone restore up to R, using the same
three caps. Compare score-only and full risk. Report the most further
cuts versus R eliminated subject to both beginner targets and E418's
other average requirements versus B, and count policies also keeping
both intermediate means relative to R. Track residual harm to original
players. Use both raw and rounded results together. Do not select or
fit a cutoff for deployment.

Keep E418 criteria including retention of half the positive H gain
over B in both beginner bands, no decline in either intermediate band
or 1800–1999, under 2000 and overall versus B. Require no intermediate
mean decline versus R, no further raw or displayed reductions of
already-low or equal B or R estimates, no cuts from rounded ties and
at least 100 players per band for safety. Report support separately
from mathematical feasibility. Sample-only bounds, no inference to
unseen players.

## Reproduction

~~~powershell
$d = 'research/experiments/E422-upward-repairs'
node --test "$d/study.test.mjs"
& "$d/replay.ps1" -Revision <registration-commit>
~~~

Two independent clean exports on one logical CPU. Estimate 1–3 minutes
each, limit 15 minutes, 6 GiB Node heap and 4 MiB output. Interrupt
and restart from the pinned revision. E422_CACHE, E422_DECISIONS and
E422_RISK can provide the identical E415, E418 and E421 caches.
