# D022 · Beginner calibration histories

2026-12-31 · [Protocol](../../experiments/E317-beginner-intervals/plan.md) · [Results](../../experiments/E317-beginner-intervals/RESULT.md)

## Origin and scope

The [Lichess open database](https://database.lichess.org/) publishes
standard rated games under CC0. Rechecked the [terms and extraction plan](../../experiments/E317-beginner-intervals/terms.md)
before the pilot. Use only the registered August 2026 standard export,
with D001 and D002 preflight and the shared permission guard against the
same pinned source as E281. No private games or reviewer assignments.
The 210-frame [inventory](acquisition.json) records exact byte ranges,
compressed and decoded hashes and the source approval. The 209 retained frames occupy
983,578,507 compressed bytes in the local frame cache. Do not copy the
cache into a release.

The [selector](../../experiments/E317-beginner-intervals/panel.mjs)
excludes all previous participants through D021 using the E297 prior
roster and the verified D017 through D021 registrations. Within D022
each focal player has three chronological eligible games against three
distinct opponents at one time control. No account occurs in another
history, including as an opponent. Selection uses account and time
control hash order. The first 2,500 histories are unstratified within
the eligible pool. The remainder oversample rating bands. Neither is
representative of the extension's users. Use the general sample for
overall estimates. Band summaries include their general members.

The window included one previously registered frame. We skipped it,
leaving 209 new frames and 3,008,283 complete records. Of 520,966
metadata candidates after filtering, 4,828 focal histories qualified
and were selected. The extra below-800 quota filled 228 of 600,
with 800, 450, 450 and 400 additional histories filling the other
bands in ascending order. No replacement window. There are 19,312
distinct accounts and 14,484 games in total.

| Role | Histories | Games | Compressed bytes |
| --- | ---: | ---: | ---: |
| Training including range shape | 1,932 | 5,796 | 1,989,569 |
| Calibration | 966 | 2,898 | 1,001,799 |
| Test | 1,930 | 5,790 | 1,986,671 |

Both runs used `cffa1112`. Selection took 852 and 876 seconds with
peak memory below 2.7 GiB each. All three file hashes matched.

## Reuse and recovery

The [manifest](manifest.json) and [independent replay](registration-replay.json)
bind selection, compressed files, decoded hashes, role counts and
receipts. Every model run verifies the selected role directly against
the original archive bytes, with legal move reconstruction. Training
reads only training and calibration files. The held-out histories
are exposed by E317 evaluation. Reserve different players for future
confirmations.

From the repository root, set E281_SOURCE to the approved pinned
snapshot if different from the default. Keep the existing verified
E297 prior cache. After the collect preflight, restore missing frames
from the frozen inventory with the command below. Rerunning restore
rechecks existing files. Stop on any mismatch. The replay creates a
new export and reconstructs the registration without overwriting it.
Compare counts, quotas, files, code and receipt with the manifest.
See E317 for training and evaluation. No new engine observations.

```powershell
$study = 'research/experiments/E317-beginner-intervals'
npm.cmd --prefix scratch/verify-d001-qJi4j5 run research:preflight -- D001 D002 --purpose collect
node "$study/source.mjs" restore
& "./$study/replay.ps1" -Task panel
```
