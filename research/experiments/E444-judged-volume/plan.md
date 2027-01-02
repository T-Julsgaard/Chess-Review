# E444 · Compare low flags on equally many judged games

2027-01-02 · June development only · [E443](../E443-peer-crossfit/RESULT.md)

## Question

Does the fixed 1000–1100 rule actually select more of the worse games
than simply reducing low flags? Matching volumes across all three games
can redistribute flags outside the selected pair. Match within the pair
population in each band and each sample. No new predictors or changes
to scoring. This is a label-dependent diagnostic, unsuitable for deployment.

Use only the verified June [E441](../E441-severe-recovery/RESULT.md) and
E443 caches, recheck paired digests, player observations and inherited
cleaner/other counts. Keep June calibration, the five-fold general fit
comparison, and additional beginners separate. The players differ across
samples but the reference fits overlap. Pre-existing evidence informed
the question. This is a replication check in development data.

## Method and screen

Use E377's legal tactical ordering, one pair at most per player. Analyze
the four starting bands below 1800 separately. Within each band all
players have equal sampling weight. Start with E377 lows in the two
judged games. Keep E440 flags. Give the comparator exactly as many
flags in that set, taking the smallest maximum of E377's two raw
percentiles first and fractionally sharing ties. Report the excess share
on the worse game per 100 flags, the number of replacements, and how
many E440 lows are outside those pairs. The cleaner game can contain
mistakes. The third game is unjudged for any player with a pair, and all
games are unjudged for players without a pair. This metric is conditional
on giving feedback, so check the earlier absolute net and retention tests
separately. Repeat for exceptional contrasts as a secondary diagnostic.

Resample complete players in the starting band including those with no
pair, rematching volume for every draw. Condition on reference tables.
5,000 draws, E381 generator, seeds 444 for calibration, 544 for general
and 644 for supplements. Advance one seed for each contrast type in
band order, all then exceptional. Report the 125th and 4,875th ordered
draws where at least 40 players contributed original flags, all draws
have positive volume and limits differ. Withhold degenerate intervals.

Require positive advantage at 800–999 with lower interval above zero,
at least 40 original and 20 retained contributing players, and no
point loss in either intermediate band, in both general samples.
Supplementary and exceptional findings cannot rescue failure. Even a
pass only motivates further development and cannot supersede E443.

## Verification

Run `./research/experiments/E444-judged-volume/replay.ps1 -Revision <full freeze hash>`
from the repository root with the E281_SOURCE verification checkout,
E441 run `b211172807c54478982e384a4fbdee54` and E443 run
`34fc187cffff44bb9ad0e59bc212489c`. Two independent sequential exports, one
logical CPU each. Expect under two minutes per pass. Stop above 900 s,
6 GiB heap or 4 MiB JSON per pass, on any proof mismatch or on failed
synthetic tests. Require identical receipts, results and normalized run
records. No engine work, external data, holdout or production edits.
