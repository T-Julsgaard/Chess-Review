# E495 · Costly immediate recaptures in new partial reductions

2027-01-02 · D025 June fit, no evaluation or production use

[E494](../E494-step-reach/RESULT.md) found new partial cuts helped
76 of 78 timed players at 800–999 but hurt all 87 at 1400–1799.
Can costly recaptures identify the players for whom a new partial
reduction helps? [E432](../E432-material-defense/RESULT.md) measured
threat responses. Here the opponent has already captured and the
player has a choice about taking that piece back.

## Admission

Reconstruct E418 following E432 with D001 and D002 training
permission, June D025 ordered triples, the E410 clock cache and
the E489 paired forecast cache. Verify E493 proofs and its entire
prediction digest against E493 and E494. Check the original action
counts and outcomes by band. Include all 573 timed and 624 plain
new partial reductions. Reuse shared histories. No other cases
or fitted variants. Replay three complete legal games per player
with E315 observations, sparse SF19 Lite 20,000-node scores and
E311 quality checks. No new searches or downloads.

## Measure

Restrict to focal decisions with multiple legal moves immediately
after the opponent captured. Require a legal capture of the piece
now on the opponent's destination square and a legal nonrecapture.
Include promotions and a previous en passant capture by tracking
the capturer's current square. A recapture must take that piece.
An opportunity requires Stockfish's top move to be a nonrecapture.
Only count a played recapture as costly when it loses at least
0.10 expected points on both the engine scale and the fixed 0.5
slope curve used in E480, tolerance 1e-12. This is observable move
choice, with no inference about the player's intent or speed.

Pool counts over the three games. Higher costly recaptures per
opportunity should favor a helpful decrease. Keep no opportunities
separate. Report exposure and counts by true rating band, helpful,
harmful, tied and further reductions from an already-low R. Score
absolute displayed error against exact rating before game three.
Those ratings enter outcome evaluation only.

## Matched and negative controls

Pair players before reading outcomes. Require same held fold,
clock availability and displayed cut size, unrounded B, R and H
each within 100, overall costly decision rate within 0.05, and
opportunity counts within one with at least one per player.
Greedily accept disjoint pairs ordered by summed distance divided
by those limits, then lower input indices. Compare helpful versus
harmful only, higher rate wins with half credit for ties.
Compare to the overall costly decision rate.

Use the exact expectation of shuffling costly labels within each
game's opportunities, holding the counts of actual recaptures
and costly moves fixed. Compare excess costly recaptures over
that expectation per opportunity in the same pairs. Only games
varying both recapture and costly status can contribute excess.
Require at least 40 players with such a game each among helped
and hurt, at least 20 below 1000 and 20 at 1000–1399, and 100
discordant matched pairs. Require 95% lower bounds above chance
for the original and excess rates and above zero for the paired
advantage over overall costly rate, 5,000 pair resamples with seed
495. Timed primary, plain descriptive. Failure of any support
check stops fitting even if a point estimate looks promising.

## Reproduction

Run ./research/experiments/E495-costly-recaptures/replay.ps1 -Revision
with frozen source, E281_SOURCE and ignored E410 and E489 paired
caches. Pilot the first 36 selected histories, require projection
under 45 minutes per run. Expect about three minutes per export,
one processor, 6 GiB heap. Verify identical receipts, normalized
records, results and compressed counters in two clean exports.
Keep counters in ignored run storage and tracked JSON under 4 MiB.
Restart interrupted runs from the original verified inputs.
