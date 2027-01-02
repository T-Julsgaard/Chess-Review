# E487 · One intermediate loss was forced, but restoring praise moves the regression

2027-01-02 · [Plan](plan.md) · [Aggregates](train-results.json) · D025 June

**Reject the qualification as a general rule.** In one of the
two [E486](../E486-whole-pair-audit/RESULT.md) regressions, mate
was forced before the move against every defense. In the other,
neither deeper engine reported forced mate on the best line.
Neither rated the best move at least 0.10 on both scales, and the
four best values were not all at most 0.05. Legal search reached
its limit. That position remains unresolved. Both opponents took
the mate. These are intermediate games at 1000–1399.

## Before the player moved

Use the original 20k-node best and played scores. The prospective
rule retains the immediate-mate warning but allows the extra high
to survive if every warning already predicted a longer forced loss
on the best line. Keep the E484 joint material veto. No change to
E377, any numerical rating or the extension.

Across 29,385 games below 1800 there were 4,530 avoidable immediate
mate offers in 3,901 games. The original best line predicted a
longer mate against the player on 1,335 offers. Recheck all 1,335
at 500k nodes on each build. Also check every other offer in
any game receiving an original high or an E479 addition, six
additional positions. The other 3,189 were outside deeper scope.

| Original longer-mate predictions | Offers | Both still predict longer mate | Only one | Both builds at most 0.05 on both scales |
|---|---:|---:|---:|---:|
| Main below 800 | 36 | 36 | 0 | 36 |
| Main 800–999 | 159 | 159 | 0 | 159 |
| Main 1000–1399 | 563 | 561 | 2 | 563 |
| Main 1400–1799 | 478 | 478 | 0 | 478 |
| Beginner supplement | 99 | 98 | 1 | 99 |
| Total | 1,335 | 1,332 | 3 | 1,335 |

Both engines still recognized mate next after the played move in
all 1,341 searches per build. Of the six additional best lines,
one now showed longer mate on both engines. Five had uncertain
scores under the prespecified ranges. This selected check measures
confirmation of the original prediction, not how many forced losses
the original engine missed in the entire population.

## Legal certificates

Start with the defender to move immediately before the offer.
Rebuild the complete history and verify an immediate escape exists.
Prove a later mate only through a tree covering every legal defense.
Independently replay with the public move API including potential
draws. No actual continuation enters the proof.

The 12 high-flag offers came from 11 games. All six earlier forced
loss predictions on those offers were proved. Two certificates
required at most two more attacking turns, two used three, one
four and one five. These are upper bounds. The restored regression
had a three-turn bound. All six other offers reached the work
limit, including the additional deeper mate prediction. The
searches used 6,650,425 trials and 148 verified defensive branches.
One of the six proofs concerned an unchanged E377 high.

## Why this does not solve the rating problem

The rule recovered five Peers additions and three Moves only
additions. All restored warnings had both deeper engine support
and legal certificates. The opponents took every one. Two of
the restored Peers games and one Moves only game also had realized
material losses. A proof about one decision cannot settle the rest
of the game.

| Main sample | Added highs | Total highs | Cleaner / worse added | Pairs improved / worse vs E485 | Pairs improved / worse vs E479 |
|---|---:|---:|---:|---:|---:|
| Peers | 1,155 | 2,345 | 310 / 59 | 1 / 1 | 4 / 1 |
| Moves only | 868 | 2,058 | 219 / 44 | 0 / 1 | 2 / 0 |

All 12 and five targeted beginner flags survived. Within 1000–1399
fit the Peers net changed by +0.058 percentage points from E485
(95% stratified player interval 0 to +0.173). Within 1400–1799 fit
both methods lost 0.050 points (−0.149 to 0). No calibration pair
changed. The nine and seven worse-game exceptional additions also
remained. Both methods fail stability, net retention, unconditional
mate safety and exceptional direction. There is no independent
confirmation on fresh players.

Next evaluate where the earlier loss occurred and whether these
players had a defensible position before the warning sequence.
Check whole games, include unchanged controls, and keep praise for
earlier play distinct from the numerical rating and final result.

## Verification

Frozen source `2a9d4a832f6d7578fcfd3e9aa080f43e173f15a3`, ignored run
and attempt `78652d0eb69848a5848ca67ff8c161e8/9b40ad90b3e140ec841045000007730a`.
[Main](train.json) and [replay](train-replay.json) took 217.982
and 219.628 seconds with four engine workers then one legal search.
Each build reused 12 of 2,682 distinct searches per pass. SF19
needed one exact-score recovery, SF18 none. The [receipt](train-receipt.json),
normalized records, aggregates and compressed 372,553-byte proofs
matched. Four tracked JSON files total 248,736 bytes. All 667
tests and source and engine checks passed. No protocol deviations.
