# E394 · A wider search changes the earlier lines

2027-01-01 · [Plan](plan.md) · [Results and run hashes](results.json)

**Reject the exact-extension rule.** None of 148 paired decisions
preserved the first two lines exactly when a third line was requested.
Repeating the original two-line request reproduced all 148 pairs.
Both engines gave this pattern. The display categories and grades
on these controls did not change. Additional build tags alone would
not have allowed a single full game through the [E390 guard](../E390-line-upgrade/RESULT.md).

| Ordinary panel | Decisions | Exact after widening | Top move changed | Score changed | Exact on two-line repeat |
|---|---:|---:|---:|---:|---:|
| SF18 depth 10 | 66 | 0 | 26 | 64 | 66 |
| SF19 Lite depth 10 | 66 | 0 | 20 | 64 | 66 |
| SF18 depth 16 | 8 | 0 | 3 | 4 | 8 |
| SF19 Lite depth 16 | 8 | 0 | 0 | 4 | 8 |

Changes overlap. A line includes more than its first move and
evaluation. The explicit hash-clear and readiness control reproduced
the ordinary same-width outputs on all 18 decisions for each build
and width. Widening with those resets still preserved zero pairs.
The controls reuse positions. Do not count them as more games.

The next design should check the saved version against what the tab
opened under the write lock. Validate engine identity, position and
request separately. Treat two and three lines as different search
results. Avoid combining scores from different searches into a single
ranking. Preserve the primary and do not silently replace another
tab's changes. No such change has been made to the extension.

## Verification

Two single-CPU executions at `db41581f` in `run-iAZdUr` and
`run-4qp1Bv` each completed 46 passes with both packaged engines.
The offline checker reproduced identical hashes and summaries from
the checkpoints. Five synthetic tests passed. Four constructed
fixtures were used at depth 10 and only the rook fixture at depth 16.
The real engine replies were replayed through the classifier outside
the browser. These counts cannot estimate the prevalence of changed
grades or save conflicts in user games.
