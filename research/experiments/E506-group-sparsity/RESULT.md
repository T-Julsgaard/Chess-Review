# E506 · Ordering contributes, but every timed shuffle clears the targets

2027-01-02 · [Plan](plan.md) · [Aggregates](train-results.json) · D025 June fit

**Pursue a training-only test of the ordering. Do not treat the
[E505](../E505-depth-capacity/RESULT.md) pass as predictive.**
All 5,000 timed reassignments met the four beginner requirements
when allowed to use the answers. The observed 800–999 gain still
exceeded every shuffle and both exact expectations, including a
comparison holding the number of selected players fixed in each
group. Plain also cleared this exploratory screen.

## What was shuffled?

Use the same 10,000 general histories and preserve each person's
three-game estimates, exact blitz rating before game three, eligibility,
safety and best common adjustment depth under E505. Within each
displayed rank, time control and clock availability group, shuffle
who occupies each position in the joint ordering. Preserve score
relationships and ties. Selection still requires knowing whether a
cut is safe for the person and for everyone with equally or more
favorable scores. A second control keeps the original selection
size in every group and randomly chooses among known safe people.

All values are mean absolute error saved against the three-game
direct average B across the whole stated band, including holds.
Shuffled values use exact expectations. Brackets give central 95%
ranges from 5,000 draws. Neither control is a practical prediction.

| Display gain | Actual order | Shuffled order [range] | Same count, random safe recipients | Required |
|---|---:|---:|---:|---:|
| Timed below 800 | 160.19 | 136.27 [118.13, 153.84] | 141.16 | 87.63 |
| Timed 800–999 | 108.66 | 86.92 [77.51, 96.71] | 96.16 | 67.47 |
| Plain below 800 | 141.14 | 112.16 [91.14, 133.21] | 120.19 | 87.63 |
| Plain 800–999 | 90.27 | 64.78 [55.57, 74.28] | 79.00 | 67.47 |

Timed at 800–999 gained 21.74 points above shuffled order and 12.50
above matched count. Raw gain was 107.95 versus 88.20 and 97.33.
Plain raw gain was 90.33 versus 66.42 and 80.77. Neither branch
had a shuffle reaching its observed displayed or raw 800–999 gain.
Plain met all four beginner requirements in 1,397 of 5,000 draws.
These comparisons condition on known answers, shared inputs and
the ability to select a different rule within every group.

## How much ordering is there?

| Quantity | Timed | Plain |
|---|---:|---:|
| Eligible / safe | 3,519 / 1,649 | 3,566 / 1,683 |
| Groups / groups containing both outcomes | 130 / 71 | 131 / 70 |
| Selected / expected under shuffle | 776 / 695.80 | 664 / 575.59 |
| Selected from singleton groups | 16 | 17 |
| Selected from entirely safe groups | 24 | 24 |
| Selected with no other person at least as favorable on all scores | 590 | 461 |
| Of these, selected in mixed groups | 566 | 438 |
| Pairs with one safe and one unsafe player | 71,171 | 75,990 |
| Safe higher / unsafe higher on comparable pairs | 6,126 / 4,326 | 9,081 / 6,679 |

Counts overlap. Only 14.7% of timed mixed-outcome pairs were
comparable. The safe player ranked higher in 58.6% of those
comparisons. At 1400–1799 all 49 selected timed players had no
other person dominating their scores. Actual and shuffled displayed
gains were 11.194 and 11.191. This is especially weak evidence for
recognizing which intermediate players to protect. No evidence here
repairs the additional nine timed violations against B.

## Next and reproduction

Test whether the favorable directions discriminate actual safe cuts
using only training players as references. Isolate out-of-fold
predictions, report unsupported groups and held errors, and compare
with a control of the same volume. Do not infer safety from the
absence of a comparable case.

[Main](train.json) and [replay](train-replay.json) reproduced
the E505 aggregate, original admissions and savings. All simulated
means agreed with exact expectations within the registered tolerance.
Frozen revision `31de6fdb04bc56dfd9180eb58781d039788f705a`, run
`0f0927956ba54249aa23d98fd3fc23bc`. One logical CPU for
63.825 and 63.583 seconds. [Receipts](train-receipt.json), results
and normalized records matched. The four JSON files total 134,370
bytes. All 788 tests and source and engine checks passed. No
deviations, production edits, engine calculations or July access.
