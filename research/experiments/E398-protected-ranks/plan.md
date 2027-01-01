# E398 · How much can a strict rank guard really protect?

2027-01-01. Development diagnosis. Commit before opening estimates.
No new model fitting, engine searches or runtime changes.

[E336](../E336-direction-risk/RESULT.md) learned risk for changes
from a three-game average. [E396](../E396-history-cap/RESULT.md)
studied changes to the current single-game Moves only score S in
game three. Previous scores from the same model can share errors.
Here rank those changes by the gap between S and an independently
trained history forecast. The goal is to protect low or tied
estimates before changing any numbers, and quantify what that
protection costs.

## Sample and eligibility

Reuse E396's guarded June fit stage, including the D001 D002 training
preflight, all input checks, E383 first-game parity, all three E315
reconstructions, current SF19 scores and E321 history evidence. Match
the paired E396 training receipt, projections and full aggregate.
Use E321 plain H unchanged, trained before this sample, as an input.
H was trained to estimate the beginning of a triple, never given
this player's actual rating. The exact rating y before **game three**
is the evaluation target. Exclude calibration and test outcomes.

Use the 10,000 general D025 triples. Break down by game-three rating
as in E396. Report both targeted samples by initial band separately.
They never influence ranks in general players. Keep the 50-point
display D with clipping, and report raw values as well.

C = min(S, max(B1,B2,B3)), with B the E315 direct scores. Use the same
action for every comparison, a full move from S to C when D(C) < D(S).
No invisible edits. Restrict to full ordered same-player histories
at a single clock and compatible SF19 evidence. Missing inputs must
keep S. An actual library is not guaranteed to have those inputs.
This is a hypothetical postgame strength adjustment, not game quality.

## Fixed scores and exact held ranks

Larger gaps indicate a stronger reason to lower S. Primary is S−H.
Controls use S−B3 and S−max(B1,B2,B3). The first control uses only
the last game for ordering but shares the same history-based action.
No thresholds are estimated by looking for the best retained gain.

A protected opportunity has a visible action with D(S) ≤ D(y).
For such actions the event includes every S ≤ y and D(S) ≤ y, and
ties to D(y). Hold out each whole general player in turn. Use only
other protected opportunities as the reference for that player.
Apply the action only when the score strictly exceeds the largest
reference score. Reject ties, empty calibration or missing history.
Use all general protected opportunities as reference for each
supplementary player. Account information of the held player is
only used for evaluation. Implement by tracking the top two scores
with multiplicity. Confirm this matches direct exclusion in tests.

For n protected opportunities, at most one has a uniquely highest
score. Thus on this leave-one-out diagnostic at most 1/n of protected
opportunities can be lowered, by construction. A comparable rank
argument for an additional protected case requires exchangeability
with the reference cases and a fixed score. The observed selection
criteria and prior examination do not establish this in deployment.
This identity places no comparable limit on the proportion of cuts
that lower a protected player or worsen error by crossing the target.
Count all these separately. Report undefined proportions with zero
denominator. Summarize score ordering of unprotected vs protected
visible actions by pairwise concordance with half credit for ties.
The unprotected group can still contain harmful overshoots.

## Necessary cost of preserving the gains

For each fixed ordering, group equal scores and go from high to low.
At each complete group accumulate raw and displayed gains in both
beginner bands and the count of protected opportunities that the
full actions would lower. Require positive gain and at least half the
positive B3 gain over S on each scale in each beginner band as in
E396. Report the **fewest** protected people lowered by any strict
upper tail of this score satisfying all four gain requirements.
Return null if no prefix qualifies. Include the maximum positive
gains available before the first protected group. Do not retain or
use the corresponding threshold. This hindsight calculation ignores
all other checks and is a necessary cost for full cap actions only.
It cannot rule out partial changes or new features. Separately,
group rows by neither, only one or both risk types, using literal
display error as well as account-grid ties.

The held primary must meet the same beginner requirements, avoid
any increase in average error at 1000–1399, 1400–1799, 1800–1999,
below 2000 and overall on both scales, and never lower a protected
estimate in general or supplementary players. Fewer than 75 general
players in any required band leaves safety unresolved. No adaptation,
promotion or independent confirmation from this exposed sample.

## Verification

~~~powershell
$d = 'research/experiments/E398-protected-ranks'
node --test --test-concurrency=1 "$d/study.test.mjs"
& "$d/replay.ps1" -Revision (git rev-parse HEAD)
~~~

Two independent clean exports, one logical CPU and 6 GiB Node heap.
Expected 1–3 minutes per stage, hard stop 15 minutes. Interrupt
and restart both short exports at the fixed revision. Check exact
input, source, permission, projection and result hashes. Final
evidence under 8 MiB per pass. No individual row outputs.
