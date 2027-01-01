# E411 · Widening downward cannot cover enough beginners

2027-01-02 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json)

**Stop testing uniform downward expansion.** With the point and
upper endpoint unchanged, even perfect selection would cover at most
48 of 63 below 800. The 85% target needs 54. At 800–999 there is
room to reach 329 of 363 against a target of 309. Of the 17 shared
expansions on the 50-point grid, only doing nothing kept both
intermediate groups' interval scores as good as the clock-free
comparison. No shared choice met the combined requirements.

## What the width limit permits

Use the same held predictions for all 10,000 general June histories
as [E410](../E410-pace-ranges/RESULT.md). Each range contains the
rounded three-game point. Width is capped at 800. The initial range
uses timing where supported. The reference is the exact blitz rating
before game three. A low miss means this rating lies below the range.

| Rating | Players | Initial coverage count | Low misses | Reachable by widening | Additional low misses requiring an upper cut | Coverage ceiling with top fixed | Required |
|---|---:|---:|---:|---:|---:|---:|---:|
| Below 800 | 63 | 27 | 36 | 21 | 15 | 48 | 54 |
| 800–999 | 363 | 250 | 113 | 79 | 34 | 329 | 309 |
| 1000–1399 | 2,902 | 2,605 | 291 | 201 | 90 | 2,806 | 2,467 |
| 1400–1799 | 4,118 | 3,923 | 77 | 69 | 8 | 3,992 | 3,501 |
| 1800–1999 | 1,496 | 1,328 | 5 | 5 | 0 | 1,333 | 1,272 |
| 2000–2499 | 1,058 | 820 | 0 | 0 | 0 | 820 | 900 |

Below 800, leaving every upper endpoint intact requires a cap of
at least 850 for 85% coverage. Keeping the 800 limit would require
cutting at least six upper endpoints by 300 points in total, even
with the correct 21 expansions already chosen. At 800–999 the
minimum is zero upper cuts. None of the 426 beginner ratings
is mathematically unreachable if both endpoints can move.

At 2000–2499 all 238 misses are above the range. Lowering its
bottom cannot fix them. One high miss cannot fit at all within 800
while keeping the point. Across all players the two-sided ceiling
is 9,999. These ceilings assume knowledge of the answers and do
not establish which ranges should change on new games.

## Why a shared adjustment fails

Score is width plus 20 times distance outside. Lower is better.
Intermediate scores without timing are 838.46 and 764.51 respectively.
The zero row shows the timed ranges. Expansion stops at width 800.

| Downward expansion | Covered below 800 | Covered 800–999 | Score 1000–1399 | Score 1400–1799 | New intermediate ranges extending below 1000 |
|---|---:|---:|---:|---:|---:|
| 0 | 27 | 250 | 825.7 | 749.7 | 0 |
| 50 | 34 | 287 | 802.6 | 783.4 | 614 |
| All available room | 48 | 329 | 840.2 | 837.5 | 1,460 |

One step helped 44 additional beginners and improved the score at
1000–1399. At 1400–1799 the extra width cost more than the 35
additional covered ratings saved. New ranges extending below 1000
are counted against the timed baseline. They are possible beginner
suggestions, even if the actual rating is still covered. Requiring
at least the clock-free coverage and no increase in suggestions
also yielded zero qualifying policies meeting the beginner targets.

Keep point estimates unchanged. The next useful test is whether a
model can select individual changes to both endpoints while charging
for newly missed high ratings. Require improvement against the
matched comparison in each intermediate band and keep tracking new
misses separately. Repeating shared expansions cannot answer this.

## Verification

Two clean exports of `3dc8d693` reproduced E410 source and timing
checks, forecasts, full results, scores and coverage. Each passed
five synthetic checks, including independent enumeration of legal
endpoints at grid boundaries. Study times were 62.49 and 62.46
seconds on one logical CPU. Four retained JSON files total 122,679
bytes. [Rerun](plan.md#reproduction) with the E410 cache. No new
searches, evaluation data or production changes. Only 63 players
below 800, short of the 100 required for confirmation.
