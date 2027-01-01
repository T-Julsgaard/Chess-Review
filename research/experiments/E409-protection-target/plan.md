# E409 · Predict low estimates separately from overshoots

2027-01-02. Register before training. June development only.
[E336](../E336-direction-risk/RESULT.md) targeted low estimates on
clock-free histories. [E404](../E404-pace-risk/RESULT.md) added pace
but predicted worsening after a full drop. [E406](../E406-pace-limits/RESULT.md)
and [E407](../E407-pace-support/RESULT.md) ruled out useful cutoffs
on that ordering with even modest support. Ask whether changing the
training target improves discrimination and whether any combination
of the two warnings could keep the beginner gains.

## Frozen inputs

Use the verified E281 source with D001 D002 training permission,
D025 June fit only. Reproduce E400 and E404, the timing cache,
input, fit and held prediction hashes. Use E405's solver code only.
Never load July data, results or coefficients. Use all 10,000 general
players with their third pregame rating y. B averages three E315
estimates. H is E321 plain. D rounds to 50 clipped to 0–5000.
Preserve B on missing clocks or D(H) ≥ D(B). Keep the 4,207
supported eligible players and E404 whole-cell held folds.

## Separate warnings

Replicate the E404 pace risk of worsening the absolute displayed
error after a full change to H. Fit the same standardized ridge
regression targeting D(B) ≤ D(y), exactly the union of low raw B,
low displayed B and rounded ties. Fit this second warning both with
and without the 12 pace inputs. Require raw linear scores to reproduce
the held E404 probabilities after clipping to [0,1]. Confirm that
any protected display must be at least as accurate as D(H).
Tabulate protected, unprotected overshoots, neutral and helped cases.

Compare matched ordering of protected against unprotected eligible
people within equal D(B), D(H) and time control. Use paired E404
resampling of whole cells within folds, 5,000 draws and seed 404.
Primary check uses clipped scores for the two direct fits. Require
positive lower 95% limits both for Brier reduction and ordering
improvement from adding pace. For changing the target compare
ordering against the full-drop warning with pace, requiring a
positive lower limit too. Brier against that proxy is descriptive
because the outcomes differ. Require at least 100 disjoint pairs
in at least 30 informative cells. Close-pair sensitivity restricts
both raw differences to at most ten points. No refitting on held
players, timing-based production change or use of ratings as inputs.

## Adjustment and upper bounds

Fixed rule: keep B if the direct pace risk exceeds 5%. Otherwise
use H when the pace full-drop risk is also at most 5%, or stop at
max(H,B−50) for other cases. Report both scales against exact y
including fallback, requiring half the positive H gain and a positive
gain for both beginner groups. No loss at 1000–1399, 1400–1799,
1800–1999, under 2000 or overall. No further cuts at or below target
or lowered rounded ties. Any required band below 75 people leaves
safety unresolved. No tuning or promotion.

For diagnosis allow any common decision rule that accepts everyone
with equally low or lower predicted risks in every coordinate when
it accepts someone. Require visible cuts on acceptance, between H
and B. Use unclipped scores, making more distinctions possible.
Examine the direct pace score alone, the pair of pace warnings, then
the pair plus the clock-free direct score. Repeat separately per
held fold, and per held fold and B display as more flexible bounds.
No matched singleton thresholds by both displays and control.

If a protected player has no greater risks in the same stratum,
accepting the query forces a protected cut. All other queries can
be admitted together since they form a downward closed set.
Assign the E407 ideal max(H,y) with hindsight to every such query.
This gives simultaneous maximum raw and displayed gains at zero
protected cuts. Check against exhaustive small downward closed
subsets. Also sum the best possible gain available at up to k
individually forced protected people per accepted row. The minimum
k that can reach both beginner requirements on both scales is a
lower bound on total protected cuts, not an achievable rate.
Compute this by sorting by blocker count and accumulating each
player's optimistic benefit, retaining whole count ties. Ignore
harm to protected players for this bound. Never infer feasibility
from passing a necessary condition.

## Verification

~~~powershell
$d = 'research/experiments/E409-protection-target'
node --test "$d/study.test.mjs"
& "$d/replay.ps1" -Revision (git rev-parse HEAD)
~~~

Run two sequential clean exports, one logical CPU and 6 GiB Node
heap, expected 1–3 minutes each, maximum 15 minutes each. Interrupt
by stopping the command. Rerun both from the frozen revision. Set
E409_CACHE to an alternate verified E404 pace.json.gz if necessary.
Require matching receipts, inputs, fits, predictions and result
hashes. Retain aggregate evidence under 8 MiB.
