# E478 · The second half often has too little evidence

2027-01-02 · [Plan](plan.md) · [Aggregates](train-results.json) · D025 June

**Reject the requirement for two qualifying halves.** At equal flag
volume the weaker-half score improved the raw Peers comparison among
eligible games. The requirement excluded most useful beginner flags.
It also failed to prevent praise for games ending in avoidable mate.
No production change.

## Where the useful games went

Split nonforced decisions chronologically. Require ten decisions and
five contested ones (engine best expected points from 0.10 up to
but excluding 0.95) in each half. Only 9,407 of 30,000 general fit
references qualified. Exclude the entire player fold for fit queries.
Both methods had enough reference support for every eligible query.

| Main samples below 1000 | Eligible before split | Long enough | First half passes | Both pass |
|---|---:|---:|---:|---:|
| Supported neutral without lost mate or joint severe error | 395 | 228 | 223 | 55 |
| Original extra Peers highs | 67 | 37 | 37 | 9 |
| Of those, on cleaner side | 23 | 13 | 13 | 2 |
| Original extra Moves only highs | 29 | 11 | 11 | 3 |
| Of those, on cleaner side | 8 | 4 | 4 | 1 |

The original here is [E477's whole-game RMS](../E477-high-eligibility/RESULT.md)
with a joint severity veto, still an experimental addition to E377.
The second half need not be competitive just because the first was.
The saved WDL opportunities measure the positions the player faced.
A lack of opportunities does not imply poor performance.

## Does the weaker half tell us anything?

Count new high flags on each side of the original 5,118 widest
corrected material-error comparisons in the two main samples. Keep
short games in the denominator even if they can no longer get a flag.
The primary signal ranks the lower of the two RMS scores against the
same statistic for reference games. Matching preserves flag counts by
sample, starting band, held fold and eligibility group.

| Method and rule | Flags | Cleaner / worse | Exceptional cleaner / worse | Realized loss | Mate offered and taken |
|---|---:|---:|---:|---:|---:|
| Peers whole, original | 1,119 | 293 / 67 | 54 / 10 | 72 | 8 |
| Peers whole, same support and volume | 392 | 94 / 10 | 30 / 2 | 31 | 3 |
| Peers weaker half | 392 | 102 / 5 | 37 / 1 | 22 | 2 |
| Peers both independently in top tenth | 32 | 13 / 0 | 4 / 0 | 0 | 1 |
| Moves only whole, original | 867 | 216 / 50 | 41 / 8 | 44 | 7 |
| Moves only whole, same support and volume | 294 | 71 / 9 | 19 / 1 | 22 | 3 |
| Moves only weaker half | 294 | 70 / 5 | 26 / 0 | 15 | 2 |
| Moves only both independently in top tenth | 13 | 4 / 0 | 1 / 0 | 0 | 1 |

Among intermediates, replacing the matched Peers flags exchanged
76 games each way. Three gained games had a realized loss versus
12 displaced games. One gained game ended in avoidable mate. At
equal volume the weighted net gain per 100 comparisons in the fit
sample was 0.17 (95% interval −0.17 to 0.58) at 1000–1399 and 0.40
(−0.10 to 0.95) at 1400–1799. The intervals include zero. Neither
method reliably improved on the unrestricted whole-game baseline.

Below 1000 the weaker-half Peers rule added five and displaced 59
previously flagged games, reducing 23 / 1 to 4 / 0. Moves only went
from 8 / 0 to 1 / 0. In the narrower E477 disagreement subset at
800–999, Peers fell from 4 / 0 to 0 / 0 in calibration, 8 / 0 to
1 / 0 in fit and 10 / 1 to 5 / 0 in the separate supplement. A flag
on a cleaner game is a tactical proxy, without independent human review.

## Reproduction and follow-up

Freeze `a496598957e9dc6fe5d87614b9ed919e1ba023e1`, ignored run
`f2dab5b189a74165a2e47cdb8970dfd0`. [Main](train.json) and
[replay](train-replay.json) took 107.872 and 106.968 seconds on one
processor. The [receipt](train-receipt.json), normalized records and
aggregate hashes matched. Both reproduced E477, verified all 30,000
reference rows and checked 24 public percentile calculations. Four
tracked JSON files total 812,529 bytes. All 614 tests and source and
engine integrity checks passed. No searches or deviations.

Next keep the original score whenever the two halves lack evidence.
Compare the chronological split with one that balances contested
opportunities, keeping the minimum length unchanged. Measure the
changes alone as well as overall, including each new serious error.
