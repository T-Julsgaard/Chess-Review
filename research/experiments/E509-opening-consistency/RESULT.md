# E509 · Repeated openings do not identify safe cuts reliably

2027-01-02 · [Plan](plan.md) · [Aggregates](train-results.json) · D025 June fit

**Reject the correction.** Including opening consistency increased
the number of beginner estimates that improved, but also exposed more
intermediate players to unsafe cuts. With the number of cuts fixed,
it lost ground against [E503](../E503-first-step-safety/RESULT.md).

## Did the same player repeat opening choices?

Replay the first 20 plies from each of three games for each of 10,000
players. Compare games where the player had the same color. Among the
3,519 eligible timed predictions, 3,479 shared at least one move and
1,577 shared a position beyond the initial position. At 800–999, the
counts were 314 and 143 out of 316. Reordering moves captures much
more overlap than demanding identical positions. This does not show
that a player had prepared a particular line.

## Could we tell when to lower the rating?

Evaluate the first 50-point displayed step from E414 rank toward the
history forecast, against the recorded blitz rating before game three.
Exclude the player's fold from the forecast and opening reference.
Training inputs also exclude the outer held fold. The control adds
opportunities, opening popularity and opponent overlap. The new model
also uses own repetition, including identical moves out of order.

| Reduction in held Brier loss | Versus E503 | Versus control |
| --- | ---: | ---: |
| Timed | 0.000143 [−0.001223, 0.001493] | 0.000311 [−0.000397, 0.001009] |
| Plain | −0.000736 [−0.001759, 0.000295] | −0.000141 [−0.000651, 0.000373] |

Positive favors the new model. Timed lost to E503 in folds 0 and 3.
All paired 95% intervals from 5,000 band-stratified player resamples
include zero. They condition on the fitted forecasts. No fresh month
was opened.

## Who gained and who lost?

At the original two-thirds safety threshold, the timed model made
139 cuts instead of 86. Displayed error fell for 97 and rose for 42.
Of the 139, 43 violated at least one safeguard, including 33 with
a displayed start already at or below target. At equal volume within
fold and clock availability, 31 of 86 cuts were unsafe versus 30 for
E503. Without timing the new model made 24 unsafe cuts out of 54.
At equal volume it made 14 out of 33 versus 12 previously.

| Timed band | Eligible | Cuts | Unsafe | Display gain | Raw gain | E503 display gain |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Below 800 | 58 | 23 | 0 | 19.83 | 21.01 | 16.38 |
| 800–999 | 316 | 54 | 5 | 7.28 | 7.44 | 4.54 |
| 1000–1399 | 1,750 | 58 | 34 | −0.21 | −0.24 | −0.51 |
| 1400–1799 | 1,194 | 3 | 3 | −0.13 | −0.13 | −0.04 |
| 1800–1999 | 148 | 1 | 1 | −0.34 | −0.37 | 0 |
| 2000–2499 | 53 | 0 | 0 | 0 | 0 | 0 |
| All | 3,519 | 139 | 43 | 0.82 | 0.84 | 0.41 |

Gains are decreases in mean absolute error from R per eligible player,
including holds. Neither version retained the E499 first-step gains
in both beginner bands. Both intermediate means still worsened from
R. This is a first-step diagnostic, separate from full-history targets
against B and from single-game performance.

## Reproduction and next step

[Main](train.json), [replay](train-replay.json) and [receipt](train-receipt.json)
at `c2dcfaad0eb9e4c1706e78b76fc3ff9cd217df46`, run
`d2171f89ce074ef1938cfaff548ad17f`. One logical CPU, 68.623 and
66.586 seconds. Receipts, results and normalized records matched,
including the E503 forecasts. The four retained JSON files total
167,287 bytes. No new searches, downloads, deviations or runtime edits.

All 65 focused tests passed. A wider E335–E509 run found six failures
among 1,115 checks. E366, E367, E368, E372, E375 and E379 verify an
older analysis.js digest that changed with the P014 comparison.
Their 26 checks passed together on an isolated archive of `5040dc14`,
including browser-compat.js. This verifies the historical fixtures
only. Keep their source locks. Current extension coverage is in
[P014](../../promotions/P014-follow-engine.md).

Next measure how often a response to check admits a meaningful
choice between safe replies and immediate material loss or mate.
[E432](../E432-material-defense/plan.md) excluded positions in check.
Check coverage and incremental information beyond ordinary errors
before fitting any adjustment.
