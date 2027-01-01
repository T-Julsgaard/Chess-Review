# E361 · Six-game histories

2027-01-01 · [Collection](plan.md) · [Analysis](analysis.md) · [Runbook](runbook.md)

**Six games helped intermediate estimates but left the beginner
problem unresolved.** [Interactive comparison](../E364-history-limits/report.html) · [Aggregate](train-results.json) · [Main](train.json) · [Replay](train-replay.json)

Mean absolute error fell by 10.23 rating points overall, just above the
10-point target. All five folds improved. Below 800 the estimated
loss of 7.61 points exceeded the five-point tolerance. With only 57
players in this band, including two from the general draw, the data
cannot establish the size or direction of the change. Every six-game
estimate in that band was too high and 47 missed by at least 300
points, up from 38 on the first three games. Keep the three-game
research control. Do not request more history in the extension.

## Comparing the same people

E315 direct, raw rating-point errors against the pregame-one rating.
Positive gains favor six games. Brackets give paired 97.5% intervals
from 20,000 draws conditional on the fitted models. General rows exclude
supplements. Band rows include them. The last column counts reductions
from a displayed score already at or below the rounded target, divided
by all reductions for that band.

| Group | Players | First three | All six | Gain [interval] | Further cuts / visible cuts |
| --- | ---: | ---: | ---: | ---: | ---: |
| General | 1,500 | 186.27 | 176.03 | 10.23 [6.54, 13.86] | 280 / 539 |
| General below 2000 | 1,322 | 165.13 | 153.78 | 11.36 [7.51, 15.27] | 219 / 478 |
| Below 800 | 57 | 384.51 | 392.13 | −7.61 [−25.57, 10.30] | 0 / 18 |
| 800–999 | 284 | 295.34 | 295.70 | −0.36 [−9.28, 8.36] | 0 / 103 |
| 1000–1399 | 583 | 164.66 | 152.57 | 12.09 [5.77, 18.41] | 13 / 222 |
| 1400–1799 | 856 | 127.61 | 114.38 | 13.23 [8.59, 17.86] | 177 / 321 |
| 1800–1999 | 257 | 242.54 | 231.77 | 10.77 [1.51, 20.20] | 74 / 77 |
| 2000–2499 | 178 | 343.21 | 341.30 | 1.91 [−9.16, 13.03] | 61 / 61 |

The general draw had 830 smaller and 670 larger raw errors. Of 757
raw reductions, 394 lowered a low or tied estimate further. Rounding
gave 606 improvements, 455 regressions and 439 ties. For 119 players
displayed error grew by at least 100. No new false sub-800 display
appeared. The last three alone beat the first three by 4.15 overall
but missed by an additional 15.23 below 800. The mean absolute change
in recorded rating from game one to four was 12.74 overall.

With the current SF19 Moves only formula, general error was 213.21
on three and 189.73 on six. The corresponding E315 advantage fell
from 26.94 to 13.70. E315 lost to that formula in both groups above
1800. This test estimates strength on a development cohort. It cannot
judge whether a particular game was exceptional. The next [history
diagnostic](../E364-history-limits/plan.md) measures the limits of
changing the relative weight of the two blocks without retraining.

## Source and verification

**Collection verified.** [Inventory](last3-scores.json) · [Verification](last3-verification.json) · [Compact observations](last3-nodes19.json.gz)

Both checks covered 6,645 later games for 2,215 focal players.
All 211,776 decisions matched the precomputed legal masks. The
collector made 303,642 calls including recovery, with 44,761 cache
hits. The compact evidence takes 2,805,223 bytes. D017 remains
unchanged. No additional enrollment and no network access.

## Pause and recovery

**Use this status check across sessions.** The collector's named
pipe was invisible from a separate Windows sandbox. Its `active`
field can be false while searches continue. Never use that value
alone to start another controller or shut down.

~~~powershell
$study = 'research/experiments/E361-six-games'
node "$study/collect.mjs" pause
node "$study/progress.mjs"
~~~

Wait for `pause acknowledged`, zero workers and exit of the original
process. A snapshot only shows the last update. For a fresh start
after an unexpected shutdown, first confirm the old process has
exited. Use the [guarded resume command](runbook.md#2-interrupt-safely)
once. It repeats source and cache checks before loading completed games.
The saved counter may temporarily show zero during readmission. No
searches may start until checkpoint validation finishes.

At `0d47896c` source and cache checks found 211,776 focal decisions
in 6,645 games. The 24-game pilot projected 22.67 minutes of search
using eight workers and 29,770,311 compressed bytes. A controlled
pause requested after 659 games drained all eight in flight and
exited cleanly with 667 files, 21,812 decisions and 30,996 calls.
At `31582f73`, all 33 bound files were unchanged. The resumed
controller repeated admission, checked the 667 files before resuming,
then finished collection and proof review in 1,995 seconds including
a period with four concurrent tactical workers. A separate process
repeated D001 D002 collect preflight, cache verification and full raw
proof checks, rebuilding the identical compressed bytes without
searching. Both runs ended cleanly with zero workers. Proof SHA-256
for the compressed observations starts `202bddd0460b`. The compact archive was committed before model evaluation.

[Main](timing-main.json) and [replay](timing-replay.json) at
`5f0e3595` took 274.46 and 274.75 seconds on one logical CPU. Each
reproduced the exact E315 fit when holding out fold 4. All five
player folds, 45 feature parity checks, both score cache hashes,
receipts and aggregate SHA-256 `1395e1c2` (prefix) matched.
The first block includes 422,086 decisions for both sides. The
second has 211,776 focal decisions only. Run [both exports](analysis.md#reproduction)
at the pinned revision. Keep their per-player files local.
