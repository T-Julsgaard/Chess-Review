# E444 · Equal feedback volume erased the apparent beginner advantage

2027-01-02 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json) · [Receipt](train-receipt.json)

**Stop pursuing transition width as the explanation for better game
selection.** At 800–999, the fixed E440 rule and a stricter cutoff on
the original E377 ranking put exactly the same number of low flags on
the tactically worse game in each June sample. There was no observed
advantage in that band. This does not establish equivalence.

## Matching low flags only on games we can judge

The control gets exactly the same number of low flags among paired games
in each starting band. It chooses E377 lows with the smallest maximum
percentile across both scales. A replacement counts one flag unique to
each approach. A zero replacement count means identical selections.

| Sample | Rating | E440 worse / flags | Control worse / flags | Replacements | E440 excess per 100 flags, 95% limits if available |
|---|---|---:|---:|---:|---:|
| Calibration | Below 800 | 3 / 6 | 3 / 6 | 0 | 0 |
| General fit | Below 800 | 6 / 11 | 6 / 11 | 0 | 0 |
| Supplement | Below 800 | 5 / 10 | 6 / 10 | 1 | −10 |
| Calibration | 800–999 | 22 / 25 | 22 / 25 | 0 | 0 |
| General fit | 800–999 | 27 / 32 | 27 / 32 | 1 | 0 [0, +4] |
| Supplement | 800–999 | 16 / 20 | 16 / 20 | 2 | 0 [0, +5] |
| Calibration | 1000–1399 | 74 / 104 | 74 / 104 | 6 | 0 [−3.00, +3.49] |
| General fit | 1000–1399 | 273 / 371 | 272 / 371 | 32 | +0.27 [−1.88, +2.14] |
| Calibration | 1400–1799 | 42 / 56 | 42 / 56 | 0 | 0 |
| General fit | 1400–1799 | 194 / 259 | 194 / 259 | 0 | 0 |

At 800–999, 13 of 38, 23 of 55 and 22 of 42 E440 lows fell outside the
judged pairs, respectively. Matching all games in [E443](../E443-peer-crossfit/RESULT.md)
made the general comparison look one useful flag better (27 vs 26).
Matching judged games removes that difference. Both general samples
passed the support and intermediate point checks but failed the two
beginner advantage checks. The reduction of useful feedback relative
to the full original rule remains a separate problem.

On exceptional contrasts at 800–999 the respective volumes were
only 2, 8 and 5, with every flag on the worse game for both rules.
At 1000–1399 E440 missed one relative to control in calibration
(18 vs 19 of 25) and gained one in general fit (61 vs 60 of 84).
No reliable improvement. Intervals use 5,000 complete-player draws,
reselecting the control in every draw with fixed reference tables.
Absent intervals indicate limited support or degenerate draws. The
samples share reference information. This diagnostic uses tactical
ordering to select judged games and does not provide deployable cutoffs
or estimates of strength error.

## Verification and next action

Two clean exports of `a1dfee79` verified the inherited cache pairs,
reproduced prior flag counts and yielded identical receipts and results
in 39.84 and 40.39 seconds on one logical CPU. Six synthetic tests passed
per export. Four retained JSON files total 80,577 bytes. [Rerun](plan.md#verification)
from E441 and E443. No engine work, downloads, independent tests or
production changes.

Before building a new switch, test whether an additional signal changes
the ordering at a fixed volume. Compare the mean joint expected-point
loss across contested decisions with the original percentile ranking.
E441 tested a binary rule for repeated severe errors. A continuous mean
includes less severe errors and measures their cost across opportunities.
Check low support and the same two intermediate bands. Keep calibration
and fit separate and retain E443's absolute safeguards.
