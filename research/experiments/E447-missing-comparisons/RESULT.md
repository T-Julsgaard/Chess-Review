# E447 · The tactically worse game is more likely to lack a score

2027-01-02 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json) · [Receipt](train-receipt.json)

**Prioritize the evidence excluded by the experimental Peers rule.**
In all three 800–999 groups, the worse game in a judged pair was
roughly twice as likely to lack a score. The gap also appeared in both
general samples at 1000–1399. These are E377 support decisions on
D025 blitz histories. They do not measure production failure rates or
prove that unsupported games should receive low ratings.

## Missing within the same player's pair

The middle columns are disjoint. The gap is the percentage of all
judged pairs missing the worse game minus the percentage missing the
cleaner game. Both-missing pairs contribute zero. Limits use 5,000
paired draws of players conditional on selection by the tactical audit.

| Sample | Rating | Pairs | Cleaner only missing | Worse only missing | Both missing | Gap in points |
|---|---|---:|---:|---:|---:|---:|
| Calibration | Below 800 | 38 | 8 | 11 | 5 | +7.89 |
| General fit | Below 800 | 48 | 9 | 15 | 3 | +12.50 [−8.33, +31.25] |
| Supplement | Below 800 | 61 | 6 | 17 | 9 | +18.03 [+3.28, +32.79] |
| Calibration | 800–999 | 232 | 24 | 51 | 14 | +11.64 [+4.31, +18.97] |
| General fit | 800–999 | 255 | 25 | 64 | 11 | +15.29 [+8.24, +22.35] |
| Supplement | 800–999 | 260 | 25 | 66 | 14 | +15.77 [+8.85, +22.69] |
| Calibration | 1000–1399 | 459 | 32 | 87 | 15 | +11.98 [+7.63, +16.34] |
| General fit | 1000–1399 | 1,759 | 142 | 288 | 42 | +8.30 [+5.97, +10.57] |
| Calibration | 1400–1799 | 349 | 23 | 36 | 5 | +3.72 [−0.57, +8.31] |
| General fit | 1400–1799 | 2,037 | 127 | 235 | 26 | +5.30 [+3.39, +7.12] |

At 800–999, counting both-missing pairs on each side gives 65 vs 38,
75 vs 36 and 80 vs 39 missing worse vs cleaner games. On the exceptional
subset the gaps were +22.50 [+7.50, +40.00], +19.57 [+4.35, +34.78]
and +21.05 [+7.02, +36.84] points. The ordering comparison among
scorable pairs in [E446](../E446-within-player-order/RESULT.md) is
therefore selective. The direction of bias in its agreement rate is
unknown because the missing orders were never observed.

## What the evidence can explain at 800–999

[D025 enrollment](../E325-population-histories/plan.md) already requires
ten nonforced choices per side. Zero shorter games is a design constraint.
The short-game check is an invariant here. It cannot say anything about
short games outside this sample. The experimental rule separately needs
ten choices on each scale where the best expected score is at least
0.10. Once a player falls far behind, many further choices may not count.

| Sample | Unscored / all games | Confirmed ten-opportunity failure | Unclear gate | Incomplete pairs | Both games ≥20 choices | All missing gates confirmed in pair |
|---|---:|---:|---:|---:|---:|---:|
| Calibration | 198 / 966 | 126 | 72 | 89 | 25 | 55 |
| General fit | 200 / 1,074 | 117 | 83 | 100 | 29 | 53 |
| Supplement | 219 / 1,107 | 137 | 82 | 105 | 41 | 67 |

The final two columns overlap. At least five joint contested positions
certify both five-position requirements. With fewer, the saved arrays
cannot distinguish the failing scale or rule. The 20-choice criterion
was met in at least 20 incomplete pairs in each sample.

Mean adverse-move rate gaps between paired games were 10.74 vs 12.22,
11.54 vs 12.08 and 10.38 vs 13.17 points for complete vs incomplete
comparisons. Among unscored worse games, joint expected-point loss
of at least 0.30 in the first ten decisions occurred in 39/65, 37/75
and 53/80. The corresponding unscored cleaner counts were 13/38,
12/36 and 14/39. A realized material loss was recorded in 49/65,
55/75 and 64/80 unscored worse games, vs 9/38, 9/36 and 11/39
unscored cleaner games. Audit indicators overlap. Adverse rates depend
on length, the same audit selects the pairs, and sacrificial play can
be misread. The evidence supports studying early decisive errors.
It cannot label individual unsupported performances with certainty.

## Verification and next action

Two clean exports of `43b5640b` reproduced E444–E446 and gave identical
receipts, results and normalized records. Six tests passed in each.
Times were 55.67 and 57.69 seconds on one logical CPU. Four JSON files
total 145,401 bytes. [Rerun](plan.md#reproduction) from E441 and E443.
No engine searches, downloads, independent tests or production edits.

Test whether strong early evidence can support feedback on a decisive
mistake while still withholding an unreliable numerical estimate.
Evaluate only unsupported games. Report long games separately, check
the opportunity failure subgroup, measure extra cleaner-game flags,
and leave supported scores unchanged. Do not equate a single mistake
with low long-term strength.
