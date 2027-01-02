# E443 · A second five-flag deficit at 800–999

2027-01-02 · [Plan](plan.md) · [Results](train-results.json) · [Main](train.json) · [Replay](train-replay.json) · [Receipt](train-receipt.json)

**Do not advance the fixed rule.** Below 2000 it retained 536/588
useful low flags (91.16%, conditional 95% interval 88.85–93.28).
At 800–999 it kept only 27/56 (48.21%). Both that band and 1000–1399
failed the point requirement for no net loss. Both intervals include
zero, so the magnitude and even the sign remain uncertain.

## What changed

For each starting band, counts are low flags on the tactically cleaner
game / on the other game within the same player's contrast. A low on
the latter is considered useful for this comparison. E377 uses the common
reference. E381 uses the player's rating band. E440 keeps E377's high
flags and applies the beginner check to lows, tapering between 1000 and
1100 using each game's pregame rating. The last control takes as many
E377 lows as E440, ordered by the worse of the two percentile ranks
(maximum), across **all** three games per player within each band.

| General start | Pairs | E377 | E381 | E440 | Volume control | E440 net change vs E377, points |
|---|---:|---:|---:|---:|---:|---:|
| Below 800 | 48 | 11 / 7 | 5 / 6 | 5 / 6 | 5 / 6 | +5.21 [0.00, +10.64] |
| 800–999 | 255 | 29 / 56 | 6 / 28 | 5 / 27 | 5 / 26 | −0.98 [−3.70, +1.77] |
| 1000–1399 | 1,759 | 112 / 295 | 68 / 191 | 98 / 273 | 96 / 268 | −0.23 [−0.53, +0.08] |
| 1400–1799 | 2,037 | 65 / 194 | 82 / 225 | 65 / 194 | 64 / 194 | 0.00 |
| Below 2000 | 4,734 | 224 / 588 | 192 / 530 | 180 / 536 | 177 / 530 | −0.08 [−0.28, +0.11] |

E440 passed the beginner cleaner-flag and volume checks and did not
increase repeated lows. Below 2000, repeated lows fell by 0.48 points
[0.34, 0.63]. Coverage stayed 90.73%. On 881 exceptional contrasts
net changed by +0.11 [−0.34, +0.57], including −1.09 [−8.33, +6.25]
on just 46 at 800–999. Intervals use 5,000 paired player draws with
the five reference tables held fixed. Net is the mean of signed high
and low differences. With unchanged highs the five-count gap is
−5 / (2 × 255). Neither the tactical proxy nor these changes measure
error in a player's strength estimate.

## Additional beginners and stability

| Supplement | Pairs | E377 | E440 | Volume control | Net change, points |
|---|---:|---:|---:|---:|---:|
| Below 800 | 61 | 12 / 14 | 5 / 5 | 4 / 6 | −1.64 [−7.26, +4.17] |
| 800–999 | 260 | 26 / 42 | 4 / 16 | 4 / 17 | −0.77 [−3.09, +1.56] |

Below 800 the direction reversed. At 800–999 the useful deficit was
five in [June calibration](../E440-peer-widths/RESULT.md), five here
and four in the supplement. For the latter two, the peak/rate monotone
ceiling allowed just four and three recoveries respectively with no
additional cleaner flags. Leaving each player out introduced three
cleaner flags in each. Matched product wins/losses were 12/11 and 8/10.
The two early severe losses rule restored 0 / 4 and 1 / 1 respectively,
and 1 / 0 at 1000–1399 in general. No reliable rescue.

## Verification and next action

Two clean exports of `ec5cd7e3` reproduced every reference row, receipt,
result and derived cache. All 31,335 games and 1,012,221 decisions were
checked with saved SF19 Lite evidence. Each of five folds excluded the
scored players and opponents. Beginner reference support ranged from
339–364 accounts for WDL and 349–373 for the other curve. The extra 445
players contributed to neither the reference nor general totals. These
are development histories previously used for reference construction.

Six tests passed per export. Times were 395.49 and 395.46 seconds on one
logical CPU. Four JSON files total 121,404 bytes. The two 4,148,762-byte
caches remain ignored under
`research/runs/E443/34fc187cffff44bb9ad0e59bc212489c`.
[Rerun](plan.md#reproduction) from the inherited references.
No new searches, downloads, independent tests or production changes.

Check whether E440 chooses better games after matching flag counts
within the judged comparisons themselves. A third, unjudged game can
absorb changes in the full-band control. Repeat on the June calibration
sample before considering another selector.
