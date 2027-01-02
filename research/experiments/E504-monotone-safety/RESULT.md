# E504 · Joint cutoffs cannot recover both intermediate means

2027-01-02 · [Plan](plan.md) · [Aggregates](train-results.json) · D025 June fit

**Close cutoff tuning on this pair of scores.** Of 12,390,400
timed and 12,723,489 plain cutoff pairs, none preserved both E499
first-step beginner gains while matching or improving E414 rank R
in both intermediate groups on both scales. This failure precedes
the individual safety requirement.

## What was ruled out?

Use all eligible June fit histories. Give the first 50-point
displayed decrease only when both the [E503](../E503-first-step-safety/RESULT.md)
predicted safety and [E501](../E501-fixed-action/RESULT.md) predicted
benefit clear their thresholds. Timed uses summary plus clock benefit,
plain uses summary. Sweep all unique thresholds including empty and
full prefixes and preserve ties. Multiple pairs can select the same
players. Error is absolute distance to the exact blitz rating before
game three. Compare the same eligible players on raw and displayed
scales, holding everyone else at R.

| First-step test | Timed | Plain |
|---|---:|---:|
| Eligible players | 3,519 | 3,566 |
| Threshold pairs preserving both beginner groups | 4,049,160 | 4,685,075 |
| Also held both intermediate groups at least level | 0 | 0 |
| Fewest unsafe cuts with beginner gains preserved | 613 | 609 |
| Largest selection with no unsafe cuts | 2 | 0 |

Unsafe includes starting low or equal, a rounded tie, or worsening
either error. The two timed recipients with the highest safe joint
selection were one in each beginner band. The E499 timed reference
made 1,247 first cuts including 546 unsafe. Its below-800 display
gain of 50 points per eligible player requires helping all 58 there.
At 800–999 the reference gain was 40.392 across 316 eligible people.

## More flexible combinations

A rule favoring higher scores cannot accept one player and refuse
a player with equal or higher values on every score. Any unsafe
player therefore rules out all players they equal or exceed on every
coordinate. Taking all remaining players reaches the largest safe
selection. Each accepted cut has nonnegative gain on both scales,
so it also achieves the largest possible protected gains together.
It uses known answers and is only an upper bound on this sample.

| Timed monotone selection | Safe cuts possible | Below 800 gain | 800–999 gain | Minimum unsafe intermediate cuts to retain both beginner gains, lower bound |
|---|---:|---:|---:|---:|
| Safety score | 2 | 0.862 | 0.158 | 595 |
| Benefit score | 1 | 0.862 | 0.000 | 669 |
| Both | 2 | 0.862 | 0.158 | 580 |
| All E501 and E503 downward variants | 5 | 2.586 | 0.316 | 258 |
| All, independent by displayed R, time control and clock availability | 314 | 23.276 | 14.038 | 11 |

Gains are displayed points saved per eligible player. For the two
timed scores, unsafe intermediate rows alone block 57 of 58 safe
below-800 choices and 309 of 310 safe 800–999 choices. Even in
separate groups, they block 30 and 217 respectively. The plain
branch with every score and separate groups admits at most 216
safe cuts with gains of 20.492 and 9.851. It would require at
least 13 unsafe intermediate selections to retain beginner gains.

The lower bound counts how many unsafe intermediate selections
would be forced by each individual recipient. For a budget of k
such selections we optimistically keep every positive contribution
requiring at most k, dropping all negative contributions and ignoring
conflicts between selections. This cannot understate attainable gain.
It does not show that the stated minimum would suffice.

## Limits and next step

These are exact empirical comparisons for fixed out-of-fold scores.
They do not rule out different information, nonmonotone policies or
larger steps for fewer recipients. The full beginner goal is half the
benefit of history versus the three-game mean, with different targets
and denominators. Check that goal directly by giving each admissible
recipient the best possible depth of correction toward history and
measuring how much benefit would still be missing.

[Main](train.json) and [replay](train-replay.json) verified the frozen
forecast chain at `b799aa83512d19fe566849ed24bf77f7f79adc1e`, run
`e2c7fb165053422cbf21f120e010775b`. One logical CPU for
47.276 and 47.051 seconds. [Receipts](train-receipt.json), results
and normalized records matched. The four JSON files total 144,813
bytes. All 775 tests and source and engine checks passed. No
deviations, production edits, engine calculations or July access.
