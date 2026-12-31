# E330 · Reference and exceptional-game comparisons

2026-12-31 · [Plan](plan.md) · [Sample](../../datasets/D025-population-histories/README.md) · [Interactive comparison](report.html) · [All comparisons](test-results.json)

**Reject the primary blend.** Below 2000, averaging ordinary
quality with the three largest weighted drops ranked contrasting
games 3.70 percentage points worse than E313. The paired 95% interval
was −5.50 to −1.96 points. Using a fresh peer reference alone did
little. Giving larger mistakes more weight across the whole game
(RMS) looks more promising and needs an independent test.

## What counts as a better game

Use 30,000 June general games as the new reference. Compare the
same player's August games with a gap of at least five percentage
points in the rate of adverse decisions from the independent
[legal audit](../E324-peer-visibility/RESULT.md). Take one pair per
player for each comparison. Give a point for ranking the cleaner
game higher, half for a tie on the 50-point grid and zero for a
reversal. Restore natural sampling weights, exclude targeted extras
from general numbers and keep subgroups separate. Rows overlap.
Percentages are weighted. Player counts are unweighted.

| Below 2000 | Pairs | Account | Current SF19 | E313 | Fresh arithmetic | Three worst | Primary blend | RMS |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| All contrasts | 2,130 | 47.50 | 59.90 | 63.90 | 63.55 | 56.77 | 60.19 | 66.31 |
| Same result | 947 | 48.78 | 57.08 | 59.86 | 59.71 | 57.30 | 59.84 | 62.20 |
| Exceptional contrast | 372 | 47.52 | 62.99 | 66.07 | 65.74 | 51.68 | 58.97 | 70.32 |
| Mate | 547 | 45.92 | 60.89 | 67.93 | 66.97 | 58.63 | 63.08 | 68.57 |
| Realized material | 949 | 48.98 | 54.43 | 56.04 | 55.88 | 61.61 | 61.29 | 57.88 |

The primary had full matched support for the all, same-result and
exceptional rows. Effective sample size was 1,743 for all contrasts.
Freezing the account rating throughout each triple still left a
3.13-point loss. The blend lost 4.83 points at 1400–1799 and
7.10 [3.21, 11.18] in exceptional pairs. Its combined rate of
correctly directed exceptional flags fell 0.81 points. Realized
material improved by 5.25 [2.68, 7.80], insufficient to justify the
other losses. No change to Peers, accuracy, engine or display.

## Why replicate RMS

A weighted root mean square of quality deficits emphasizes large
errors without discarding the other decisions. RMS used the same
engine observations. Its 300-point swings occurred on 10.91% of
supported games below 2000. Correctly directed exceptional flags
averaged 8.80% against 8.79% for E313. That tiny difference could
easily reverse. Better ordering alone does not demonstrate reliable
recognition of exceptional performance. The legal audit can penalize
a sound sacrifice and misses many strategic considerations. It cannot
establish human agreement, account strength or a precise Elo value.
Keep the [blind review](../../RATING-REVIEW.md) separate.

## Reproduction

The [June fit](train.json) and [independent repeat](train-replay.json)
matched before [August evaluation](test.json) and [replay](test-replay.json).
See those receipts for commands, source revisions, engine, reference
and output digests. Both use the same E325 cached observations.
August covered 383,004 decisions with 61 public parity checks.
Paired intervals used 5,000 fixed-mix player draws. The failed
primary remains the primary. Test RMS unchanged against E313, current
SF19 and the June arithmetic score in a separate sample.
