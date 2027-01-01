# E407 · Can matched timing thresholds protect raw and rounded estimates?

2027-01-02. Development diagnostic. Register before measurement.
[E406](../E406-pace-limits/RESULT.md) left one optimistic family
open. Allow a separate threshold for every pair of displayed
estimates and time control. Require full protection and compare a
hindsight upper bound with choices made without a person's own label.

## Reproduction and population

Repeat E406's guarded D025 June fit workflow and hashes, including
the E404 cache, E400, E404 and E406 results and exact held
predictions. Use both orderings. No July files, supplements, new
searches or downloads. Keep B as the fallback for all 10,000 general
players. Only the same 4,207 eligible supported histories can change.
Use the same third pregame rating y and the six E400 groups.

## Joint bound

D rounds to the clipped 50 grid. Require every selected player to
receive a visible drop from B to a value between H and B. Protect
B ≤ y, D(B) ≤ y and D(B) = D(y). Their union is exactly D(B) ≤ D(y).
For each matched group admit the longest prefix strictly below the
lowest risk of any protected person, including all if none are
protected. Exclude all equal scores at that boundary. No other safe
threshold can admit anyone outside this prefix.

An admitted person has D(y) < D(B) and D(H) < D(B) so max(H,y)
is below B on both scales. This is the nearest raw value to y.
Its display is max(D(H),D(y)), a nearest feasible displayed value.
Both errors weakly improve. Thus the same prefix and choices maximize
every group's total gain on both scales simultaneously. Verify
against enumerating shorter prefixes and all visible scores on
small grids. This proof assumes individual hindsight amounts,
a fixed ranking and full visibility of every action.

Compare gains against half of the positive B-to-H improvement in
both beginner groups on both scales. Report how much remains if
support requires at least one, or at least 20, other eligible people
in the same group. Separately require one protected reference with
at least one or at least 20 other eligible people. These are ceilings,
not proposals to use labels in deployment.

## Held guard

Predict for one person at a time. Use only other people from that
same group to define the threshold, keeping tied references. The
E404 ranking excluded the entire group at fitting. Require at least
one protected reference and at least one other eligible person in
the primary comparison. Require at least 20 other eligible people
in a separate sensitivity. With no support keep B. If strictly
below the minimum protected risk, choose H. Compare the same
guard with a reduction of at most 50 points. Do not select among
these rules.

Evaluate all players including unchanged cases. Report raw and
displayed gains, further cuts at or below target, reduced ties
on the rounded grid and worse errors. Require both positive beginner
gains and at least half the positive H gain, no losses in either
middle band, 1800–1999, below 2000 and overall, and zero further
cuts or lowered ties. Fewer than 75 people in a required band
leaves safety unresolved. These are development diagnostics only.
No claim of an independent test or change to production.

## Verification

~~~powershell
$d = 'research/experiments/E407-pace-support'
node --test "$d/study.test.mjs"
& "$d/replay.ps1" -Revision (git rev-parse HEAD)
~~~

Run two sequential clean exports, one logical CPU and 6 GiB Node
heap. Expected 1–3 minutes per export, 15 minutes each maximum.
Interrupt by stopping the command. Rerun both from the frozen
revision. Set E407_CACHE to an alternate verified E404 pace.json.gz
if needed. Match receipts, fit, prediction, aggregate and input
hashes. Retain only aggregate evidence under 8 MiB.
