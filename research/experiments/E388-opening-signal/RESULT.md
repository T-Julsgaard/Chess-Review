# E388 · Early move choices add too little information

2027-01-01 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json)

**Stop this approach.** An opening-based adjustment to E315
reduced error by 0.39 points below 2000. The required gain was
two. Even using the other player's moves to estimate the focal
player saved 0.22. Neither beginner band reached the ten-point
minimum. No opening preference is evidence of a mistake.

## Comparison

For each first game, compare the player's first four moves to
choices by other players after the exact same preceding moves.
At each supported choice estimate how the signed E315 error
typically differs from the parent group. Use [fixed counts and
shrinkage](plan.md) and do the same for the opposite side.
Both lookups predict the focal player's residual. Neither uses
the held player's rating, subsequent games or outcome. Five
player folds, 10,000 general June fit histories, no validation
or test population.

| Starting rating | At least one supported own choice | E315 error | Own choices error | Own gain and 95% limits | Opposite side gain | Own minus opposite gain |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Below 800 | 57/63 | 389.12 | 390.84 | −1.72 [−3.34, −0.27] | +0.47 | −2.20 |
| 800–999 | 325/358 | 288.87 | 288.54 | +0.33 [−0.17, 0.82] | +0.74 | −0.41 |
| 1000–1399 | 2,723/2,903 | 200.85 | 200.23 | +0.62 [0.43, 0.81] | +0.54 | +0.07 |
| 1400–1799 | 3,916/4,159 | 170.30 | 169.73 | +0.57 [0.40, 0.74] | +0.19 | +0.38 |
| 1800–1999 | 1,380/1,477 | 243.47 | 243.95 | −0.48 [−0.78, −0.18] | −0.44 | −0.04 |
| 2000–2499 | 971/1,040 | 348.86 | 350.89 | −2.03 [−2.36, −1.71] | −0.53 | −1.50 |
| Below 2000 | 8,401/8,960 | 198.53 | 198.15 | +0.39 [0.27, 0.50] | +0.22 | +0.16 |
| All | 9,372/10,000 | 214.17 | 214.03 | +0.13 [0.03, 0.24] | +0.15 | −0.01 |

Error is mean absolute deviation from pregame Lichess blitz
rating. Gains use unrounded errors. Below 2000, the difference
between own and opposite gains was +0.16 [0.01, 0.31]. Gains
over E315 were +0.24 [0.11, 0.37] for White and +0.53 [0.35,
0.71] for Black. Limits use 5,000 paired fixed-mix player draws
with the fitted counts held fixed. Participants were in close
matches by design. The opposite-side association cannot isolate
a cause. In the 76 and 369 supplementary beginner histories, gains
were +0.21 [−0.86, 1.29] and −0.16 [−0.64, 0.34] respectively.

## Display and safety

Across all general players, estimates moved by 4.07 points in
absolute terms on average. Raw estimates that were already low
or tied fell further 3,004 times. Of 488 visible cuts, 256
were further reductions, including 140 for intermediate players.
No visible change increased absolute error by at least 100 points
relative to E315. At 1000–1399 the displayed MAE rose from
201.1009 to 201.1023. This tiny change is four points of total
absolute error across 2,903 players. It fails the literal screen,
but has little practical significance. The beginner losses, small
gain and further cuts suffice to reject the proposal.

## Verification

The two isolated exports at `48c1d3b2` took 19.98 and 22.86
seconds. Five synthetic tests passed per export. The runs matched
on records, inputs, learned table hashes, unrounded forecast
digest, results and receipts. Both reproduced the E383 first-game
controls and E381 membership with 31,335 fit games checked.
No tables, positions or individual forecasts were retained in
the report. No new searches or extension changes.
