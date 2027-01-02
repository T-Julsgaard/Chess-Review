# E510 · Mistakes when escaping check

2027-01-02. D025 June fit. Freeze before measurement.

[E509](../E509-opening-consistency/RESULT.md) found no reliable benefit
from repeating opening moves. [E432](../E432-material-defense/plan.md)
excluded positions in check. A response to check restricts what can
be played. Does choosing a reply that permits an immediate loss
help identify safe rating reductions beyond overall errors?

## Admission

Use the D001 D002 train gate and E509 verification through E503's
nested safety forecasts, ordered D025 fit triples and enrollment hash.
For the union of timed and plain first-step opportunities (3,519 and
3,566 players), check E325 registered SF19 Lite 20,000-node history
scores as in E495. Replay legal moves, counts, best choices and E311
quality against the frozen feature archive. Keep exact rating before
game three for scoring only in this comparison. No July or August
games, searches, downloads, tuning, new models or runtime changes.

## Event

Count nonforced focal decisions and costly errors on all moves.
Use E495's joint loss threshold 0.10 on engine expected points
and the 0.5 slope curve with tolerance 1e-12. For each nonforced
response to check, enumerate all legal replies. Apply E431 exposure
with strict=false. An exposed move permits immediate mate or a
nonpawn capture worth at least three net points after credit for
the escape move and any same-square recapture, without a mating
answer to that capture. This is a shallow proxy. Require an
unexposed engine first choice and at least one exposed alternative.
Count opportunities, the exposed fraction among legal replies,
exposed choices and costly exposed choices. Compare against a
separate FEN replay on synthetic examples. No decision with only
one reply contributes.

## Assessment

Primary timed, secondary plain. First check a generous hindsight
ceiling for requiring a costly exposed choice, then separately
requiring any opportunity. Keep all other players at E414 R. Allow
each eligible person the best E499 downward depth from R toward H
independently on each scale, with no low start, rounded tie or
worsening on either scale. Reconcile R against E415 on all 10,000
general histories. Compare mean absolute error saved from B with
half the gain of H in each beginner band, both raw and displayed.
These are upper bounds for those requirements alone, never forecasts.
Report unfiltered ceilings as a check.

Independently pair players with at least one opportunity, one with
and one without a costly exposed choice. Require same clock support,
opportunity count, E503 safety score within 0.05, overall costly error
fraction within 0.03 and average exposed fraction within 0.20. Sort
by sum of absolute differences divided by those limits then general
ordinals, greedily accept without reuse. No labels or band in pairing.
In pairs with exactly one E503-safe first step, ask whether the player
making a costly exposed choice was the safe one. Report the E503
higher-probability comparator on those same pairs with ties half.
Use 5,000 paired resamples, seed 510, 95% percentile limits with
at least 50 discordant pairs. Require positive lower bounds over
chance and the comparator and at least 20 discordant pairs involving
a beginner before considering the feature in another model. A failed
ceiling separately rules out the corresponding mandatory filter.

Use replay.ps1 -Revision <frozen commit>. Two sequential exports with
one logical CPU, 6 GiB Node heap and a 45-minute cap each. Pilot the
first 36 selected histories, using the E495 projection with 600 s
allowance. Retain the compact per-game counters only in ignored run
directories, hash and compare them, receipts, results and normalized
records. Target 4 MiB output per pass.
