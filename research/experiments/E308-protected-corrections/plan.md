# E308 · How much can a protected correction achieve?

2026-12-30. Research on existing local main, no isolated research
checkout or branch available. No changes to production, new sources,
new searches, outreach or collection. [E303](../E303-beginner-evidence/RESULT.md)
and [E304](../E304-under-800/RESULT.md) found that replacing the
published Moves only estimate with E284 increased error for many
already underestimated players. [E296](../E296-protect-strength/RESULT.md)
tested a separate board guard on three-game E284 averages and
blocked all corrections. Test a different control and question.
Can comparing the two single-game predictions identify a safe
region for large disagreements? How much could rules of that
form ever achieve on this sample?

## Data and scope

Reuse the first game per [D017](../../datasets/D017-longer-history/README.md)
player, 2,215 below 2500 including 1,500 unstratified and just 57
below 800. Development only, same role as E297. No new test panels
or retuning on D018–D020. Rebuild E303's first-game calibration
summary on its original 1,500 players and require exact equality.
Reuse E298's cold single-thread 20,000-node observations at the
same histories for both engines. One score per engine and player.
Same starting rating bands, D017's original five disjoint folds,
no shared players or opponents. Lichess blitz pre-game rating is
the target. A comparison with similar-rated peers is a different
question. Never score a known rating against itself or modify
a peer score. Moves only also supplies the automatic fallback.
No use of rating, outcome, name, band or opponent metadata in
any application of the correction.

## Fixed candidate

Use raw published prediction S and forecast Q. In the clock-free
route Q is E284 without clocks. In the available-clock route use
the larger of E284 with and without clocks. Clock data can veto
a correction by reducing the evidence for overestimation.
Consider a cut of 150 only where gap G = S − Q is at least 150.
A calibration record blocks this action if its forecast is at most
Q + 50 and its gap is at least G − 50 and a cut on that record
would have been unsafe. The 50-point buffer is one display step
on each axis. Unsafe means S at or below target, rounded S at or
below rounded target, or increased absolute error from subtracting
150 on either scale. Round and clip with the shipped display
function. A crossing can still help. Preserve all those counts.
If none blocks it, apply the full 150. No change otherwise.
Each application uses only blockers in the other four folds.
Fail closed with no calibration records. Test both independent
routes and builds. Inspect any cross-engine change of action.
This heuristic cannot guarantee protection outside calibration.

## A bound, separate from the candidate

For a fixed engine and route consider all decision rules using
only Q and G that are monotone in this sense. If a case receives
any cut, so must every case with no higher Q and no smaller G.
Assume each reduction is at most 150. Do not require the minimum
gap or buffer for the bound. If a protected case (raw S at or
below target) dominates a case in that order, no such rule can
reduce it while protecting all raw underestimates in this sample.
Otherwise even an oracle can improve absolute error by at most
min(150, max(0, S − target)). Average these upper limits. Compare
with the same optimistic bound using just G, and with an individual
oracle unrestricted by ordering. These are sample bounds with
full label access. They are never predictions or selectable
candidates. Do not generalize to other model families or populations.

## Decision and verification

For each build require no harmful cuts on either raw or displayed
starting values, at least 30 actual cuts in each route, no overall
or unstratified MAE regression, no increase above 5 in any starting
band, and at least 20 points of mean absolute error improvement
below 800 with available clocks, positive without clocks. Report
descriptive subgroup effects, counts, crossings, errors ≥300,
and whether the upper bound alone precludes the desired gain.
No statistical claims from cross-fitted folds with shared training.
Only a pass would justify a new independent test. Failure cannot
justify relaxing the protection condition or selecting a threshold
from prior test sets. No automatic release.

Freeze before scoring. Synthetic tests include exhaustive tiny
action sets for the bound and held-out label independence. Budget
about 5–8 minutes per run including guarded reconstruction, under
1 MiB retained aggregates, about 1 GiB for a separate clean export.
Repeat with identical inputs and exact hashes. Store receipts in
separate output directories, no player records committed.
