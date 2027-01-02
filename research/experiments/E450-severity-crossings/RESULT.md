# E450 · The shared centipawn curve accounts for most severity differences

2027-01-02 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json) · [Receipt](train-receipt.json)

**Investigate the mapping from evaluations to expected points.**
The engines recommended the same move in 220 of 267 cases where
only SF19 cleared both 0.30 loss tests. In 261 of 267, SF18's own
win/draw/loss (WDL) calculation also reached 0.30 and only its
centipawn-based conversion missed. The same formula maps different
evaluations to different expected points. This does not establish
that either engine or either conversion is right.

## Separate the two tests

Both builds used 250,000 nodes, the same history and restricted
played-move checks. Only the 1,318 early decisions originally selected
by SF19 at 20,000 nodes were examined. These are counts across samples,
without population weights. Calculations use the [research scales](../E441-severe-recovery/severe.mjs)
and [scoring functions](../../../lib/public-scoring.js).

| Loss ≥0.30 | SF19 alone | SF18 alone | Both | Neither |
|---|---:|---:|---:|---:|
| Engine WDL expected score | 8 | 24 | 1,267 | 19 |
| Fixed logistic curve on centipawns | 280 | 2 | 969 | 67 |
| Require both tests | 267 | 9 | 960 | 82 |

Best moves agreed in 1,139/1,318. In the 267 SF19-only cases,
SF18 missed just the curve in 261, just WDL in one, and both in
five. It still reached 0.25 on both scales in 191. In the nine
reverse cases SF19 missed just the curve in one, just WDL in seven,
and both in one. Eight had the same best move. This asymmetry can
reflect the original selection and the builds' different score scales.

| 800–999 | SF19 alone | Same best move among those | SF18 missed only the curve |
|---|---:|---:|---:|
| Calibration | 13 | 8 | 13 |
| General fit | 22 | 19 | 21 |
| Supplement | 23 | 22 | 23 |

Among the 1,047 selections without E448's immediate tactical event,
252 cleared both tests only on SF19. SF18 missed only the curve in
247 of those. In the general fit intermediate bands the corresponding
counts were 86/87 and 75/78. This effect extends beyond beginners.

## Where the score difference enters

On the SF19-only cases, start with the SF18 evaluation pair. Replace
either the best-move or played-move evaluation with the SF19 value,
keeping both probability scales together. These arithmetic checks
describe which values matter at the cutoff. The mixed scores are
not real searches.

| Which substitution suffices | All 267 | Same best move, 220 | Different best move, 47 |
|---|---:|---:|---:|
| Played only | 196 | 159 | 37 |
| Best only | 28 | 27 | 1 |
| Either | 13 | 11 | 2 |
| Both necessary | 30 | 23 | 7 |

Giving half credit in the last two rows assigns 217.5/267 of the
threshold changes to the played evaluation, 176/220 among same-move
cases. In those 220 cases SF19 valued the played move lower in
206, by an average of 123.11 centipawns across all 220. Its best
evaluation was higher by 23.20 on average across the 219 numeric
pairs. The played endpoint added 0.0741 to the average loss gap on
the fixed curve but only 0.0085 on WDL. These are selected differences.
Do not subtract a constant from SF19 scores or assume a centipawn
means the same thing across builds.

## Reproduction and next action

Two clean exports of `6aa9320c` independently verified the admissions,
selected histories, exact query identities, restrictions, legal moves,
reused proof bytes and the E448 and E449 results. Five tests passed per
export. Runtimes were 38.97 and 38.84 seconds on one logical CPU. Four
JSON files total 166,714 bytes. [Rerun](plan.md#verification) from the
earlier evidence. No new searches, test access or production edits.

Test whether WDL-only selection would add useful cases or trigger
unnecessary warnings. Use all E448 unscored histories, including those
with no original selection. Distinguish newly selected games from
earlier move choices in already flagged games, consider the immediate
legal evidence independently, and check cleaner-game exposure in each
band. Reuse E449 only for exact position matches. Greater agreement
on the selected sample cannot establish safety on additional moves.
