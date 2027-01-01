# E361 · Six-game histories

2027-01-01 · [Collection](plan.md) · [Analysis](analysis.md) · [Runbook](runbook.md)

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
for the compressed observations starts `202bddd0460b`. Commit these
observations before the paired model evaluations.
