# E505 · Deeper corrections alone cannot rescue the score combination

2027-01-02 · [Plan](plan.md) · [Aggregates](train-results.json) · D025 June fit

**The original beginner targets still fail for all the scores
combined.** Even giving each permitted recipient an ideal depth,
the timed model saves at most 30.95 points below 800 and 19.36 at
800–999, against 87.63 and 67.47 required. A much more flexible
selection passes this limited hindsight check. It uses actual labels
to choose both recipients and depths and still adds nine violations
relative to the earlier three-game mean. Do not ship it.

## Measure the full target

Use all 10,000 general June histories, including people who never
change. Compare absolute distance to the exact blitz rating before
game three. B averages three direct E315 forecasts. H is the E321
history estimate. Start at E414 rank R and require half of H's gain
over B in each beginner band on both scales. Timed R already saves
11.80 and 10.40 displayed points against B at 1000–1399 and 1400–1799.
Protect those gains by only admitting steps with no increased error
against R on either scale, no low start and no rounded tie.

For each eligible player test every E499 50-point displayed step
toward H with its original interpolation. Valid depths always form
a prefix. Reproduce the [E504](../E504-monotone-safety/RESULT.md)
rule that a person can only be selected if everyone with equal or
more favorable scores can also be selected. The largest protected
selection is known only in hindsight.

| Timed selection | Admitted | Below 800 display / raw | 800–999 display / raw |
|---|---:|---:|---:|
| Required gain over B | — | 87.63 / 90.05 | 67.47 / 68.73 |
| R unchanged | 0 | 26.19 / 25.87 | 18.63 / 20.13 |
| E503 safety and E501 clock benefit | 2 | 28.57 / 28.65 | 18.94 / 20.38 |
| All E501 and E503 scores | 5 | 30.95 / 31.50 | 19.36 / 20.79 |
| All, separate rules by group | 314 | 96.83 / 99.24 | 59.54 / 60.62 |
| All, plus three forecast directions | 105 | 93.65 / 95.32 | 43.07 / 44.48 |
| Both extensions | 776 | 160.32 / 163.39 | 108.83 / 108.13 |
| Unrestricted hindsight | 1,649 | 180.16 / 184.32 | 153.60 / 154.52 |

Each entry independently maximizes the gain on one scale. Grouping
allows separate rules by displayed R, time control and availability
of clock evidence. The extra directions favor lower B, lower R and
a bigger gap between R and H. These additions reduce how often one
player's selection forces another. They may also leave too few
comparable people to generalize.

## Which gains are possible together?

Using both extensions, keep the single depth with greatest combined
raw and displayed saving per admitted player. Below 800 the timed
assignment changes 49 of 63 people and saves 160.19 displayed and
163.39 raw points. At 800–999 it changes 192 of 363 and saves 108.66
and 107.95. All corrections preserve or improve R on both scales.

Plain using all original scores reaches at most 26.98 and 10.12
displayed points. With both extensions one common assignment admits
664 players, saving 141.14 and 90.27 displayed points, 145.00 and
90.33 raw. It adds 11 violations from B. Protecting R does not fix
reductions already inherited from B. In the timed 1000–1399 and
1400–1799 bands alone R already had 90 and 802 displayed cuts from
low or equal B respectively. No claim of full protection is possible.

## Would relaxing the definition matter?

Protect only raw and displayed R at or below target. Grant all
positive contributions separately, ignoring overshoot, rounded-only
ties and the cost of a forced selection. At 800–999 the timed
ceiling with all scores stays at 19.36 displayed. Even with separate
groups alone it reaches only 60.09, and with extra forecast directions
alone just 47.61. To meet both beginner goals with all scores but
neither extension, at least 35 intermediate players would have to
be lowered again from an already low or equal R. Plain requires
at least 65. These are optimistic lower bounds on harmful actions.

## Next and reproduction

Test whether the apparent capacity with both extensions comes from
meaningful ordering or simply sparse comparisons. Preserve the same
groups and score relationships while scrambling assignment to
recipients. Measure how much beginner benefit survives that control
before training a rule.

[Main](train.json) and [replay](train-replay.json) reproduced
the E504 aggregate and full E415 targets. Frozen revision
`2f1485368a4f7b721c0a8b029cd96a86a0c58c8f`, run
`70f36628ebd543a4b02e0bc76567f727`. One logical CPU for
55.637 and 55.469 seconds. [Receipts](train-receipt.json), results
and normalized records matched. The four JSON files total 213,337
bytes. All 782 tests and source and engine checks passed. No
deviations, production edits, engine calculations or July access.
