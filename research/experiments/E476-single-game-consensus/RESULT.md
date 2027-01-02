# E476 · Two formulas can share an analysis, but share blind spots too

2027-01-02 · [Plan](plan.md) · [Aggregates](train-results.json) · D025 June

**Keep this combination out of production.** Both formulas preserved
all 1,190 existing high flags, 2,154 lows and 3,005 abstentions on
28,050 games in the two main samples. Of the 2,364 games below 1000,
only 74 were neutral and free of both original engine vetoes. A
second formula could affect only those 74. Neither version reliably
identified more strong games at 800–999. No changes to Elo, move
grading, accuracy or engine choice.

## What we tried

For an extra high, require a top-tenth RMS score and a top-tenth
score on at least one of the two E377 scales. Moves only ranks
against all reference games, Peers against games near the recorded
rating. Each uses the original search observations. The new ranks
exclude the held fit fold. E377 itself retains its original reference
including general fit players. Calibration is the more informative
development check. Neither sample is a fresh test.

Compare the two games of a player with the widest difference in
corrected material-error rates. Cleaner and worse below count the
additional high flags on each side. Both can receive a flag. Each
net additional cleaner flag moves the paired ordering score by
half a point because a tie earns half credit. Counts combine the
two main samples without weighting. The reported intervals below
retain the original weights within each sample.

| First rating | Pairs | Moves only cleaner / worse | Peers cleaner / worse |
|---|---:|---:|---:|
| Below 1000 | 568 | 3 / 0 | 3 / 1 |
| 1000–1799 | 4,550 | 60 / 12 | 65 / 15 |
| All below 1800 | 5,118 | 63 / 12 | 68 / 16 |
| Only exceptional contrasts | 955 | 7 / 2 | 7 / 3 |
| Both pass king safety | 3,488 | 52 / 9 | 56 / 12 |

At 800–999, neither addition touched either side of any of the 251
fit pairs. In 231 calibration pairs Moves only added two cleaner and
zero worse, Peers two cleaner and one worse. Weighted net differences
per 100 pairs had player bootstrap 95% intervals of 0 to 2.16 and
−0.87 to 2.16 respectively. The one wrong-side Peers addition was
in an exceptional pair. On 254 separate supplemental pairs, results
were 2 / 1 and 4 / 1. Both intervals crossed zero. Restricting to
the 148 supplemental pairs passing king safety produced 0 / 1 and
1 / 0. No claim of independent validation.

## Does the additional vote help?

| Main samples | Extra highs | Cleaner / worse | Material loss | Mate offered and taken | Unproved missed mate |
|---|---:|---:|---:|---:|---:|
| Moves only with vote | 239 | 63 / 12 | 9 | 1 | 3 |
| Same number by RMS rank | 239 | 55 / 13 | 11 | 2 | 2 |
| Moves only RMS alone | 392 | 95 / 23 | 18 | 5 | 4 |
| Peers with vote | 262 | 68 / 16 | 10 | 1 | 3 |
| Same number by Peers RMS rank | 262 | 64 / 16 | 11 | 2 | 2 |
| Peers RMS alone | 464 | 119 / 28 | 26 | 5 | 4 |

The vote helped the overall count at equal volume. The absolute
unweighted gains over the original binary ordering were only 0.50
and 0.51 percentage points. Neither preserved all protected subsets.
The original highs also included 90 material losses, one avoidable
mate taken and 12 unproved misses. These overlapping checks flag
games worth investigating. Sacrifices can be sound, and an unproved
finish may still win. A cleaner game is a proxy for good play.
Neither the audit nor correlated engine votes establish true strength.

## Reproduction and follow-up

Freeze `3ff1f1169a8d77edd634185f295c5deb104fb0c0`, ignored run
`642c1c6990804764975fa3790de1de93`. [Main](train.json) and
[replay](train-replay.json) took 77.655 and 77.290 seconds on one
processor. The [receipt](train-receipt.json), normalized records,
aggregate hashes and paired inputs matched. E475 reproduced. Four
tracked JSON files total 223,981 bytes. All 603 regression tests,
maintained-source and engine integrity checks passed. No searches
or deviations.

Next quantify the ceiling imposed by the existing exclusions before
training another formula. Separate inadequate support, severe loss,
lost mate and failure to reach a percentile. Keep the two intermediate
bands, calibration and the beginner supplement separate.
