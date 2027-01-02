# E441 · Severe losses did not reliably select a scoring rule

2027-01-02 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json) · [Receipt](train-receipt.json)

**Reject switching on two early severe losses.** At 800–999 the
switch restored one useful low flag and two cleaner-game lows.
Requiring even one severe loss anywhere reinstated every withdrawn
flag in this group. Both scoring rules and their selector used
the same saved Stockfish 19 Lite searches. The disagreement comes
from interpreting that evidence.

## What choosing between the two rules costs

[E377](../E377-broad-tails/RESULT.md) uses a general reference.
[E440](../E440-peer-widths/RESULT.md) adds beginner protection through
1000 and returns to the general reference by 1100. Keep E440 unless
at least two of the first ten contested decisions lose at least
0.30 expected points on both the WDL and fixed centipawn scales.
Those two measures share a search. Both must drop on the same move.
Short histories of contested decisions stay with E440. The selector
does not use the outcome or tactical audit.

In the 800–999 starting band, E440 withdrew 102 lows across all games.
Of those, 26 were on the cleaner game and 31 on the other game in
232 within-player tactical comparisons. The remaining 45 games
were outside those pairs. The switched rule restored six flags in
total. Only 20 of the 26 cleaner and 21 of the 31 other games had
ten contested choices. The table counts only pair members except
for the first numeric column. A useful flag here means a low on
the game with more adverse decisions by the independent legal
audit. It is an imperfect proxy for human judgment.

| Policy at 800–999 | All lows | Cleaner lows | Useful lows | Restored cleaner / useful | Wrong choices vs hindsight |
|---|---:|---:|---:|---:|---:|
| Always E440 | 38 | 3 | 22 | 0 / 0 | 31 |
| Two early severe losses | 44 | 5 | 23 | 2 / 1 | 32 |
| Lost a predicted mate | 48 | 5 | 26 | 2 / 4 | 29 |
| Two severe losses anywhere on both scales | 120 | 24 | 46 | 21 / 24 | 28 |
| One severe loss anywhere, either or both scales | 140 | 29 | 53 | 26 / 31 | 26 |
| Always E377 | 140 | 29 | 53 | 26 / 31 | 26 |

Perfect hindsight would restore the 31 useful lows and none of
the 26 cleaner lows. The last column adds missed useful restorations
and restored cleaner lows. Matching the 44 flags by keeping just
the most extreme original joint percentiles gave five cleaner and
24 useful lows, one more useful than the switch.

## Could a different severity cutoff fix this?

E440 needs at least five more useful flags at 800–999 if the
cleaner count stays fixed. Enumerating all positive single cutoffs
and keeping exact ties together gave these limits on the same
57 withdrawn pair members. Unsupported games cannot be restored.

| Joint loss score | Positive scores | Most useful recoveries at zero cleaner cost | Minimum cleaner cost for five |
|---|---:|---:|---:|
| Largest of first ten contested | 41 | 1 | 3 |
| Second largest of first ten | 41 | 1 | 5 |
| Third largest of first ten | 41 | 0 | 9 |
| Largest anywhere | 57 | 2 | 2 |
| Second largest anywhere | 57 | 1 | 4 |
| Second largest contested | 56 | 0 | 8 |

These limits exclude the listed single cutoffs on this sample.
They do not exclude every combination of features or multiple
rating models.

## Other groups and verification

At 1000–1399 the fixed switch restored one useful low and zero
cleaner lows, giving 75 of 79 useful and 30 of 36 cleaner lows.
Nothing changed at 1400–1799. Below 800 neither side of the
38 pairs changed, but the equal-volume control kept one more
useful flag. Too few pairs support a safety claim there.

Below 2000, two useful and two cleaner lows returned across
1,178 pairs. Useful retention was 146 of 183 before weighting,
90.94% [87.36, 93.95] with the June design weights. Combined net
changed by +0.01 percentage points [−0.30, +0.31] vs E377 and
by −0.31 [−0.94, +0.22] on exceptional pairs. At 800–999 the
net change was −1.29 [−4.19, +1.48]. The intervals resample
whole players within strata 5,000 times. The point checks for
beginner protection, net and equal-volume comparison failed.

Two clean exports of `f3436ec5` reproduced the earlier controls,
221,646 decisions and each severity and mate indicator in 6,951
June games. Seven tests passed per export. Times were 122.57
and 124.94 seconds on one logical CPU. Four JSON files total
146,422 bytes. Matching 885,780-byte caches remain in ignored
storage under `research/runs/E441/b211172807c54478982e384a4fbdee54`.
[Rerun](plan.md#verification) from the frozen reference caches.
No July data, new engine searches, downloads or production changes.

Keep scoring policies separate and share their analysis input.
Next check whether loss concentration and repeated losses distinguish
the withdrawn games jointly, controlling for game length and
existing loss percentiles. Estimate how many useful flags can
survive at fixed cleaner cost before fitting another selector.
