# E392 · Too few matched beginner games with usable clocks

2027-01-01 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json)

**Stop before estimating the effect.** The matched comparison between
players below 800 and at 1000–1399 needed 50 disjoint pairs. Its upper
bound fell from 54 to 49 after requiring usable timing and decisions.
The relationship between thinking time, predictability and rating
remains unknown. Keep the existing estimates unchanged.

## Why this matters

Among 8,960 general June training players below 2000, we sought
players with similar predictions from both current SF19 Moves only
and E315 direct, the same clock control and the same held half of the
choice model. Compare only game one. The primary question was whether
we could distinguish people whose current estimate was already low
or tied from people helped by a proposed cut. The beginner contrasts
were required as a separate test of specificity.

| Contrast | Maximum pairs before timing | After timing | Minimum |
|---|---:|---:|---:|
| Already low or tied vs helped | 1,107 | 1,099 | 100 |
| 1000–1399 vs below 800 | 54 | 49 | 50 |
| 1000–1399 vs 800–999 | 291 | 286 | 50 |
| 1400–1799 vs below 800 | 33 | 30 | Descriptive |
| 1400–1799 vs 800–999 | 243 | 240 | Descriptive |

These are separate capacities. They overlap across rows and cannot
be summed. Only 5,141 people in potentially informative cells needed
extraction. The second column after extraction conditions on that
screen. The maxima come from pairing the smaller group within each
cell. No matching algorithm could create the missing pair under these
conditions. No extra targeted people were added and no bins changed.

Both exports of `49ec105b` matched E383 and E346 admission checks,
source, prior records, training receipt and result hashes. The study
stages took 177 and 166 seconds. Nine synthetic tests passed per run.
No effect estimates, new games, searches or production changes.
