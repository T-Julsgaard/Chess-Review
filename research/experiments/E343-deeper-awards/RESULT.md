# E343 · Deeper checks changed final Brilliant decisions

2027-01-01 · [Plan](plan.md) · [Results](results.json) · [Main](main.json) · [Replay](replay.json) · [Bindings](code.json) · [Observations](observations.json.gz)

**All nine exploratory checks passed.** Replacing 20,000-node
evidence with 200,000-node evidence reduced final award differences
from a 1,000,000-node reference by 45% on the selected August
positions. The reference uses the same engine. It does not settle
whether a move deserved the award. The E333 preliminary totals
were known before this study. Verify on a separate panel before
considering any change to the extension.

## Final labels after book and tactical checks

Of 1,279 screened decisions in 1,126 games by 1,021 people, 1,034
had identical routing and verification conditions at all budgets.
No label was assigned to those decisions. All 245 remaining cases
went through the application classifier under all three budgets.
None remained unresolved. The table counts differences against the
deepest result in the complete screened set. Bands are based on
the first recorded rating, with no sampling weights.

| Sample | Decisions | 20k differences | 200k differences | Repaired | Introduced |
|---|---:|---:|---:|---:|---:|
| All selected | 1,279 | 140 | 77 | 91 | 28 |
| Below 2000, including extras | 1,159 | 121 | 65 | 81 | 25 |
| Below 800, natural | 67 | 5 | 2 | 3 | 0 |
| 800–999 | 215 | 15 | 10 | 8 | 3 |
| 1000–1399 | 364 | 40 | 19 | 27 | 6 |
| 1400–1799 | 364 | 47 | 25 | 34 | 12 |
| 1800–1999 | 136 | 14 | 8 | 9 | 3 |
| 2000–2499 | 120 | 19 | 12 | 10 | 3 |
| Extra beginners | 13 | 0 | 1 | 0 | 1 |

Surplus awards relative to the reference fell from 96 to 47.
Missing awards fell from 44 to 30. Repairs touched 91 players and
new disagreements touched 28. Two players and one game occurred in
both sets. Net repairs per 100 players with a selected decision were
6.17 [4.21, 8.13] overall and 6.02 [3.98, 8.06] below 2000, from
5,000 player-cluster draws. Excluding extras gave 57 net repairs
below 2000. Restricting to offers retained after the E332 check
correction gave 64 net repairs overall. This restriction cannot
detect offers added by changing that rule.

Of the preliminary 98 repairs, 76 survived to the final label.
Of 30 preliminary regressions, 26 survived. Previously agreeing
screens accounted for another 15 repairs and two regressions.
This is why the preliminary 47% reduction alone was insufficient.
No prevalence or total number of Brilliant awards can be inferred.

## Reproduction and follow-up

Both sequential exports at `e9b44b40` used the D001 D002 guarded
test snapshot, E297 exclusion cache, D025 August frames and E333
and E334 evidence. Each ran 19 synthetic checks and used one
single-thread worker. Both needed 48 original primary requests
and 108 depth-16 verifications. No deeper-budget search was repeated.
The one recovered primary and all final gates matched. Pilots
projected 454 and 490 seconds. Runs took 485 and 487 seconds and
matched code, receipt, engine, input, 80,807-byte compressed proof,
decoded proof and aggregate hashes. Use [run.ps1](run.ps1) with
`-Revision` and the full commit hash. Do not equate this isolated
audit with per-review latency. Next, reproduce the final comparison
on other players with all classification rules fixed.
