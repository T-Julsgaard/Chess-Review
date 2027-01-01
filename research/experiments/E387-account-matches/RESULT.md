# E387 · A constant estimate and a match to the account are different

2027-01-01 · [Plan](plan.md) · [Results](test-results.json) · [Main](test.json) · [Replay](test-replay.json)

**The current SF19 calculations rarely followed the recorded
rating through all three games. Both research candidates repeated
one displayed number more often than their current counterparts.**
All repeated displays below 2000 concealed variation in the underlying
score. The exact account, engine and app state in the original bot
complaint remain unknown.

## What 7,201 players below 2000 would see

Use three selected games per player, 21,603 supported games for
all four methods. Compare the 50-point estimate both to the literal
integer rating in each game and to that rating rounded to 50. Peers
uses the recorded rating during calculation. Moves only and E315
do not. An identical display across all games need not be close
to the recorded rating in any of them.

| SF19 method | Games matching literal rating | Games matching rounded rating | Matched rounded rating in all three | Same displayed value all three, 95% limits | Both |
| --- | ---: | ---: | ---: | ---: | ---: |
| Current Peers | 36 | 1,669 | 3 | 24 · 0.33% [0.22, 0.50] | 3 |
| RMS Peers | 36 | 1,580 | 2 | 68 · 0.94% [0.75, 1.20] | 2 |
| Current Moves only | 37 | 1,206 | 0 | 21 · 0.29% [0.19, 0.45] | 0 |
| E315 direct | 47 | 1,713 | 6 | 66 · 0.92% [0.72, 1.16] | 3 |

* No player matched the **literal** integer in all three with
  any method. Only 538 of the 21,603 game ratings were multiples
  of 50. Just three players had all three ratings on the display
  grid. A zero in this comparison provides little reassurance
  about repeated values in other contexts.
* For 47 players the supplied rating never changed. For 4,344
  it changed within one display band. For 2,810 it moved between
  rounded bands. All three of the current Peers three-game matches
  came from the middle group. For three of E315's six matches
  the displayed estimate itself changed, following a change of
  band by coincidence. E315 had no access to the rating.
* Current Peers matched the rounded rating exactly twice for
  111 players, RMS for 104, current Moves only for 72 and E315
  for 149. Exactly one match occurred for 1,438, 1,366, 1,062
  and 1,397 players respectively. Games within a history are
  dependent. The limits above are descriptive Wilson intervals
  for the proportion of complete histories.
* Every constant triple disappeared when rounding the same scores
  to a single point instead. None was constant before rounding.
  This is a visibility test. It gives no evidence that one-point
  precision is deserved. [E324](../E324-peer-visibility/RESULT.md)
  also found that finer rankings can order games incorrectly.
* The switch to RMS introduced 68 constant triples and removed 24.
  The change to E315 introduced 66 and removed 21. Neither pair
  shared any constant triple. An improvement on one metric, such
  as ordering in [E335](../E335-peer-confirmation/RESULT.md),
  need not reduce repetition.

## Breakdown of constant displays

| Starting rating | General players | Current Peers | RMS Peers | Current Moves only | E315 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Below 800 | 121 | 1 | 0 | 0 | 1 |
| 800–999 | 418 | 0 | 6 | 3 | 8 |
| 1000–1399 | 2,561 | 9 | 18 | 5 | 24 |
| 1400–1799 | 3,062 | 8 | 31 | 10 | 24 |
| 1800–1999 | 1,039 | 6 | 13 | 3 | 9 |
| 2000–2499 | 799 | 1 | 7 | 1 | 15 |
| All general | 8,000 | 25 | 75 | 22 | 81 |

Adding the 15 separate targeted players below 800 gave 1, 0, 0
and 2 constant triples respectively in 136 histories. This is
too sparse for a comparison of beginner repeat rates.

## What remains unresolved

These are offline projections on previously examined Lichess blitz
games, with at least ten choices, supported ratings below 2500
and no bots. They cannot reveal the user's version, stored game,
imported headers or selected build. [P012](../../promotions/P012-rating-fallback.md)
records an older issue in which an unadjusted account value could
reach the display. This study does not exercise that branch.
[E300](../E300-browser-ratings/RESULT.md) and
[E340](../E340-peer-perfect/RESULT.md) cover other routes.
Keep current numbers, explain method and support, and avoid using
finer rounding to manufacture apparent responsiveness.

## Verification

The two exports at `48c1d3b2` took 358.45 and 352.08 seconds.
They verified 8,015 triples, 24,045 games and 770,383 nonforced
decisions. Both reproduced the E335 peer tallies and E341
first-game coverage. Both matched on code, observations, aggregate
and permissions. Eight synthetic tests per export covered the two
kinds of match, paired events and checkpoint integrity. Resume
instructions are in the [plan](plan.md#execution-and-interruption).
No new games, searches or production changes.
