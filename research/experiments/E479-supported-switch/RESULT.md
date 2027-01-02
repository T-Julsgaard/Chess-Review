# E479 · Falling back preserves the beginner gain, with new mistakes

2027-01-02 · [Plan](plan.md) · [Correction](AMENDMENT.md)
· [Aggregates](train-results.json) · D025 June development

**Keep both switches experimental.** Peers preserved all 12 cleaner
games previously recognized in the 800–999 disagreement subset.
In the full intermediate comparison the chronological switch improved
32 players' paired ordering and worsened 12. It also added praise for
a game ending in avoidable mate. No release, rating or accuracy change.

## What the switch does

Keep the original E377 markers, support and mate protections. For
potential additional highs, use [E477's whole-game RMS](../E477-high-eligibility/RESULT.md)
unless both halves have ten decisions and five contested ones each.
Then rank the weaker half against similarly split reference games.
Use the same 90th percentile threshold. The primary method divides
at the midpoint. The alternative moves the cut to balance the number
of contested decisions. These use saved SF19 observations.

Below 1800 in the two main samples, the midpoint qualified 2,101
of 7,397 candidate games. Moving the cut added another 1,228 and
lost none. Both switches retained the whole-game decision in the
remaining 4,068. Moving the cut also changed the boundary in 1,525
of the 2,101 already supported games.

| Eligible Peers games | Original cleaner / worse | Midpoint | Balanced |
|---|---:|---:|---:|
| Both qualify | 84 / 9 | 102 / 5 | 113 / 11 |
| Only balanced qualifies | 29 / 7 | 29 / 7 | 45 / 8 |
| Neither qualifies | 180 / 51 | 180 / 51 | 180 / 51 |
| Total | 293 / 67 | 311 / 63 | 338 / 70 |

These counts track an extra high marker on each side of the original
5,118 within-player pairs. Both can earn a flag. Cleaner means fewer
adverse material decisions per move in the corrected legal audit.
It does not establish a correct human verdict. On the common subset
alone, matching the original 345 flags by sample, rating band and
held fold narrowed the difference to 84 / 9, 86 / 5 and 88 / 6.
Much of the apparent gain came from issuing more flags.

## Who benefits and who loses?

Below 1000, the full Peers rule moved from 23 / 1 to 25 / 1 under
either switch. Neither changed any pair below 800. In E477's narrower
subset, where a severe error lacked confirmation on the same move,
all 4 / 0 calibration and 8 / 0 fit flags at 800–999 survived. The
disjoint supplemental sample in that band moved from 10 / 1 to
14 / 1. In that sample a matched number of whole-game flags also
produced 14 / 1. This is a coverage improvement, with no established
advantage in choosing among those games.

| Main intermediate pairs, 1000–1799 | Flags | Cleaner / worse | Better / worse ordering vs original | Realized losses | Avoidable mates taken |
|---|---:|---:|---:|---:|---:|
| Peers original | 1,052 | 270 / 66 | — | 68 | 8 |
| Peers midpoint | 1,095 | 286 / 62 | 32 / 12 | 63 | 8 |
| Peers balanced | 1,191 | 313 / 69 | 58 / 18 | 71 | 9 |
| Moves only original | 838 | 208 / 50 | — | 44 | 7 |
| Moves only midpoint | 845 | 211 / 46 | 23 / 16 | 37 | 6 |
| Moves only balanced | 901 | 222 / 52 | 31 / 19 | 47 | 6 |

The unchanged total of eight mates for Peers midpoint masks one
newly flagged avoidable mate and one displaced case. It gained 100
intermediate flags and displaced 57. Four new flags had a realized
loss against nine displaced. It also added one material-loss flag
at 800–999. Peers balanced added two mate cases and 11 realized
losses among intermediates. Moves only midpoint added no new mate
case but four new realized losses. A sound sacrifice can trigger
the material test. Existing adverse cases also persist on fallback.
Neither switch passed the absolute or incremental safety checks.

At equal flag volume, Peers midpoint gave 286 / 62 versus 278 / 67
for whole-game ranks among intermediates. In general fit the paired
net difference per 100 comparisons was 0.17 at 1000–1399 (95% interval
−0.17 to 0.58) and 0.45 at 1400–1799 (−0.05 to 1.00). The intervals
include zero. Neither Peers switch showed a negative point change in
the protected main bands at equal volume. Moves only missed that
requirement. Its midpoint rule left beginner counts unchanged at
8 / 0. Balancing added one cleaner beginner flag and one realized
loss across all beginner games. This is reused development evidence.

## Verification and next action

Corrected freeze `9dca4281b9723d4842e76c759da1d7847b761ab9`, ignored run
`3f8fb83973e64e98842f798c41ee9908`. [Main](train.json) and
[replay](train-replay.json) took 124.207 and 124.428 seconds on one
processor. The [receipt](train-receipt.json), normalized records and
aggregate hashes matched. Both reproduced E478 and reconstructed
the initial report hash after masking only the corrected coverage
counts. All 621 tests and source and engine integrity checks passed.
Four tracked JSON files total 739,013 bytes. No new searches.

Next audit whether the saved analysis itself warned of immediate
mate or decisive loss on the newly praised games, including those
that fell back to the original score. Check the same evidence in
useful beginner flags before proposing any veto. Keep actual replies
and outcomes separate from the trigger, and report individual losses.
