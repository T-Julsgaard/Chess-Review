# E442 · Mistake size and frequency could recover at most three flags

2027-01-02 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json) · [Receipt](train-receipt.json)

**Stop the proposed switch.** At 800–999 the fixed [E440](../E440-peer-widths/RESULT.md)
rule would need five more useful flags at its current cleaner-game
count to match E377's net. Even with hindsight, a rule that restores
more flags as peak loss or severe-loss rate increases could recover
at most three. The most permissive rule fitted with each player
excluded restored three useful and two cleaner lows.

## What was measured

From 2,317 June calibration players and 6,951 games, isolate the
members of the [E441](../E441-severe-recovery/RESULT.md) tactical
comparison pairs whose original low flag E440 withdrew. At 800–999
these were **57 games from 51 players**, 31 on the game with more
adverse decisions and 26 on its cleaner counterpart. Some players
contribute both games. Restoring a low on the former counts as
useful here. This proxy cannot establish overall performance.

For each choice take the smaller loss on two scales derived from
one SF19 search. Rate is the fraction of nonforced decisions losing
at least .30 on both scales. Spread describes whether total losses
were dispersed across decisions, scaled by the number of choices.
Concentration is one minus spread. All 57 had positive total loss.

## Hindsight versus excluding one player at a time

If a cleaner game has at least as large a value on every input,
restoring the other game must restore that cleaner one under a
nondecreasing rule. Count the games with no such blocker for a
sharp upper bound at zero cleaner cost. The held-player check
excludes both games of a player, then restores any game unblocked
by the remaining cleaner observations. This deliberately permissive
test checks stability. It does not bound every possible fitted rule.

| Inputs at 800–999 | Hindsight maximum | Supported by another unblocked player | Held useful / cleaner | Largest rise after one player removed |
|---|---:|---:|---:|---:|
| Peak loss | 2 | 1 | 2 / 1 | 1 |
| Severe rate | 1 | 0 | 1 / 1 | 0 |
| Peak times rate | 1 | 0 | 1 / 1 | 0 |
| Peak and rate | 3 | 1 | 3 / 2 | 1 |
| Peak and spread | 6 | 2 | 6 / 4 | 1 |
| Peak and concentration | 7 | 2 | 7 / 4 | 1 |
| Peak, rate and spread | 6 | 2 | 6 / 6 | 2 |
| Peak, rate and concentration | 14 | 5 | 14 / 9 | 5 |

The larger three-input ceiling is sensitive to individual players.
Adding a coordinate can separate observations without improving
predictions. At 1000–1399 only 11 withdrawn pair members from ten
players remained. The primary check there restored one useful and
four cleaner lows. Below 800 there were six players and the two
counts were one each. No withdrawals occurred in the higher bands.

## Conditional comparison and verification

Within 800–999, require lengths within a factor of 1.5 and both
original quality percentiles within three points. We obtained
19 disjoint comparisons including one within the same player.
Peak times rate ranked the useful game higher in 11 and lower in
eight. Peak alone gave 13 versus six, rate seven versus 12.
The registered minimum was 20 comparisons. No inference from these
small, selected counts and no threshold selection.

Two clean exports of `a987b470` verified the E441 cache pair and
reproduced the inherited controls, counts and results. Each passed
seven tests including exhaustive monotone subsets on a small grid.
Times were 45.56 and 46.26 seconds on one logical CPU. Four JSON
records total 86,963 bytes. [Rerun](plan.md#verification) from the
existing cache. No new searches, downloads, July or production work.

Before trying another selector, increase support. Re-evaluate the
fixed E440 comparison on the larger June reference population,
holding out each group of players from its own comparison table.
Report supplements separately and preserve both intermediate bands.
This is development evidence because the population already
contributed to the earlier reference.
