# E323 · A check evasion can expose the piece it leaves behind

2026-12-31 · Reproduced on two clean exports. **Board-rule defect reproduced. Final Brilliant labels untested.** No production changes.

The current classifier accepted a supposedly voluntary offer in 15 deliberately constructed positions where **every legal response to check loses material on the studied piece**. In the isolated candidate, checking the actual legal alternatives while in check corrected all 15 and preserved all 49 genuine local saves. This is a finite mechanics test. The 15 cases do not estimate a frequency in people's games.

## Why this happens

In [configuration 14](evidence/results.json), Black has just played ...Na3+. White has exactly two moves.

```text
8/8/8/8/1pkq4/n3b3/1PK5/R7 w - - 1 2
```

* **Rxa3** allows ...bxa3 bxa3. White gives five points for a knight and pawn, losing one net.
* **bxa3** uncovers the diagonal from d4 to a1. After ...Qxa1 White has traded the rook for a knight, losing two net.

The shortcut in [couldBeSaved](../../../analysis.js#L1166) sees that the rook starts unattacked and a different piece can move. It never checks the exposed diagonal. In configuration 12 only the black queen on d4 becomes a rook. Now bxa3 really can leave the white rook safe. The candidate kept that distinction. In all 32 matched pairs the shortcut said yes for both positions. Exhaustive local analysis found a save in both members of 17 pairs and only the d4-rook member of 15 pairs.

## Frozen comparison

There were 144 legal evasions across 64 setups. Both methods used the same played a1–a3 capture. The candidate disables one shortcut in check, leaving the legal exchange and short refund searches intact.

| Independent configurations | Current | Candidate |
|---|---:|---:|
| False claim of a local save | 15 | 0 |
| Missed genuine local save | 0 | 0 |
| Passed the full sacrifice board test | 40 | 25 |
| Passed despite unavoidable local loss | 15 | 0 |
| Passed with all local saves allowing mate in one | 1 | 1 |
| Exhausted a search budget | 0 | 0 |

Six corrections involved the moving rook and nine the queen. All 25 locally voluntary board admissions survived, with no additions. Both colors and file reflections agreed on every verdict, 256 boards in total. The largest observed local search rose from 7 to 10 nodes against a cap of 128. Recovery used at most 6 of 512. This does not measure runtime on complex games. The [preregistered](plan.md) synthetic criterion passed with no deviations.

**A local save can still lose immediately.** Five configurations allowed mate in one after every local save, counting the studied move itself if it saved material. Four had at least one other local save with every such alternative allowing mate. In configuration 53, both methods admitted Qxa3. The only material-saving alternative bxa3 permits ...Rd2#. This warrants a separate practical-choice test. It is not a failure of the local-material definition.

## Audit and next step

The oracle uses chess.js for legality and independently enumerates every same-square capture, recapture and legal stop. The classifier shares that rules library. The examples share one tactical construction, and synthetic reflections check consistency. No proof covers longer threats, game outcomes, human merit, rating groups or the underlying legality implementation.

Plan `50e92f95`, frozen code `9b1cdaa06ed0baa1d249b31cace75b484727d433`. Run from the repository root with the pinned historical permissions snapshot available as described in [the plan](plan.md).

```powershell
./research/experiments/E323-brilliant-evasions/run.ps1 -Revision 9b1cdaa06ed0baa1d249b31cace75b484727d433
```

Both [main](evidence/run.json) and [replay](evidence/replay.json) passed six controls and the procedural D001 inspect guard. No games, engine searches or model inputs were used. Study stages took 7.8 and 8.6 seconds, with a peak of 288,104 KiB. [Aggregates](evidence/results.json) and [all synthetic decisions](evidence/rows.json.gz) matched byte for byte before compression. The records bind the aggregate and the compact JSON serialization of the rows. Full procedural receipts remain in the local run directories.

Next, replay these same positions through the SF19 review and any required alternative checks. The quality, soundness and winning-alternative rules may already block every erroneous admission. Defer production decisions until that distinction is measured.
