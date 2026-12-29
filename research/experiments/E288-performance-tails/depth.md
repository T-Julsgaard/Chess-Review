# Separate check of the shipped SF18 peer path

[Predeclared diagnostic](depth-plan.md) on previously exposed D004
validation and test data. From 1,013 games with depth scores, 970 were
decisive and 960 met the rating and gap criteria. All 960 had support
for both methods. This compares **two opponents in the same game**.
The main study compares two games by the same person. Do not combine them.

| Engine and method | Winner ranked higher | Ahead ≥20 points | Winner in bottom fifth | Loser in top fifth |
|---|---:|---:|---:|---:|
| SF19 with rating | 851 → 868 | 320 → 469 | 126 → 128 | 74 → 62 |
| SF19 Moves only | 732 → 870 | 327 → 462 | 123 → 136 | 118 → 54 |
| SF18 with rating | 819 → 869 | 570 → 489 | 75 → 124 | 62 → 59 |
| SF18 Moves only | 770 → 870 | 342 → 477 | 131 → 127 | 96 → 64 |

All cells show current → proposal, out of 960. The shipped SF18 peer
method uses depth-16 game accuracy. The proposed rank uses fixed-node
evidence. The change includes search budget. More winners ranked above
their opponents, but **81 fewer** cleared the 20-point margin on SF18
with rating and **49 more** fell in the bottom fifth. An apparent
improvement in ordering can hide reduced separation.

When either build flagged an extreme under the peer method, both agreed
on the same extreme in 353/1,088 cases currently and 643/861 under the
proposal. The proposals share a search budget and formula. Agreement
alone cannot validate either label. See [results](depth-results.json),
[run](depth-test.json) and [replay](depth-replay.json).

[Return to E288](RESULT.md) · [Diagnostic plan](depth-plan.md)
