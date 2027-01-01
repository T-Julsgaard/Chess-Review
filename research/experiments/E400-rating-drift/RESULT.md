# E400 · The observed rating changes do not explain the tradeoff

2027-01-01. **Keep the three-game E315 average as the research
control.** E321 plain improves both beginner groups but hurts both
middle groups under every choice of targets within these players'
observed rating ranges. Changing the reference game cannot resolve
that conflict on this sample.

[Plan](plan.md) · [Results](train-results.json) · [Run](train.json)
· [Repeat](train-replay.json) · [Admission](train-receipt.json)

## Three games per player

B averages E315 direct forecasts before rounding. H uses the frozen
E321 plain history model. Both were fitted outside D025. These are
two research forecasts of strength. This comparison does not evaluate
the E344 weighted fit, the production engine switch or performance.

The table uses all 10,000 general June fit histories, grouped by the
third pregame rating. Both displayed estimates use a 50-point grid.
Mean absolute errors use the exact third rating. For the gain range
we let each person have any target between their lowest and highest
pregame ratings. Compare both forecasts with that same target.
The last column counts an already low or tied B that H lowered again
even at the lowest possible target, out of such cases at game three.

| Band | Players | B error | H error | Possible mean gain from H | Further cuts for all targets / at game three |
|---|---:|---:|---:|---:|---:|
| Below 800 | 63 | 398.0 | 222.7 | +167.3 to +176.2 | 0 / 0 |
| 800–999 | 363 | 277.6 | 142.6 | +119.3 to +139.3 | 4 / 4 |
| 1000–1399 | 2,902 | 164.1 | 182.5 | −23.6 to −12.8 | 438 / 465 |
| 1400–1799 | 4,118 | 129.4 | 173.6 | −46.7 to −40.8 | 1,170 / 1,204 |
| 1800–1999 | 1,496 | 230.3 | 188.6 | +38.2 to +43.7 | 211 / 214 |
| 2000–2499 | 1,058 | 352.0 | 262.2 | +88.3 to +90.3 | 89 / 90 |
| All | 10,000 | 185.2 | 187.0 | −5.6 to +1.7 | 1,912 / 1,977 |

These ranges describe possible label choices, not statistical precision.
Each person's absolute error difference is monotone over the interval,
so its extremes occur at endpoints. The raw comparison and regrouping
by first rating also preserved both beginner gains and middle losses.
The aggregate direction can change. Middle-band further cuts persisted
for 1,608 of 1,669 people (96.3%). Including other ways of getting
worse, H increased absolute error for every possible target for 3,656
of the 7,020 intermediate players.

## How much beginner error could disappear?

Even choosing a different best target per model per person leaves
most error in place. The number in parentheses is the count still
at least 300 too high even against the highest observed rating.

| Band | Median rating span | B minimum MAE | H minimum MAE |
|---|---:|---:|---:|
| Below 800 | 18 | 370.0 (45) | 198.2 (12) |
| 800–999 | 14 | 258.5 (135) | 129.2 (43) |

Neither model loses half its error under the most favorable labels.
Among players with a span of at most 25, errors changed from 397.1
to 230.4 for 36 below 800 and 273.5 to 141.7 for 262 at 800–999.
They rose from 162.1 to 181.2 and 129.8 to 173.2 for the 2,434
and 3,555 stable intermediate players. In the separate 76 and 369
targeted histories the smallest displayed gains across targets
were 179.8 and 120.5. No supplemental player enters general totals.

## Limits and next step

These are previously studied Lichess blitz histories. Games can be
nonconsecutive. Three pregame ratings cannot establish true strength,
account stability over longer periods or whether an account is new.
Keep the label and investigate whether H actually orders beginners
and intermediate players better when the distribution of displayed
scores is held fixed, extending [E386](../E386-order-scale/RESULT.md)
to independently trained three-game estimates. No model selection
or production changes here.

## Verification

Two sequential clean exports of `329ad0c1` matched E399 projections
and input artifacts and reproduced E396 and E398 aggregates. The study
stages took 40.8 and 40.3 seconds on one logical CPU. Five synthetic
tests passed in each, including exhaustive half-point target comparisons.
Run invariants, receipts and result hashes matched. The four retained
JSON files total 175,077 bytes. [Rerun](plan.md#verification) at the
frozen revision. No new searches or additional collection.
