# E371 · Matching games reduced coverage without improving agreement

2027-01-01 · [Plan](plan.md) · [Reference](train-results.json) · [Synthetic controls](control-results.json) · [Human results](human-results.json)

**Reject the primary matching rule.** It lost more than ten
percentage points of coverage with each engine and failed the
required improvement over the simpler comparison. In one direction it
also missed the synthetic control minimum. No checks were unresolved.
The broad comparison is worth separate evaluation. Neither rule
estimates account strength or identifies how someone chose a move.

## Comparing reviewers

For each build, compare mean opportunity losses against 4,500 June
games from 1,500 unstratified players. Require agreement between WDL
expected points and a fixed centipawn curve on the same game.
High means unusually small losses with no veto from a severe loss
or a lost winning mate. Low means unusually large losses. Matching
also restricts the reference by opportunity count, contested
fraction and number of legal moves. Each contributing person gets
the same reference weight. No account rating enters the calculation.

The primary group contains 3,210 focal games from 1,070 different
July players below 2000, separate from the reference. Agreement
counts twice the shared flags divided by all flags from both
builds. Unsupported games count as unconfirmed. There were no
high-to-low flips. Ranges give paired 95% player resampling limits.

| Reference | Direction | SF18 | SF19 | Both | Agreement |
| --- | --- | ---: | ---: | ---: | ---: |
| Matched | High | 147 | 133 | 99 | 70.71% [64.34, 76.34] |
| Matched | Low | 184 | 170 | 131 | 74.01% [68.89, 78.82] |
| Broad | High | 157 | 153 | 112 | 72.26% [66.22, 77.94] |
| Broad | Low | 204 | 206 | 159 | 77.56% [72.86, 81.86] |

Agreement differences in percentage points were −1.54 [−8.37,
5.08] for high and −3.55 [−8.84, 1.93] for low. Both intervals
include zero. SF19 coverage dropped from 90.65% to 79.53%. Of 3,210
games, 300 had insufficient choices and 357 more lacked enough
comparable reference players. SF18 coverage fell from 91.93% to
81.78%. The paired changes were −11.12 [−12.27, −10.00] and
−10.16 [−11.25, −9.07] points respectively.

## Which games received the flags?

Use one pair per player where an independent legal-move audit
distinguished the cleaner game by at least five percentage points
of adverse decisions. A high flag on the cleaner game or a low
flag on the other earns one, the reverse costs one, missing and
central outcomes earn zero. Divide by twice the number of pairs.
A net percentage here measures directional evidence over all
opportunities to flag. It is not classification accuracy.

| Reviewer | Matched net on 560 pairs | Broad net | Matched minus broad, percentage points |
| --- | ---: | ---: | ---: |
| SF18 | 4.64% | 5.27% | −0.63 [−2.17, 0.95] |
| SF19 | 4.38% | 6.25% | −1.88 [−3.24, −0.51] |

SF19 matching reduced correct flags from 110 to 88 while wrong
flags fell from 40 to 39. Pairs missing at least one score rose
from 138 to 233. On 278 same-result pairs the net fell from 3.78%
to 2.52%. On 98 exceptional contrasts it fell from 9.18% to 6.63%.

Including supplements changes the mix. In 124 contrasts below 800,
SF19 labeled the cleaner game low 10 times with matching and 13
without. At 1000–1399 that count went the other way, 22 versus
18 among 290 contrasts. No required band below 2000 exceeded
the three-point harm threshold for matching relative to broad.
This does not certify the broad comparison. The legal audit can
miss strategy and misread sacrifices. Relative loss in a blitz
population cannot say how well someone played for their own level.

## Synthetic controls and limits

Of 24 SF18-generated scenarios SF19 flagged 17 high with matching,
short of the minimum 18. The reverse direction reached 20. The
broad comparison yielded 20 and 19. Reviewing one's own engine
choices gave 24 and 22 matched, 24 and 24 broad, for SF18 and
SF19 respectively. Each source had 23 distinct histories. These
are scripted controls with shared evidence.

Two independent one-CPU exports per stage at `04d8d996` matched
reference bytes, parent evidence, metadata apart from timing and
stage-specific fields, receipts and aggregates. Training took
212.33 and 211.93 seconds, controls 19.39 and 19.72, human checks
170.87 and 174.78. Aggregate hashes begin `d6cc18d0`, `f09d9033`
and `1f155209`. All ten synthetic checks passed. Follow the
[replay instructions](plan.md#reproduction) at that revision.
The reference stays local. The 5,000 paired draws keep each
player's three games together and condition on the reference.
The full 5,160-game evaluation and controls were previously
studied. No fresh games, searches or production changes.
