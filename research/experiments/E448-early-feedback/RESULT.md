# E448 · Early engine losses localize some tactical events

2027-01-02 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json) · [Receipt](train-receipt.json)

**Keep the rule in research.** At 800–999, both general samples
passed the matched comparison but missed the requirement that half
the selected decisions have direct tactical corroboration. A large
engine loss can be real even without an immediate capture or mate
event. No numerical ratings were generated, changed or inferred.

## What did the selected move show?

All 3,295 games below 1800 without an E377 score were replayed,
including games outside the tactical pair. Select the first of
the first ten decisions where both engine-derived expected scores
fell at least 0.30. At that exact move, independently check for
an avoidable immediate mate offer, missed mate in one, or avoidable
material exposure realized by the next reply. Each move counts once.

| Sample | Rating | Unscored games | Selected | Corroborated | Matched decisions | Excess over same-game controls, points |
|---|---|---:|---:|---:|---:|---:|
| Calibration | Below 800 | 54 | 29 | 7 | 23 | +14.53 |
| General fit | Below 800 | 51 | 25 | 7 | 19 | +15.79 |
| Supplement | Below 800 | 71 | 33 | 7 | 25 | +18.00 |
| Calibration | 800–999 | 198 | 94 | 22 | 67 | +26.00 [+15.64, +37.11] |
| General fit | 800–999 | 200 | 89 | 15 | 70 | +20.00 [+11.43, +29.85] |
| Supplement | 800–999 | 219 | 112 | 29 | 86 | +22.73 [+14.08, +31.57] |
| Calibration | 1000–1399 | 298 | 129 | 33 | 100 | +23.00 [+14.77, +32.10] |
| General fit | 1000–1399 | 1,073 | 411 | 88 | 317 | +20.66 [+16.13, +25.18] |
| Calibration | 1400–1799 | 182 | 61 | 9 | 53 | +10.94 [+3.16, +20.70] |
| General fit | 1400–1799 | 949 | 335 | 54 | 279 | +12.90 [+8.87, +17.19] |

At 800–999, 18/67, 14/70 and 20/86 selected moves with controls
were corroborated vs mean control rates of 0.87%, 0% and 0.53%.
Controls were other early decisions within 0.10 on each scale
before the move. Limits use 5,000 whole-player draws including
abstentions, with 63, 63 and 79 matched contributors. On **all**
selected moves the rates were 23.4%, 16.9% and 25.9%. Taking the
largest loss instead of the first only changed these counts to
23, 16 and 31. The legal audit can miss tactics, compensation,
positional errors and attacks that take more than one reply.

## Exposure and missing evidence

At 800–999 the selected cleaner / worse game counts were 13 / 39,
12 / 37 and 14 / 53. Exact corroboration reduced them to 1 / 14,
0 / 9 and 2 / 17. Where both paired games had at least 20 choices,
selection was 6 / 11, 4 / 10 and 7 / 17. Within the E447 confirmed
opportunity failure subgroup, 12/68, 10/60 and 22/85 selected moves
were corroborated. All three groups passed the direction checks
on general paired counts, including the two intermediate bands
where available. A real mistake on the cleaner game is possible.
Tactical selection and corroboration draw on overlapping legal
features. These counts cannot establish a false-positive rate.

Full per-scale replay resolves [E447](../E447-missing-comparisons/RESULT.md)'s
ambiguous gate counts. At 800–999, 133, 118 and 138 games failed
only the ten-opportunity test, 44, 57 and 54 only the five-position
test, and 21, 25 and 27 both. A long game alone cannot guarantee
rating evidence. All samples are June development histories.

## Verification and next action

Two clean exports of `daabf62a` reproduced E447, the legal and
engine traces and all outputs. Six tests passed in each. Times were
90.65 and 89.16 seconds on one logical CPU. Four JSON files total
159,307 bytes. The two identical 1,786,048-byte event caches remain
ignored under `research/runs/E448/17219c7e51c247f89f6f024f4d0c82ba`.
[Rerun](plan.md#verification) from E441 and E443. No engine searches,
downloads, independent tests or production changes.

Check deeper searches on the exact selected positions without filtering
by tactical corroboration. Compare confirmed and unconfirmed selections,
including positions where the played move becomes best. Preserve the
game history and restricted played search. A deeper engine remains a
correlated stability proxy and cannot certify a teaching judgment.
