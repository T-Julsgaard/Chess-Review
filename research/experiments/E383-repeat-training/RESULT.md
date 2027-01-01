# E383 · Repeat training compressed one-game estimates

2027-01-01 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json)

**Reject the repeated-error penalty.** Among 8,960 players below
2000, it reduced one-game mean absolute error from 198.53 to 193.34
points versus the E315 direct score. That overall gain hides much
worse beginner estimates and losses at 1000–1399. In the 1400–1799
band it saved 40 points on average, yet 202 displayed estimates
already at or below target fell further.

## What we measured

All 10,000 general June training players supplied three games.
Hold out a fifth of the players at a time. Estimate the first
game without access to either later game, the account rating or
opponent searches. Compare to the pregame Lichess blitz rating.
This uses the June fitting partition only. No calibration or test
panel. All scores use the same stored SF19 Lite evidence.

The independent model learned one error adjustment per game.
The proposed penalty also encouraged similar prediction errors
across one person's three training games. The sham control applied
the same penalty to unrelated players. B is [E315](../E315-moves-recognition/RESULT.md).
Current means the shipped Moves only formula applied to SF19 evidence.

| Starting rating | Players | Current | B | Independent | Sham | Repeated | Gain vs B and 95% limits |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Below 800 | 63 | 526.33 | 389.12 | 494.87 | 496.77 | 565.45 | −176.33 [−193.29, −158.57] |
| 800–999 | 358 | 456.25 | 288.87 | 367.66 | 368.81 | 424.58 | −135.70 [−144.14, −127.23] |
| 1000–1399 | 2,903 | 327.38 | 200.85 | 216.65 | 216.64 | 230.32 | −29.47 [−32.88, −26.05] |
| 1400–1799 | 4,159 | 238.80 | 170.30 | 152.18 | 151.85 | 130.27 | +40.02 [38.03, 42.06] |
| 1800–2499 | 2,517 | 284.01 | 287.01 | 253.87 | 252.86 | 279.10 | +7.91 [5.87, 9.85] |
| Below 2000 | 8,960 | 280.39 | 198.53 | 194.67 | 194.39 | 193.34 | +5.20 [3.59, 6.77] |
| All | 10,000 | 285.49 | 214.17 | 206.36 | 206.02 | 210.05 | +4.11 [2.66, 5.54] |

Below 2000 the repeated arm also beat independent by 1.33
[0.42, 2.24] and sham by 1.05 [0.15, 1.98]. Across the full
population it **lost** by 3.69 and 4.03 respectively. Limits use
5,000 paired fixed-mix player draws, conditional on fitted models.
In the separate 76 and 369 additional beginner histories the error
rose from 398.07 to 576.86 and from 293.82 to 423.96 versus B.
The date and sample were used in previous research.

## What explains the rejection

* The average within-person standard deviation of errors was
  123.24 points for B, 113.81 for independent, 114.04 for sham and
  88.18 for repeated. But the between-person spread fell from
  249.26 to 184.73 points versus B. This is only 74% of the
  original spread, below the 95% safeguard. These summaries alone
  do not say how much of the gain came from changing the order
  of predictions versus changing the distribution.
* In the 10,000 general histories the change lowered 1,605 raw
  estimates already at or below the target versus B. On the
  50-point grid this happened 886 times in 1,680 displayed cuts.
  Against current, the corresponding counts were 1,459 raw and
  1,430 displayed. Neither repeated nor B placed a middle-band
  player below 800 on display. Current did so 86 times.
* Averaging the three forecasts for the same player raised error
  below 2000 from 166.13 with B to 178.19. This retrospective
  measurement uses more evidence. It does not rescue the method.

## Reproduction

Two independent one-CPU exports at `42175aab` took 149.50 and
158.85 seconds. All 15,505 prior development accounts and 13,290
games were excluded from the new roster. Each run checked the
ordinary fit against the original implementation, then trained
15 models. All five player folds, model archives, permission
receipts, held and supplementary forecasts and aggregate digests
matched. See the [reproduction commands](plan.md#reproduction).
Eight synthetic tests passed per export. Keep the learned archives
local. No Stockfish rerun or extension change.
