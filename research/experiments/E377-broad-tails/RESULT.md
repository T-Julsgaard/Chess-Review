# E377 · Broad loss comparisons flag too many cleaner beginner games

2027-01-01 · [Plan](plan.md) · [June](train-results.json) · [July](test-results.json)

**Do not turn this global comparison into an individual performance
label.** The broad SF19 rule from [E371](../E371-comparable-loss/RESULT.md)
passed the inherited engine controls and the June screen. July failed
the below-800 safeguard. On 16 of 98 same-player comparisons it called
the cleaner game low, above the 10% limit. A cleaner game can still
have high losses against the full blitz reference. No study here
establishes how a human would judge any individual flag.

## Who gets a low flag?

The July natural sample has 8,000 players. Select one main comparison
per qualifying player using the gap in the independent legal audit.
The cleaner game has fewer adverse decisions relative to opportunities.
Count a low on that game and a high on the other as separate warning
signs. Keep unsupported games in the denominators. Repeated lows mean
two or three in a player's three games, including players without a
selected pair. Brackets give descriptive paired 95% resampling limits.

| July starting rating | Cleaner game low | Other game high | Repeated lows |
| --- | ---: | ---: | ---: |
| Below 800 | 16/98 · 16.33% [9.43, 23.77] | 1/98 · 1.02% | 16/121 · 13.22% |
| 800–999 | 26/292 · 8.90% [5.80, 12.41] | 4/292 · 1.37% | 24/418 · 5.74% |
| 1000–1399 | 125/1,554 · 8.04% [6.74, 9.43] | 24/1,554 · 1.54% | 79/2,561 · 3.08% |
| 1400–1799 | 47/1,477 · 3.18% [2.30, 4.13] | 42/1,477 · 2.84% | 27/3,062 · 0.88% |

The below-800 interval includes 10%. The point estimate failed the
prespecified screen. The upper beginner band cleared the point
screen but its interval also includes 10%. The expanded below-800
diagnostic with 15 supplements found 17/109 cleaner lows. In June
they occurred in 6/38 and 29/232 beginner pairs. The former had
too few pairs for its own interval. Do not pool the months.

Across all 363 natural July games below 800, SF19 supported 255
(70.25%). It flagged just 4 high and 77 low. At 1400–1799 the
corresponding counts were 461 high and 441 low in 9,186 games.
Global tails can reflect the skill mix even without using account
information to score a game.

## Did the rule recognize real contrasts?

Below 2000, support covered 90.11% of June games and 89.55% of July
games after weighting. July yielded 964 high and 1,562 low flags on
21,603 games. Net high subtracts high flags on the other game from
high flags on the cleaner game, as a fraction of all selected pairs.
Net low reverses the direction. Combined net averages the two.
Central and unsupported outcomes earn zero. These are directional
rates against a proxy, not rating accuracy.

| Below 2000 | June pairs | June weighted net | July pairs | July net |
| --- | ---: | ---: | ---: | ---: |
| Main | 1,178 | 5.37% [3.81, 6.90] | 3,859 | 6.04% [5.24, 6.82] |
| Same result | 569 | 4.50% [2.43, 6.61] | 1,760 | 4.86% [3.68, 6.02] |
| Exceptional | 221 | 8.75% [4.94, 12.73] | 649 | 7.32% [5.31, 9.36] |

Among the 649 exceptional contrasts, the cleaner game had 31 high
flags against 13 on the other, a net 2.77% [0.91, 4.75]. The other
had 114 lows against 37 on the cleaner game, a net 11.86% [8.39,
15.26]. More of the signal came from identifying worse games.
Rounding percentiles before classification changed 143 of 21,603
July flags or neutral decisions. The screen uses unrounded values.

In games with at least 20 choices and zero adverse decisions in
the legal audit, 236/7,042 got a low. Among games with missed or
offered mate, 38/3,835 got a high. The material-drop comparison
found 78/6,274 highs. These groups can overlap. Sacrifices, strategy,
position difficulty and audit limitations prevent interpreting any
of these counts as exact errors.

## Reproduction and limits

Both June calibration exports at `4abb1972` matched in 92.79 and
92.05 seconds before July was admitted. The July exports matched
in 273.23 and 278.41 seconds. Both runs reproduced receipts within each role,
E371 reference bytes, input evidence and results (hash prefixes
`edc98491` and `aa22085c`). Nine synthetic checks passed. Follow
[the protocol](plan.md#run) with the ignored E371 training copies.
Use 5,000 paired whole-player draws, preserving June sampling strata
and the July separation of supplements. These players were already
studied for other questions. They are separate from E371's reference.
The paired replay adds no new games or human evaluations. No extra
Stockfish searches or changes to the extension.
