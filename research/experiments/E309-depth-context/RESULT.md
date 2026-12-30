# E309 · The warning does not transfer to SF18 depth 16

2026-12-30 · Reproduced development check · **Keep the proposed
late-game warning specific to the SF19 peer calculation.**

[Plan](plan.md) · [Finding](../../findings/F053-depth-context.md)
· [Results](results.json) · [Main](train.json) · [Repeat](replay.json)
· [Local proposal](../E307-rating-details/review.html)

Stockfish 18's primary search can report zero expected points
for every remaining turn under its win/draw/loss distribution
while the extension still measures losses with its centipawn
and mate curve. This happened in **all 171 qualifying SF18 cases**.
Only 71 of the 171 peer estimates rose at least 100. In 59 the
estimate fell. Suppressing them all using SF19's reasoning would
misdescribe what the SF18 model measured.

## Comparing the same moves and settings

Reused [D004](../../datasets/D004-rating-prefix/README.md)
training and validation observations on 1,276 whole games with
all three protocols. The 675 remaining depth games have test
roles and their scoring files stayed closed. Two sides per
game, 2,552 before the rating filter. The published SF18
validation comparison reproduced all 676 sides, 38 equal to the
rounded account, two matching the exact header, 296 lower and
342 higher. Below 2500 there were 2,549 supported sides in
1,275 games. Sides within games are related. These development
examples cannot establish user prevalence or human preference.

For every recorded game we reconstructed the positions, legal
choices, primary and restricted scores, runtime search plan and
[calibrated review](../../../lib/calibrated-review.js). Published
complete-game contextual ratings matched direct computation.
SF18 primary used depth 16, hash 16, full history. SF19 used
20,000 nodes per position. For each reviewer independently,
require a drop in engine expected points from at least 0.35 to
at most 0.10 immediately before a final run of zero best expected
points covering at least three decisions and at least 25% of
the side's nonforced decisions. Require at least ten decisions
before that stretch for numerical comparison. We compared full
and prefix estimates rounded to 50. The earlier score is a
sensitivity check, never an asserted strength or corrected score.

| Measure | SF18 primary | SF19 Lite |
|---|---:|---:|
| Same rounded band as recorded, all supported | 138 | 215 |
| Strict final stretch | 206 | 225 |
| Qualifying comparisons, each in a different game within its column | 171 | 183 |
| Positive loss somewhere in the stretch on the peer model's scale | 171 | 0 |
| Peer estimate rose / same / fell | 87 / 25 / 59 | 183 / 0 / 0 |
| Rose by at least 100 | 71 (41.5%) | 183 (100%) |
| Median change | +50 | +300 |
| Went from at or below rounded account to above | 23 (13.5%) | 86 (47.0%) |
| Wins / draws among qualifying sides | 12 / 6 | 13 / 7 |
| Moves only rose / same / fell on corresponding turns | 36 / 30 / 105 | 46 / 25 / 112 |
| Moves only median change | −50 | −50 |

SF18 cleared the minimum of 100 cases. It missed the requirements
of 90% rising by at least 100, a median gain of 150 and 20%
crossing. The two reviewers can select different games. Even
within SF18 the fixed-node search flagged 181 sides versus 206
at depth 16. Of those, 40 were depth-only and 15 fixed-only.
The fixed search cannot stand in for the primary review. No new
search is needed to reproduce this finding.

## Subgroups

Each pair of numbers is SF18 / SF19. The two data roles partition
the same sides as the three rating bands. Few beginners qualified.

| Group | Supported sides | Eligible | Up ≥100 | Median change | Crossed |
|---|---:|---:|---:|---:|---:|
| Training | 1876 | 124 / 131 | 52 / 131 | 0 / 300 | 17 / 63 |
| Validation | 673 | 47 / 52 | 19 / 52 | 50 / 350 | 6 / 23 |
| Below 1000 | 157 | 13 / 15 | 6 / 15 | 50 / 200 | 2 / 6 |
| 1000–1799 | 1600 | 115 / 124 | 48 / 124 | 50 / 300 | 15 / 60 |
| 1800–2499 | 792 | 43 / 44 | 17 / 44 | 0 / 300 | 6 / 20 |

## Verification and next step

The two runs at `727759c0` took 109 and 110 seconds. Inputs,
receipts, code and result SHA-256 matched
`4b62e7432ddadad2fe8de7d58346d882d5370e736a8682395c532ffc0bf6a437`.
The [clean replay](replay.ps1) runs guarded preflight, synthetic
checks and the full comparison using the existing D001/D002
snapshot. Run from the repository root. Receipts and results
remain under `research/runs/E309` and the separate export.

All runs exited. No production changes. The [review checklist](../../RATING-REVIEW.md)
records the decision about scope. A participant study would require
separate approval. Keep the two models separate in explanations.
Do not infer a forced loss, a better numerical rating, behavior on
other depths or human agreement from this check.
