# Rating research game counts

2027-01-01 · Through D026 · [Readiness](RATING-REVIEW.md)

**121,995 newly enrolled games received Stockfish analysis during
the sprint** starting with [E281](experiments/E281-paired-accuracy/RESULT.md)
and D003. Including earlier evidence in D001 and D002 brings the
documented minimum to **124,370 distinct games**. These totals count
games with any engine evidence. Some have one position, some cover a
single player's decisions and others have two full engine reviews.
Each game counts once, including when later revisited at higher depth.

The earlier sprint snapshot was **115,350**. The [verified E361
collection](experiments/E361-six-games/last3-verification.json) added
6,645 scored games on the same roster. No new enrollment. The extra
211,776 nonforced decisions are separate from D025–D026 below.

| Scope | New games enrolled or reserved | With engine evidence |
|---|---:|---:|
| D001–D002 earlier evidence | 2,900 | ≥2,375 |
| D003–D016 | 28,631 | 12,031 |
| D017–D024 | 91,811 | 35,363 |
| D025–D026 | 127,482 | 74,601 |
| Total | 250,824 | ≥124,370 |

The 900 D004 follow-ups used for metadata alone bring the total
including follow-ups to **251,724**. A broader exclusion list protects
against reusing players. The [D017 exclusion receipt](datasets/D017-longer-history/prior.json)
contains 41,877 game IDs through D016. Only 32,431 were selected,
including follow-ups. The [E284 protocol](experiments/E284-high-ratings/plan.md)
and [exclusion builder](experiments/E297-longer-history/prior.mjs)
also exclude the remaining 9,446 prefix records. Never add those
to the study count.

In D025–D026 alone, screening covered 16,837,088 complete archive
records (June 5,510,431, August 5,501,799 and July 5,824,858).
Only 74,601 games contributed the 2,387,254 nonforced decisions
in the SF19 Lite score files. Replaying a study, sampling pairs of
games and changing a model reuse this evidence. Screening records,
engine calls and repeated evaluations are separate measures.

## How to reproduce the count

Sum the two numeric columns independently. Use incremental enrollment
and attribute scoring to the originating dataset. The counts come
from the linked published inventories and role descriptions. They
are an aggregate audit without reopening individual games. Historical
D001 validation subsets may overlap, so use the lower bound. Counts
include training and testing, and do not measure the size of an
independent test or the number of people.

| Source | New games | Engine minimum | Counting rule |
|---|---:|---:|---|
| [D001](datasets/D001-public-baseline/README.md) | 2,000 | 1,475 | Pre-sprint. At least 1,400 train, 25 validation and 50 distinct test games. |
| [D002](datasets/D002-fresh-prefix/README.md) | 900 | 900 | Pre-sprint. Includes the 300 E011 games. |
| [D003](datasets/D003-paired-prefix/README.md) | 1,800 | 1,800 | Includes single-position comparisons. |
| [D004](datasets/D004-rating-prefix/README.md) | 3,300 | 3,300 | Omit 1,800 reuses and count the 900 metadata follow-ups separately. |
| [D005](datasets/D005-performance-review/README.md) | 420 | 420 | Both builds on the same games. |
| [D006](datasets/D006-high-ratings/README.md) | 13,960 | 560 | Only the test split had engine review. |
| [D007](datasets/D007-decision-evidence/README.md) | 270 | 270 | Decision evidence. |
| [D008](datasets/D008-performance-tails/README.md) | 400 | 400 | Two games per pair. |
| [D009](datasets/D009-beginner-validation/README.md) | 490 | 490 | 150 ordinary and 170 pairs. |
| [D010](datasets/D010-beginner-training/README.md) | 1,700 | 300 | Count 300 references scored later by D011 here. |
| [D011](datasets/D011-beginner-peers/README.md) | 400 | 400 | Only newly enrolled games. |
| [D012](datasets/D012-peer-confirmation/README.md) | 500 | 500 | Focal beginner games. |
| [D013](datasets/D013-repeat-players/README.md) | 729 | 729 | Three per player. |
| [D014](datasets/D014-beginner-triplets/README.md) | 687 | 687 | Three per player. |
| [D015](datasets/D015-recovery/README.md) | 1,035 | 1,035 | Three per player. |
| [D016](datasets/D016-protected-history/README.md) | 2,940 | 1,140 | 1,800 calibration games had no new engine searches. |
| [D017](datasets/D017-longer-history/README.md) | 13,290 | 13,290 | E298 scored the first three per player. E361 scored focal decisions for the remaining three. |
| [D018](datasets/D018-independent-ranks/README.md) | 5,160 | 5,160 | Three per player. |
| [D019](datasets/D019-beginner-evidence/README.md) | 3,660 | 3,660 | Single games. |
| [D020](datasets/D020-under-800/README.md) | 1,217 | 1,217 | Under 800. |
| [D021](datasets/D021-fresh-800/README.md) | 2,160 | 2,160 | Three per player. |
| [D022](datasets/D022-beginner-intervals/README.md) | 14,484 | 1,236 | 412 training histories scored later in E321. |
| [D023](datasets/D023-sf19-bands/README.md) | 3,591 | 3,591 | One per player. |
| [D024](datasets/D024-history-calibration/README.md) | 48,249 | 5,049 | 806 calibration and 877 test histories scored. Exclude D022 reuse. |
| [D025](datasets/D025-population-histories/README.md) | 103,437 | 50,556 | 31,335 fit, 6,951 calibration and 12,270 test games scored. |
| [D026](datasets/D026-fresh-confirmation/README.md) | 24,045 | 24,045 | 8,015 histories scored, including 15 supplementary histories. |
