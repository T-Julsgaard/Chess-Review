# E403 · Smaller corrections limit damage but reach too few beginners

2027-01-01. **Reject the one-step change.** Among the 363 general
players rated 800–999, the matched rule picked 34. Even if we knew
exactly whom to select and how far to lower each estimate between
B and H, we would need at least 94. Below 800 the corresponding
counts are 11 and 21 for displayed estimates. Changing amounts
alone cannot work here.

[Plan](plan.md) · [Results](train-results.json) · [Run](train.json)
· [Repeat](train-replay.json) · [Admission](train-receipt.json)

## Same 165 selected players

Use the [E402](../E402-matched-order/RESULT.md) folds, forecasts,
eligibility and decisions unchanged. B averages three E315 forecasts.
The full change lowers selected scores to E321 plain H. The smaller
change stops at H or 50 points below B, whichever is higher. Errors
compare the displayed estimates to the exact third pregame rating.

| General group | Changes | Worse before → after limiting | Already low or tied and lowered again | One-step mean gain |
|---|---:|---:|---:|---:|
| Below 800 | 11 | 0 → 0 | 0 | +8.73 |
| 800–999 | 34 | 3 → 0 | 0 | +4.64 |
| 1000–1399 | 81 | 42 → 25 | 20 | +0.53 |
| 1400–1799 | 36 | 34 → 33 | 31 | −0.36 |
| 1800–1999 | 2 | 2 → 2 | 2 | −0.07 |
| 2000–2499 | 1 | 1 → 1 | 1 | −0.05 |
| All 10,000 | 165 | 82 → 61 | 54 | +0.22 |

Mean gain is points saved against B across everyone in the group.
A one-step change cannot increase absolute error by 100. This
eliminated 64 such cases by construction. The same 54 low or tied
displays still fell. Fourteen reductions were ties against the
rounded account rating and can overlap those 54. On raw scores
53 further cuts remained. The separate targeted groups had 7 and
24 changes and zero worse errors under the smaller step.

At 1400–1799 even the small original gaps had poor outcomes.
For the 13 selected players whose displays differed by at most
100, the full cut hurt all 13 and one step hurt 12. Among the
other 23, both versions hurt 21 each. These comparisons describe
selected people only.

## Hindsight limits

Each entry is a displayed gain in mean absolute error across the
whole beginner band. The optimistic calculations let everyone
choose their best value between H and B, including keeping B.

| Scenario | Below 800 | 800–999 |
|---|---:|---:|
| Required half of H gain | 87.63 | 67.47 |
| Original people, ideal sizes | 33.33 | 17.72 |
| Same count, best eligible people and sizes | 49.21 | 28.91 |
| Hindsight thresholds that exclude protected players | 53.97 | 10.12 |
| All eligible, free choice of people and sizes | 176.19 | 153.64 |

With a separate threshold in each held fold and B display, the
largest prefix before the first protected score contained just
19 and 25 beginners respectively. This bound applies only when
the admitted prefix itself must exclude every protected person.
It allows hindsight and ignores minimum support. The original
rule admitted some protected people, so it could select more
players in the second band. Raw targets required at least 22 and
94 players and the safe prefix gains were only 54.25 and 10.72.

The last row shows that H sometimes permits useful changes.
The obstacle is identifying enough of the right players without
harming the others. Stop adjusting the matched rule. Before
another fit, check whether independent evidence outside the E402
features can distinguish a helpful correction from a harmful one
when both B and H are similar. Overall accuracy gains alone are
insufficient. These exposed histories do not establish future safety.

## Verification

Two clean exports of `eaa7d72f` reproduced E402 and independently
verified a second held reconstruction in each run. Feature, fit,
calibration, prediction, receipt and result hashes matched. Each
export passed five synthetic tests and checked prefixes against
direct comparisons. Study stages took 49.2 and 49.3 seconds on
one logical CPU. Four retained JSON files total 115,659 bytes.
[Rerun](plan.md#verification) at the frozen revision. No new
game collection, engine searches or production changes.
