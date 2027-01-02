# E431 · Does a stricter material test identify helpful reductions?

2027-01-02. D025 June fit diagnostic only. [E430](../E430-vote-limits/RESULT.md)
rules out voting alone. The E414 rank already includes E321's
tactic_other summary, counting a profitable capture away from the
move destination that some legal alternative avoids. E346 also
examined local capture risk at the destination. Test what they
leave unresolved. Can a clean capture of a stationary piece that
Stockfish's first choice avoids distinguish helpful cuts from
harmful ones, after accounting for the broader feature?

## Admission

Reproduce the E428 admission through the E418 nested control,
with verified E281 D001 D002 training permission, D025 June fit,
E410 general timing cache and earlier hashes. Keep the same
10,000 general histories only. Verify all 10,445 histories for
identity, opponents and game separation. Use the existing sparse
SF19 Lite 20,000 node results. No new searches or acquisition.
Reconstruct all three games of anyone with H displaying below B
and at least one of the plain and timed R estimates. B averages
three E315 forecasts, H is E321 plain and R is E414 rank. Validate
legal prefixes, engine moves, color, decision counts and E311
quality measures. Verify each stricter count is bounded by the
archived E321 other count. Reuse features across comparisons.

## Signal

* Count only focal nonforced decisions. Require a non-top move
  costing at least 0.10 expected points (E321 tolerance).
* Apply the move. Require a legal capture of a stationary knight,
  bishop, rook or queen with no legal immediate recapture on that
  square, net gain of at least three after credit for material
  already taken and promotion, and no immediate mating answer.
  Exclude both moving pieces when castling. Do not count positions
  with an immediate mating reply to the played move.
* Apply the engine first choice from the identical prefix. It must
  allow neither an immediate mate nor any E321 profitable capture,
  including of the moved piece. Credit the intervening move, check
  all legal same-square recaptures and promotions and reject a
  capture that permits immediate mate. Require no actual continuation.
* Count each decision once. Also record whether at least one of
  those targets had no geometric enemy attack before the move.
  Otherwise call it already attacked. A prior attack need not have
  been legally playable. Neither type proves the reason for the
  engine loss or what a player noticed.

## Comparisons

Primary is any strict event across three games in timed E418
opportunities. Also report plain, broader E321 other, strict in
multiple games, newly attacked and already attacked. For each
flag score lowering all flagged opportunities to H, and separately
requiring the flag before an E418 protected switch. Other players
keep R. Report raw and displayed error against the exact rating
before game three, E418 beginner targets, intermediate means,
low and rounded-tie cuts and support. Compute a generous upper
bound per beginner band by switching only helpful flagged cases
using true labels. This assesses reach, never a predictor.

Test sorting within the existing E321 signal. Pair flagged and
unflagged eligible players with exactly the same nonzero three-game
E321 other count. Require R, B and H each within 100 displayed points,
number of costly decisions within three, total expected loss within
1.5 and total nonforced decisions within 30. Greedily take disjoint
edges in increasing sum of the six gaps divided by those limits,
breaking ties by general-sample ordinal of positive then negative.
No labels during pairing. Report matched support and the proportion
of pairs with a larger displayed gain from R to H on the flagged side,
ties half. Also count opposite outcomes with one helpful and one
already-low reduction. Give a paired 95% bootstrap interval for
ordering from 5,000 deterministic draws conditional on matched pairs.

Consider a new fit only if the primary matched comparison has at
least 100 pairs, a positive advantage over chance with lower limit
above half, and enough optimistic displayed reach for both beginner
targets. Keep E418's stricter advancement gates separately. No
selection among controls, tuning, holdout access or production changes.

## Reproduction

~~~powershell
$d = 'research/experiments/E431-stationary-targets'
node --test "$d/study.test.mjs"
& "$d/replay.ps1" -Revision <registration-commit>
~~~

E431_CACHE can supply an identical E410 cache. Two clean exports
from the frozen revision. One logical CPU, 6 GiB Node heap, estimate
3–10 minutes per run. Check elapsed time after 36 histories, limit
45 minutes and 12 MiB output per export. Restart from the frozen
revision. Keep the event cache under ignored run storage.
