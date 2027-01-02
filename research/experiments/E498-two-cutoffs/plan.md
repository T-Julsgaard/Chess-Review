# E498 · Can two independent step thresholds preserve both groups?

2027-01-02 · D025 June fit · diagnostic only

[E420](../E420-switch-limits/RESULT.md) concerned a single score for
the entire switch. The [E497](../E497-joint-steps/RESULT.md) model
makes successive decisions from the higher of B and R toward R
and then from R toward H. Exhaust all pairs of common thresholds
for these two fitted scores before changing weights. Do not select
thresholds or re-estimate performance from this search.

## Inputs and actions

Rebuild E493 and E497 primary step scores, timed first and plain
second, with E489 nested exclusions and plain fallback. Require
the same frozen feature and forecast hashes and individual
predictions at thresholds zero. Use the same 10,000 general June
histories. B averages the three E315 forecasts, R is E414 rank,
H is E321 history. Freeze every eligibility rule, raw endpoint,
interpolation and training weight. Permit a different threshold
for the earlier and later stages. Each is common to every player
in the arm. Every prefix must score strictly above its threshold.
Higher thresholds therefore cannot reduce any estimate. No new
features, searches, calibration or July use.

## Exhaustive comparison

Represent each possible step by its minimum score so far in that
stage. A step below R also needs acceptance of all its earlier
steps from B to R. Start from the higher of B and R. Sweep first
scores from highest to lowest, admitting equal scores as a unit.
Maintain second-stage increments indexed by the second prefix
minimum and sum in descending order for each first-stage cutoff.
Include rejecting all or accepting all steps in either stage.
Count distinct threshold cells, not distinct forecasts. Check
against direct enumeration on synthetic fixtures, including ties,
and direct reconstruction at the original zero cutoffs.

Score displayed and raw absolute error relative to exact rating
before game three. Require the existing beginner targets versus
B and no loss against R at 1000–1399 and 1400–1799 on both scales.
Check separately for any further reductions from either B or R
at or below target, including rounded ties. Count each affected
player once. For simultaneous mean comparisons allow at most
1e-7 points of numerical slack on the total sum per group.
Report how many cells satisfy the beginner, intermediate and joint
mean requirements, and how many also satisfy individual protection.
Report smallest individual violation count when the beginner means
pass, and when all four means pass. Bound how much gain at 800–999
can survive both intermediate means and, separately, individual
protection. No thresholds are proposed. Use full-precision values
for raw and integer 50-point displays. The gates are necessary only.
The other E418 gates and required support of 100 per group remain.

## Replay

Run ./research/experiments/E498-two-cutoffs/replay.ps1 -Revision
with frozen hash, E281_SOURCE and ignored E415 and E489 paired caches.
One logical CPU, 6 GiB heap, target three minutes per export, 15-minute
limit. Exhaustive scan uses linear memory in the number of steps.
Require identical receipts, normalized records and results in two
clean exports. Restart from saved inputs. Track aggregate JSON under
4 MiB. No model or production promotion.
