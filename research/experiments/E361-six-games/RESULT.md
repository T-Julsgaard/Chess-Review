# E361 · Six-game histories in progress

2027-01-01 · [Collection](plan.md) · [Analysis](analysis.md) · [Runbook](runbook.md)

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
No numerical outcomes yet. Recheck all checkpoints on resume, verify
the final compact archive independently, then run both clean analyses.
