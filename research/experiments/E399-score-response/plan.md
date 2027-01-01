# E399 · Can strength estimates stay responsive and protect low scores?

2027-01-01. Development only, frozen before measurement.
[E398](../E398-protected-ranks/RESULT.md) found that a history forecast
was more useful for ranking than the individual E315 forecasts. Its
fixed threshold and full correction either missed the beginner targets
or lowered protected estimates. Test a different intervention and
determine which constraints make the targets attainable or impossible.

## Question

Use the current SF19 Moves only estimate S on game three and E321
plain history H, a previously fitted forecast using three games.
Lowering an excessive S to a limit based on H could make S appear
stuck. Require the corrected score T to increase by 0.5 to 1 point
per additional S point when H is held constant. Require T to be
nondecreasing in H for fixed S, and T ≤ S. This is a restriction
on strength estimates. H also depends on game three. Improving a
chess move can change both inputs, and rounding can still tie.
No claim of move-level monotonicity or performance recognition.

## Population and targets

Replay E398 on D025 June fit only under D001 D002 training
permission on the pinned E281 source. Match E396 and E398 evidence,
all estimates, paired receipts and results. Use the same 10,000
general histories, 76 and 369 supplements, bands and pregame-three
rating y as E398. Use the unrounded target even for display error.
E315 direct on game three defines the beginner gain requirements
only. It does not determine the size or eligibility of the new cut.
No game identities, opponent ratings or account scores enter the
mapping when applied to a held player. A missing compatible history
must keep S. Availability in user libraries is unknown.

## Exact protection and responsiveness

D denotes the 50-point grid clipped to 0–5000, half up. At each
general example j the protections imply a minimum raw value F_j.

* If S_j ≤ y_j, any decrease is forbidden, so F_j = S_j.
* Otherwise, if 0 < D(S_j) ≤ D(y_j), a displayed decrease is
  forbidden. F_j = D(S_j) − 25 is the lowest raw score preserving
  the display. This also covers D(S_j) ≤ y_j by monotonicity.
* Other rows supply no floor. At display zero there is no smaller
  display. Use no implicit raw cap or rounding before the adjustment.

For any query (s,h), take each reference with H_j ≤ h. Monotonicity
in h allows its floor to propagate to this h. For s ≥ S_j the
minimum response a requires T(s,h) ≥ F_j + a(s−S_j). For s < S_j
the maximum response b gives T(s,h) ≥ F_j + b(s−S_j). Without an
upper response restriction, omit that reference when s < S_j.
Use the maximum over applicable floors, or negative infinity for
none. Arithmetic at exact ties must preserve the reference value.
The maximum is a necessary lower bound even for a nonlinear rule.

For the bounded cases each propagated function has slope between
a and b, is at most s, and remains applicable as h increases. The
maximum therefore obeys the same conditions. The unbounded case
permits an upward jump when s reaches S_j. A feasible finite
prediction also includes a base value, the maximum of the bound
and s − (1−a)max(0,s−h). This leaves S unchanged when H is higher
and limits cuts otherwise. Preserve S if there is no reference
sample. A fixed reference sample with no applicable floor still
has the base prediction.

Use three prespecified response families.

| Family | Minimum a | Maximum b | Purpose |
|---|---:|---:|---|
| Responsive | 0.5 | 1 | Primary. Retain at least half the response without amplification |
| Flat allowed | 0 | 1 | Permit a plateau |
| Order only | 0 | None | Permit any monotone down-only mapping including steep changes |

## Two distinct evaluations

1. **Feasibility.** Include all general reference players. For each
   general player let hindsight choose any value between the propagated
   floor and S, ignoring the base prediction and constraints between
   those choices. Clamp y to that interval for raw error, D(y) to
   the displayed interval for grid error. This gives an optimistic
   upper bound on the improvement for that band and scale. Do not
   claim that the choices can coexist. Repeat with the base included
   and with only the base for attribution. Check that relaxing the
   slope restrictions never reduces the available gain. If even the
   floor-only ceiling fails a required gain, no rule in that family
   meets all checks on this sample. No new threshold fitting.
2. **Held predictions.** Apply the finite prediction using all *other*
   general players for each general player, and all general players for
   each supplement. Exclude only the current player, keeping other
   tied observations. Recompute every raw and displayed E396 metric.
   Report further cuts, rounded-account ties lowered, overshoots, large
   errors, changes, improvements and average errors. Compare to S,
   including people left unchanged. Never call the in-sample envelope
   a held prediction. These players are exposed development evidence.

Require at least half the positive direct gain over S and positive
gains for each beginner group on both scales. Require no mean loss
in 1000–1399, 1400–1799, 1800–1999, below 2000 and overall, no
further cuts at or below target on either scale, no rounded tie
lowered and protection of supplements. A required band below 75
general players leaves safety unresolved. No individual guarantee or
promotion. No change to Peers, accuracy, saved reviews or the engine.

## Verification

~~~powershell
$d = 'research/experiments/E399-score-response'
node --test --test-concurrency=1 "$d/study.test.mjs"
& "$d/replay.ps1" -Revision (git rev-parse HEAD)
~~~

Run two sequential independent exports of the frozen revision at
one logical CPU and 6 GiB Node heap. Allow 15 minutes each, expected
1–3 minutes. Interrupt by stopping the command. Rerun both short
exports at the same revision. Require identical scientific records,
receipt, projection and result hashes. Independently validate floors
using sorted cumulative maxima on synthetic inputs and the first
36 players. No per-player artifacts. Under 8 MiB final evidence.
