# E302 · When zero further loss raises an estimate

2026-12-30 · Reproduced · **The effect is common in SF19 contextual estimates. Do not apply a blanket reduction.**

[Plan](plan.md) · [Finding](../../findings/F046-zero-opportunity.md)
· [Aggregate results](results.json) · [Synthetic example](../E301-short-reviews/report.html)

Among 4,500 general games, 381 (8.5%) met the strict SF19
condition below. Of those, 326 had at least ten nonforced decisions
before the final stretch. **All 326 rose by at least 100 points**
when those final decisions were included in the contextual
calculation. The median rise was 300. In 140 the number moved
from at or below the rounded account rating to above it.
On the same 326 games, Moves only rose in 56 and fell in 211.

The earlier estimate is a sensitivity check. We have no ground
truth for a single-game performance. The formulas and reference
were calibrated on complete games. We know the arithmetic effect
of including these turns. We do not know that the earlier estimate
is more accurate. This development set is unsuitable for a final
independent test or claims about all extension users.

## How we counted

Paired fixed-node [D017 development games](../../datasets/D017-longer-history/README.md)
from E298, first three games of 2,215 focal players below 2500.
General first, then extra lower bands. Count each game once per
build. Each person appears three times. Starting bands overlap the
general sample. No additional engine calls.

- **Drop** means at least one nonforced turn with estimated
  expected points at least 0.35 before the move and at most
  0.10 after. Recovery means a later nonforced turn where the
  best move offered at least 0.25 after the first drop.
- **Any ending** is a final stretch of at least three nonforced
  decisions where even the best move had exactly zero expected
  points according to that engine at that budget. Forced replies
  are excluded. This does not imply a forced loss.
- **Strict** also requires a drop immediately before this
  stretch and that the stretch accounts for at least 25% of
  decisions. An earlier recovery followed by a new drop is possible.
  **Relaxed** uses at most 0.10 in the final stretch. It cannot
  support a claim of zero further opportunity. No outcome in
  the condition. The actual result is checked afterwards.

SF19 / SF18. Counts are games. Both is the strict intersection.

| Group | Games | Drop | Recovery | Any ending | Strict | Both | Relaxed |
|---|---:|---:|---:|---:|---:|---:|---:|
| All | 6645 | 4605 / 4284 | 3386 / 2991 | 1953 / 1892 | 621 / 529 | 456 | 1066 / 984 |
| General | 4500 | 3060 / 2833 | 2234 / 1960 | 1336 / 1298 | 381 / 336 | 284 | 684 / 637 |
| Below 800 | 171 | 140 / 125 | 103 / 92 | 63 / 62 | 25 / 14 | 14 | 41 / 32 |
| 800–999 | 852 | 624 / 598 | 470 / 420 | 270 / 262 | 119 / 97 | 85 | 173 / 167 |
| 1000–1399 | 1749 | 1224 / 1136 | 912 / 797 | 487 / 472 | 164 / 143 | 125 | 282 / 261 |
| 1400–1799 | 2568 | 1766 / 1679 | 1317 / 1179 | 733 / 716 | 215 / 195 | 165 | 381 / 359 |
| 1800–2499 | 1305 | 851 / 746 | 584 / 503 | 400 / 380 | 98 / 80 | 67 | 189 / 165 |

SF19 found 39,128 exact zeros in 211,096 decisions across 3,651
games. SF18 found 35,612 in 3,373. A drop often resolved later.
The engines disagreed on 238 of 694 games flagged by either
strict rule. Even among the 456 matches, two games were won and
14 drawn. The relaxed rule flagged 1,207 on either engine with
364 disagreements, 12 wins and 28 draws. Use language about what
the search could measure. Do not tell a player the game was over.

## What changes in the displayed number?

For every final stretch, recompute the existing formula up to
the last nonzero decision and then with all decisions. The total
expected-points loss must stay unchanged, as checked per game.
Adding zeros dilutes average loss. Moves only also considers
other features. Both estimates and the account comparison are
rounded to 50. Across the entire development sample, 229 / 180
prefixes for any ending and 115 / 79 for strict fell below ten
decisions. Moves only omits them from change counts. Context 10+
omits them as a sensitivity check. The final-at-or-above column
uses all valid final estimates in each row, even when a change
is unavailable. Cross means the earlier estimate was at or below
the rounded account value and the final one above it.

| Group and method | Compared | Up | Up ≥100 | Down | Down ≥100 | Cross | Final at or above | Median change |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Any SF19 context | 1953 | 1923 | 1705 | 0 | 0 | 744 | 1206/1953 | 200 |
| Any SF19 context 10+ | 1724 | 1694 | 1476 | 0 | 0 | 557 | 1005/1724 | 200 |
| Any SF19 moves | 1724 | 318 | 154 | 1060 | 591 | 34 | 892/1953 | -50 |
| Any SF18 moves | 1712 | 343 | 153 | 1036 | 638 | 30 | 851/1892 | -50 |
| Strict SF19 context | 621 | 621 | 620 | 0 | 0 | 300 | 407/621 | 300 |
| Strict SF19 context 10+ | 506 | 506 | 505 | 0 | 0 | 210 | 311/506 | 300 |
| Strict SF19 moves | 506 | 94 | 45 | 324 | 228 | 13 | 286/621 | -50 |
| Strict SF18 moves | 450 | 91 | 50 | 297 | 226 | 10 | 233/529 | -100 |

SF18's primary depth-search contextual estimate cannot be
reconstructed from these fixed-node measurements. The SF18
rows represent Moves only. Do not project SF19's effect onto
SF18 context. Under 800, only 17 SF19 games met the strict
rule with ten earlier decisions. More dedicated sampling is needed.

## Decision and next step

No unconditional discount, no retroactive early estimate and
no inference about stable strength. A safer candidate is to show
the number of affected decisions and withhold a precise peer
claim when evidence is limited. Validate separately on new
players, including more below 800. For Moves only do not apply
the same correction. It often moved in the opposite direction.

[Main](test.json) and [clean replay](replay.json) at `fe30f16e`
each took about 228 seconds. Both reopened the guarded history
and confirmed the same paired observations, code, decisions,
receipt and aggregate SHA-256
`42076ca985b74c10aef59be5e75dd26ea1e8c45ab0bdeedda8af6bfcbdb25096`.
From the repository root with the E297 caches and verified
D001/D002 snapshot use PowerShell.

```powershell
$dir = 'research/experiments/E302-zero-opportunity'
node --test "$dir/*.test.mjs"
& "./$dir/replay.ps1" -Task study
```

[Replay](replay.ps1) runs training preflight and writes to a new
directory under `research/runs/E302`. No production changes.
