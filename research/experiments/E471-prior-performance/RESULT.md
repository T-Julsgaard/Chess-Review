# E471 · Earlier games reduce both useful and opposite low flags

2027-01-02 · [Plan](plan.md) · [Results and checks](train-results.json)
· D025 June development · Reject joint replacement

**Both general samples below 1000 lost seven supported directions.**
Opposite flags fell by six in calibration and five in general fit.
The new comparison recognized more strong third games but missed
more weak ones. It also lost useful signals in intermediate groups.
There is no change to the extension, Peers or Moves only.

## One prediction per player

Compare the third game with a reference of third games, using the
first two E315 direct estimates and the third game's decision count
to give more weight to similar histories. The unconditional comparator
uses the same player exclusions and RMS quality with equal weights.
The candidate never uses the recorded rating. General fit excludes
each player's entire fold. Calibration and extra beginners use all
10,000 general fit reference players. All predictions had support.
These are ordered eligible blitz games, potentially with gaps.

A high agrees with the audit if the corrected adverse rate fell by
at least five percentage points from the two earlier games pooled
by decision count. A low agrees for an increase of that size. The
reverse is opposite. Smaller differences are inconclusive. High and
low mean the outer deciles of the respective peer distributions.
These counts do not measure the player's actual long-term strength.

| 9350 general players | High flags | Agree / opposite | Low flags | Agree / opposite |
|---|---:|---:|---:|---:|
| Unconditional | 653 | 105 / 41 | 1239 | 346 / 137 |
| Length only | 647 | 103 / 34 | 1229 | 333 / 135 |
| Earlier estimates only | 736 | 127 / 47 | 1138 | 316 / 110 |
| Joint | 740 | 126 / 44 | 1132 | 309 / 109 |
| Recorded-account RMS for context | 807 | 137 / 54 | 1036 | 277 / 99 |

Across both tails, joint versus unconditional lost 16 agreeing
flags (−0.17 percentage points per player, paired 95% interval
−0.37 to +0.04) and removed 25 opposite flags (−0.27, −0.41 to
−0.13). Of the 1872 joint flags, 1284 had inconclusive direction.
Only 1188 histories favored a high and 1356 a low out of 9350.
Among the rest 912 tied exactly. Requiring agreement with each
earlier game separately left just 383 favorable and 1005 adverse
histories. Under that check joint highs agreed 30 times and opposed
30 times. A high alone is insufficient evidence of an exceptional game.

## Where the losses arise

Each cell shows unconditional → joint. Both directions must hold
independently. The first two samples are separate. The supplement
is enriched for beginners and has no population weighting here.

| Sample | Rating | Players | High agrees | High opposite | Low agrees | Low opposite |
|---|---|---:|---:|---:|---:|---:|
| Calibration | Below 800 | 45 | 1 → 2 | 1 → 2 | 6 → 4 | 3 → 2 |
| Calibration | 800–999 | 322 | 3 → 4 | 2 → 3 | 33 → 26 | 18 → 11 |
| Calibration | 1000–1399 | 750 | 8 → 8 | 2 → 2 | 36 → 30 | 18 → 16 |
| Calibration | 1400–1799 | 750 | 7 → 8 | 2 → 2 | 18 → 17 | 6 → 5 |
| Fit | Below 800 | 63 | 0 → 0 | 0 → 1 | 9 → 6 | 6 → 5 |
| Fit | 800–999 | 358 | 3 → 6 | 0 → 0 | 35 → 28 | 17 → 12 |
| Fit | 1000–1399 | 2903 | 32 → 42 | 16 → 16 | 128 → 111 | 47 → 35 |
| Fit | 1400–1799 | 4159 | 51 → 56 | 18 → 18 | 81 → 87 | 22 → 23 |
| Extra | Below 800 | 76 | 0 → 0 | 1 → 1 | 7 → 6 | 10 → 7 |
| Extra | 800–999 | 369 | 6 → 11 | 1 → 2 | 32 → 24 | 20 → 13 |

In 367 calibration beginners, agreeing flags went from 43 to 36
and opposite from 24 to 18. Among 421 general fit beginners the
corresponding counts were 47 to 40 and 23 to 18. The 445 extra
histories went from 45 to 41 and 32 to 23. Fewer warnings alone
do not establish improvement.

## Comparable volume and limitations

Selecting the same 740 highs and 1132 lows by unconditional rank in
the combined sample gave 117 / 47 high and 319 / 127 low agreements
and opposites. The joint net was 282 against 262. The calibration
1000–1399 group fell from 22 to 20 net. Its matched low control
had 119 flags against 122 joint because of boundary ties. Matched
volume is a retrospective check, not a way to choose the next
player's cutoff.

The tactical audit uses no model outputs, but the direction and
prediction both depend on how the same player performed in the
first two games. A rebound from an unusually poor prior history is
possible. These data cannot certify a strong standalone performance.

## Verification and next action

Freeze `36e97d670be16c443b755a46c4d38fc16e6a4f9e`, ignored run
`63424ca2d40441cf878a73695d46dfb9`. [Main](train.json) and
[replay](train-replay.json) took 75.298 and 75.349 seconds on one
processor. The [receipt](train-receipt.json), normalized records
and results matched. Four tracked JSON files total 195,407 bytes.
Reproduced E452 and E453, verified E467 masks and all 12,762 E325
June feature histories against their artifact and membership hashes.
No new searches, July data or deviations.

Next isolate the additional high flags, protect all prior lows
and test for stronger third games independently of the earlier
tactical baseline. Check the same players for regression to the
mean before recommending any marker.
