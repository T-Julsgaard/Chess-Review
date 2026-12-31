# E328 · A real Brilliant depended on an unavoidable loss

2026-12-31 · [Plan](plan.md) · [Results](results.json) · [Main](main.json) · [Replay](replay.json) · [Dependency hashes](code.json) · [Compact proof](observations.json.gz)

**One completed Brilliant changed.** The player chose Stockfish's top
move while in check. The piece being offered never moved. Examining
every legal evasion, none saved that piece by the local exchange
test. The existing shortcut counted the exposure as voluntary.
Disabling it while in check removed the award, leaving the numerical
review intact. This is a reason to consider a narrow rule correction.
There is no production change.

## Full eligibility path

Both app harnesses received identical paired evaluations and full
move histories through each target. All 22 changed decisions in
[E327](../E327-brilliant-offers/RESULT.md) came from players starting
below 2000, across 22 games by 21 players. All involved stationary
pieces. Eleven followed the first engine choice. No book overrides,
ambiguous local proofs, timeouts, missing verifications or new awards.

| Original screen | Decisions | Original final Brilliant | In-check correction |
|---|---:|---:|---:|
| Ordinary offer | 1 | 1 | 0 |
| Decisive verification request | 1 | 0 | 0 |
| Near miss | 1 | 0 | 0 |
| Outside window | 19 | 0 | 0 |

For the decisive candidate, a single fresh primary search reproduced
the stored best/played score and recovered the missing line metadata.
The app accepted a depth-16 two-line verification. Its first choice
differed from the original, so the existing rule already withheld
Brilliant. The candidate avoided the verification in that case.
This is one avoided request, with no measured effect on end-to-end
latency. The remaining twenty never reached the board rule.

An independent legal exchange calculation found zero ways to avoid
a local loss in all 22. It follows the original piece through every
legal evasion and prices the immediate exchange on its square.
Other squares, longer tactical compensation and the human merit of
the move lie outside that proof. These diagnostics concern only
Brilliant versus other. Opponent scores were left unavailable.
Ordinary contextual categories, later plies, browser execution and
independent chess judgment were not tested.

## Reproduction

From the repository root with installed dependencies and the
[D024](../../datasets/D024-history-calibration/README.md) snapshot and caches,

```powershell
& ./research/experiments/E328-real-brilliant-labels/run.ps1 -Revision ea0879bf98deaf6a218f83ea302810f64b3436fe
```

D001 and D002 test preflight passed twice. Four synthetic tests, 30
prior-score controls, the positive and negative live controls, the
deployed opening dictionary, all dependencies, exact paired score
identity and both replay hashes checked. Main and replay took 63.786
and 61.575 seconds. Their compressed observation files were identical
at 868 bytes. Peak process memory was 630,920 KiB.

Next, test the shortcut change on a second, disjoint set including
positive voluntary offers, checking both awards removed and awards
preserved. Verify deeper soundness independently. A real case shows
a mechanism and cannot estimate its prevalence in extension use.
