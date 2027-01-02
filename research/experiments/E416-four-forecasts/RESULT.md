# E416 · Agreement recovers beginner gains but costs the upper middle

2027-01-02 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json)

**Reject both agreement rules.** Taking the history score only when
the other forecasts agree on direction cleared both beginner targets.
At 1400–1799 the timed rule made absolute displayed errors 15.31
points larger on average and lowered 524 already-low or tied scores.
A separate bound excludes safe order-preserving blends of these four
scores under the stated requirements on this sample.

## Take H only on agreement

B is the three-game mean of E315 estimates and H is the E321 plain
history forecast. Use H if H and E414 plain are both strictly higher
or both strictly lower than B. The timed version also requires E414
pace to agree. Keep B otherwise. Compare to the exact blitz rating
before game three in all 10,000 general June fit histories. Positive
gains reduce mean displayed absolute error. Gross harm averages error
increases over the full band without credit for improvements.

| Rating | Plain gain | Timed gain | Timed gross harm | Changes | Further cuts / cuts | ≥100 better / worse |
|---|---:|---:|---:|---:|---:|---:|
| Below 800 | +127.65 | +118.92 | 0.00 | 35 | 0 / 35 | 34 / 0 |
| 800–999 | +85.19 | +79.72 | 2.61 | 176 | 0 / 170 | 145 / 4 |
| 1000–1399 | −1.56 | +1.92 | 24.69 | 1,308 | 119 / 1,037 | 413 / 368 |
| 1400–1799 | −19.59 | −15.31 | 28.09 | 1,724 | 524 / 763 | 256 / 617 |
| 1800–1999 | +29.52 | +28.81 | 9.16 | 657 | 114 / 119 | 347 / 59 |
| 2000–2499 | +61.37 | +53.15 | 3.76 | 504 | 54 / 54 | 372 / 16 |
| Below 2000 | −0.23 | +2.46 | 22.58 | 3,900 | 757 / 2,124 | 1,195 / 1,048 |
| All | +6.29 | +7.83 | 20.59 | 4,404 | 811 / 2,178 | 1,567 / 1,064 |

Both versions passed the beginner targets before and after rounding.
Pace reduced further visible cuts from 982 to 811. Another check
counted 188 cuts from rounded ties, potentially overlapping with
those 811. One was at 800–999. Raw further cuts were 1,168 and 976.
Compared with the [individual pace estimate](../E415-direction-costs/RESULT.md),
timed agreement worsened fewer people (1,817 versus 3,120) but
produced more losses of at least 100 (1,064 versus 870). Gross
harm was similar at 20.59 versus 20.48.

## Can any bounded monotone blend do it?

Consider a separate class of rules. The result must lie between
the input scores and never decrease when any one input increases.
If a player has all input scores at least as high as another player's,
their output cannot fall below the other player's protected score.
Compute these floors, then allow an ideal answer for each person
separately. This deliberately ignores some constraints. Agreement
can itself violate monotonicity and is evaluated separately above.

| Inputs | Scale | Best gain allowed by floors below 800 | Best gain allowed by floors at 800–999 | At least this many further cuts to meet both targets |
|---|---|---:|---:|---:|
| B, H, plain | Display | 42.06 | 12.00 | 16 |
| B, H, plain, pace | Display | 48.41 | 16.55 | 11 |
| B, H, plain | Raw | 40.77 | 13.38 | 15 |
| B, H, plain, pace | Raw | 46.08 | 18.26 | 11 |

The display requirements are 87.63 and 67.47, raw 90.05 and
68.73. Even allowing ten protected displays to fall, the four-input
bound at 800–999 is 66.26. At eleven the relaxed bound is 68.47.
Eleven is a lower bound, not a demonstrated solution. The two
scales' counts may overlap. The calculation does not exclude
using richer features or choosing different actions by forecast
disagreement. No inference to new players is established.

Next, test whether restricting aggressive changes to a forecast
in the beginner range can retain gains while using the smaller
individual change elsewhere. Measure safety and gross harm even
if the group averages improve.

## Verification

Two clean exports of `f10e7357` reproduced E415 from its registered
June cache and agreed on inputs, receipt and all results. Five tests
passed per export including enumeration of small monotone policies.
Study times were 26.35 and 26.49 seconds on one logical CPU. Four
JSON files total 96,711 bytes. [Rerun](plan.md#reproduction) from
the pinned E415 cache. Below 800 still has only 63 players against
100 required. No July evidence, engine work or production changes.
