# E385 · The Peers projection followed the active review

2027-01-01 · [Protocol and failed attempts](plan.md) · [Paired checks](results.json) · [Replay](check.mjs)

**Both isolated Chrome runs passed.** The opt-in RMS Peers calculation
used the active game and discarded a delayed answer for the previous
game. We used the real review page and packaged engines with four
constructed games and 30,000 synthetic reference rows. No real user,
fitted reference, production setting or rendered rating panel was tested.

## What happened in each profile

| Action | Observed |
|---|---|
| Start four fresh reviews and restore two | No developer module or reference request during ordinary use |
| Select the projection on SF18 or a six-ply SF19 game | Unavailable without requesting the reference |
| Review two 20-ply SF19 games | Both sides agreed with the independent calculation |
| Repeat, change rating mode and restore | Same values with no new engine search. The mode change saved the preference |
| Hold the old response, switch games and release it | One abort. The delayed answer was superseded and the new game stayed visible to the calculation |
| Return to the short review | Unavailable without a third request |

Each profile produced seven ready projections and three unavailable
ones. All checked projections left the observed page markup, review
state and storage unchanged. The mode change and library navigation
themselves ran outside those windows. No latency or rating quality
claim follows. A synthetic reference cannot establish accuracy for
beginners.

## Startup and shutdown

The first two attempts failed the global zero-target rule. The second
traced three outside service workers to before navigation. The third
stopped before the first review when unexpected targets appeared at
startup. Keep all three out of the acceptance count.

At `34ca4b3f`, the fourth and fifth attempts waited 45 seconds before
loading the temporary extension. In both profiles, Chrome had zero
worker targets at startup, three at 20 seconds and zero at 44.5
seconds. Their purpose is unknown. All preflight and shutdown checks
remained in force. Each run recorded four review tabs removed, four
worker termination calls, four matching page and worker lifecycles
and zero remaining worker or review targets on the first final poll.

The runs used Chrome 159.0.8154.113 on one logical CPU. The [offline replay](check.mjs)
verified each package, event stream, lifecycle, game switch and
projection, then compared the two summaries exactly. The local run
directories were `run-BM55nM` and `run-89aXy4` under `research/runs/E385`.
Seven synthetic checks also passed. No changes to the extension.
