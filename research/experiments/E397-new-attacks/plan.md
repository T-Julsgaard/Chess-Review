# E397 · Responding to new attacks

2027-01-01. Development diagnostic. Freeze before computing any new
measure. No fitting, engine searches, outreach or changes to the app.

[E321](../E321-sf19-histories/mistakes.mjs) checked avoidable
exposure on expensive decisions. [E346](../E346-choice-habits/choices.md)
described legal alternatives and geometric danger. Here we connect
**one particular opponent move** to the player's immediate response
and track the same attacker and target. Does this give information
beyond the three gaps in [E396](../E396-history-cap/RESULT.md)?

## Admission

Use the E396 D025 June fit guard unchanged. Require D001 D002 training
permission on the pinned E281 source. Match all five archived inputs,
all three forecasts, E396 score projection and aggregate on the same
10,000 general histories and two supplements (76 and 369). No reuse
of individual unguarded predictions. No calibration or test scoring.
Reconstruct both sides using pinned Chess. Verify all plies and both
players' nonforced counts. Never use opponent rating, outcome, future
moves or move clocks in the proposed input. Use each player's third
pregame rating for scoring and band membership in the natural group.

## What counts

Only legal standard chess from its initial position. On each nonforced
response after an opposing pawn, knight, bishop or rook moved without
promotion, list the stationary pieces of the responding player that
the moved piece directly attacks now but did not attack geometrically
from its source before moving. Exclude kings and require at least two
points of material difference (pawn 1, knight or bishop 3, rook 5,
queen 9). Detect only the moved piece. Do not assign discoveries by
another piece to it. Include replies in check, checks, captures and
counterattacks. A geometric attack is not necessarily a legal threat.

For each attacked target, require at least one legal response leaving
no immediate legal capture of that same piece on that square by that
attacker. A move of the target or removal of the attacker qualifies.
At most one opportunity per response, independent of how many targets
are attacked. Record if the actual reply leaves **any** such capture
legally available. Use a stricter unresolved event as the input.

* From victim value subtract the full value of the attacking piece
  as potential recapture credit, plus all material won immediately
  by the response including promotion gain. Require at least two
  points left. Ignore possible extra gain from a promoting attacker.
* At least one such capture must leave no immediate mate in one for
  the responding player. Check the actual board after the hypothetical
  capture. No continuation of the recorded game is consulted.

A legal alternative need only stop that particular capture. It may
lose differently. Compensation, forks, pins on the first diagram,
tactical sacrifices and unknown intent prohibit calling any event
an error. Historical responses and opponent quality may be correlated.

## Locked comparisons

Strength only. Reuse E396's raw cap C and all its protections. The
proposal permits C only after one or more unresolved events in the
focal player's three games. Otherwise retain S. Compare identical
diagnostics with a requirement of any opportunity and separately
one or more **opponent** unresolved events. The latter is a diagnostic
of environment and close matchmaking, never a deployment candidate.
No cross-account inference. Report events, at-risk players, mean
errors, cuts, harm and further cuts. Preserve general and supplement
denominators separately. Compare the gated policy with both S and C.
A zero count without an opportunity does not certify awareness.

Apply E396's positive half-gain requirements on both scales in both
beginner bands, average protections in the middle bands, 1800–1999,
below 2000 and overall, no further decreases at or below target or
ties on the protected display anywhere, and the same 75-player
minimum. A failed gate cannot be overridden by aggregate improvement.

## Can any more gradual use of the count recover the lost benefit?

Keep E396's relaxed bound with raw S and three margins. Add one
further coordinate, the **number** of unresolved events, as a
nondecreasing input to the raw reduction. A blocking row now also
needs at least as many unresolved events. Compare its updated upper
bound with the exact original, the opportunity-count control and
opponent-count control. Validate row and band nesting. Hindsight
may choose any estimate from C to S for every unblocked row and
ignore other constraints. This calculation does not require the
binary policy and does not give a feasible predictor. Stop if the
optimistic ceiling is too low. Do not select the better control
or tune a threshold on this sample.

## Verification

~~~powershell
$d = 'research/experiments/E397-new-attacks'
node --test --test-concurrency=1 "$d/study.test.mjs"
& "$d/replay.ps1" -Revision (git rev-parse HEAD)
~~~

Two separate clean exports. One logical CPU and 6 GiB Node heap.
Pilot 36 games with an independent square-by-square attack check,
stop at any difference, and project time before proceeding. Allow
up to 30 minutes per pass with expected duration 1–5 minutes.
Pause by interrupting and resume at the same revision using the
printed run ID and `-Resume`. Recheck completed stages and restart
incomplete ones in a fresh export. Require identical receipts,
inputs, event, result and scientific hashes. Under 8 MiB final
evidence per pass, no player-level artifacts.
