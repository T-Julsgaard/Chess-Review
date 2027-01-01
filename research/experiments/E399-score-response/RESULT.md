# E399 · Two scores cannot retain both protected gains

2027-01-01. **Reject for Moves only strength.** Even removing all
restrictions on the size of the response leaves the 800–999 target
out of reach for any correction based only on S and H that never
raises S, never decreases as either input improves, and preserves
the specified raw and displayed lows on this development sample.
This extends [E398](../E398-protected-ranks/RESULT.md) beyond
a threshold ordering or fixed cut. It does not rule out different
inputs or a different history estimator. Leave production unchanged.

[Plan](plan.md) · [Results](train-results.json) · [Run](train.json)
· [Repeat](train-replay.json) · [Admission](train-receipt.json)

## With each player excluded from their own protection sample

Use current SF19 Moves only S on game three and the frozen E321
plain three-game estimate H. For fixed H, the primary rule preserves
at least half of any raw increase in S and cannot amplify that
increase. H itself can move with game three. Rounding can hide gains.
The target is the player's recorded rating before game three. Neither
input directly uses it. Error here measures agreement with that rating.
It cannot validate the quality of an exceptional game.

| D025 June fit | Players | Display MAE before → after | Cuts | Worse | Already low or tied, cut again |
|---|---:|---:|---:|---:|---:|
| Below 800 | 63 | 532.0 → 497.1 | 17 | 0 | 0 |
| 800–999 | 363 | 425.9 → 402.7 | 70 | 1 | 1 |
| 1000–1399 | 2,902 | 326.7 → 318.5 | 267 | 5 | 4 |
| 1400–1799 | 4,118 | 233.2 → 229.7 | 182 | 6 | 2 |
| 1800–1999 | 1,496 | 250.7 → 248.9 | 46 | 3 | 2 |
| 2000–2499 | 1,058 | 322.8 → 320.6 | 49 | 6 | 6 |
| All | 10,000 | 281.3 → 275.9 | 631 | 21 | 15 |

Of 631 displayed changes, 610 helped. Two increased error by at
least 100 points. Four cuts lowered a tie on the rounded account
grid. This count can overlap the 15 measured against the unrounded
target. Raw further cuts numbered 29. The separate 76 and 369
targeted histories had zero further cuts with the primary rule.
The general below-800 group missed the 75-person safety minimum.
Leaving out each person does not restore an untouched evaluation
set. Of the 10,000 general histories, 4,766 supplied a finite floor.
A unique protected example can lose its own safeguard when excluded.

## Best possible beginner gains under full sample protection

Each entry gives optimistic mean points saved on the display / raw
scale. The floors use all general examples including the target
person. Allow hindsight to pick the best value separately for each
person, even if those choices are mutually incompatible. Omit the
rule's base limit. These upper bounds cannot serve as predictions.

| Allowed response to S at fixed H | Below 800 | 800–999 |
|---|---:|---:|
| Half to full | 34.9 / 36.4 | 23.3 / 22.4 |
| Zero to full | 68.3 / 71.6 | 44.9 / 44.3 |
| Any nonnegative response | 89.4 / 93.9 | 52.3 / 54.2 |
| Required half of E315 gain | 65.8 / 65.4 | 65.4 / 65.2 |

Allowing plateaus helps the smallest group in hindsight but still
fails at 800–999. In held predictions the plateau rule made 20
further displayed cuts, and the unrestricted monotone rule made 99.
No family passed. Stop tuning this two-input correction. Before
fitting another strength model, check whether rapid recorded-rating
changes could explain much of the persistent beginner error using
the same histories and a stable-rating comparison.

## Verification and resume

Two clean sequential exports at `d8e46f9c` reproduced E396 and E398
inputs, projections and results. The E399 stages took 42.2 and 42.5
seconds on one logical CPU. Each passed six synthetic tests, including
an exhaustive small grid and direct exclusions. Scores, run invariants,
receipts and result hashes matched. Four retained JSON files total
191,210 bytes. Rerun [the commands](plan.md#verification) at the
frozen revision for a new pair. No new searches, downloads, training
or production changes.
