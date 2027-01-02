# E456 · Relative performance and movement in the recorded rating

2027-01-02 · D025 June development · [E455](../E455-move-leverage/RESULT.md)

## Question

The learned Peers score slipped below 800 at the account conversion
and rounding stage. Does reporting a signed difference from each
game's own recorded rating preserve same-player tactical order?
E324 studied E313 ties. Here use all E454 pairs, frozen RMS and
learned curves, both displays, and chronological position. No
score changes, extra fitting, new engine searches or new months.

## Data

Reproduce the E452–454 aggregate hashes, fold exclusions and curves.
Verify paired E441 and E443 observations using E453's cache records.
Link their game results to each E453 history by order within role,
checking initial rating, tactical audits, sample, fold, E377 status
and E324 pair. D025 game order is chronological. Do not assume games
are consecutive, that a pregame rating movement is caused solely by
an earlier sampled game, or that winning defines a better performance.

## Methods

For both RMS and E454 use the existing softened continuous Peers
score s and exact pregame rating y. Keep the existing absolute nearest
50 clipped display as the reference for that curve. The primary
comparison uses 50 × round((s − y)/50), positive for above-account
performance. Use JavaScript rounding, including halfway cases.
Evaluate the difference of two separately displayed buckets, raw
deviation, and E324 whole peer percentile (1–99) as controls.
Include unconditional percentile, current Moves only and E315 Direct
ordering for context. Never use a recorded rating to compute a
Moves only prediction. Keep the distinction between performance
and rating accuracy. No new strength estimate.

Use E324 pairs and half credit for a tie, one pair per player. Show
gain, loss and reversal of strict wins. For signed differences count
how often they disagree with subtracting the two displayed ratings,
how many show zero and how often the number stays flat over three
games. Separate game groups by earlier vs later cleaner game,
earlier win vs loss vs draw, and the recorded difference favoring
cleaner, favoring worse, or neither. Also summarize adjacent sampled
games by earlier outcome across the full panel, including those
without a judged contrast. These associations do not measure causation.

Stratify by E454 sample and starting band. On all, incomplete,
exceptional, same-outcome and absolute pregame-gap ≥25 comparisons
use E452 paired 5,000 player draws for the learned relative display
versus learned absolute, RMS relative versus RMS absolute, learned
relative versus RMS absolute and learned relative versus RMS relative.
Advance the seeds from 456 in table order. Withhold limits for <40
contributors or degenerate draws. Report observed rates on the
other chronological and anchor splits. Use separate additions for
strictly tied absolute pairs, including how many resolved correctly
or incorrectly with the relative display.

For a signed performance display to merit follow-up require positive
lower limits versus its own absolute score at 800–999, nonnegative
observed change below 800 and at 800–999 on incomplete pairs,
nonnegative all, incomplete and exceptional changes in both middle
bands in both general samples, and no loss of coverage. Neither
supplementary data nor a different control can rescue a failed
comparison. This cannot authorize deployment.

## Verification

Run `./research/experiments/E456-relative-performance/replay.ps1 -Revision <full freeze hash>`
from the root with E281_SOURCE and E441, E443 and E453 ignored paired
caches pinned by that script. Restart from the beginning on interruption.
Expect about one to two minutes per clean export using one logical
processor and 6 GiB heap. Retain the E454 pilot guard and 1,800 second
cap per pass. Require passing tests and matching results, receipts and
normalized records across two clean exports. Retain only aggregate
evidence up to 4 MiB per file apart from inherited local copies.
