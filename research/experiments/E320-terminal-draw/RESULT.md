# E320 · Terminal draws did not change a displayed rating

2026-12-31 · Reproduced diagnostic on exposed D018 test data · No production changes

[Plan](plan.md) · [Results](results.json) · [Main run](main.json) · [Clean replay](replay.json) · [D018 registration](../../datasets/D018-independent-ranks/README.md)

**Neither displayed estimate changed on any of the 10,320 sides.** Two unrounded Moves only estimates changed, by at most 0.00596 rating points. SF19 Peers never changed, even before rounding. This edge case deserves a correctness check, but fixing it would not have made a visible difference in these games.

## What reached the rating calculation

Both methods were available throughout. The two passes used all 5,160 games and 335,164 plies. The 1,720 focal players each contributed three games against three distinct opponents. Both ratings were below 2500. The sample includes extra lower-rated groups.

| Count | Both sides | Focal players only |
| --- | ---: | ---: |
| Player-games | 10,320 | 5,160 |
| Nonforced decisions | 331,502 | 165,841 |
| Best or played move ended in insufficient material, nonforced | 59 | 29 |
| Additional forced decisions excluded | 3 | 1 |
| Same drawing move chosen by player and engine | 54 | 28 |
| Two distinct drawing moves | 1 | 0 |
| Only the engine's first choice drew immediately | 4 | 1 |
| Only the played move drew immediately | 0 | 0 |
| Nonforced decisions with changed loss or best expected points | 29 | 16 |
| Changed loss | 2 | 0 |
| Changed unrounded Moves only estimate | 2 | 0 |
| Changed unrounded SF19 Peers estimate | 0 | 0 |
| Changed display in either method | 0 | 0 |

The [synthetic controls](../../../docs/benchmarks/2026-12-30-engine-retirement/DEFENSE.md) deliberately concentrated on equivalent captures. Just one nonforced decision in the real panel had two distinct moves that both ended with insufficient material. It already had zero loss. Of the two loss changes, one removed a penalty and neither added a new penalty. The largest absolute change was .007 expected points. Peers still matched the rounded recorded rating in 388 of 5,160 focal performances, reproducing the [previous baseline](../E299-independent-ranks/RESULT.md). Peers needed no fallback.

## Uncertainty and interpretation

| Any event within a three-game group | Groups out of 1,720 | Descriptive 95% Wilson interval |
| --- | ---: | ---: |
| Eligible terminal material draw | 56 | 2.52%–4.20% |
| Changed move loss | 2 | 0.032%–0.423% |
| Changed display in either method on either side | 0 | 0%–0.223% |
| Changed display in either method for the focal player | 0 | 0%–0.223% |

The primary threshold of one or more changed groups was not reached. These intervals treat disjoint groups as independent and only describe the scale of uncertainty here. They are not upper bounds on all users. D018 was previously examined. Its blitz games cannot establish behavior against bots, the quality of single-game performance judgments or the effects of other draw rules. This study did not evaluate displayed accuracy.

**Next step.** Keep the synthetic terminal cases in regression testing. Prioritize a wider independent performance review over a rating intervention for insufficient material. Any later terminal handling change should still preserve a penalty for drawing when an actual win was available.

## Replay and cost

From the repository root, with the original pinned admission snapshot available, run

```powershell
./research/experiments/E320-terminal-draw/run.ps1 -Revision ff88ca030ee1b288ed707bd41d4431fce0d007e0
```

Both clean exports passed test-purpose preflight, five artificial fixture checks and guarded validation of the registered D018 membership and retained 20,000-node SF19 Lite scores. No new searches or acquisitions were made. Source reconstruction and search regeneration were outside this diagnostic. There were no protocol deviations.

The aggregate SHA-256 matched exactly at `ae15885a0531d4bb35186439145a56b8ad5a7a79a84531183aded55fa4bdd055`. The two single-worker calculations took 45.8 and 30.4 seconds after preflight, peaking at 616,520 KiB. Temporary exports, archives and run directories used 64,251,038 bytes. The two retained manifests and aggregate total 13,229 bytes. Full receipts and output hashes are regenerated in each `research/runs/E320/<run>/<stage>/research/runs/E320/<stage>-<timestamp>` directory. No row-level evidence is copied to this report.
