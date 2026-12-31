# E326 · The 15 unavoidable offers all stayed Best

2026-12-31. Both clean exports reproduced. **Zero of 15 configurations received Brilliant in either color.** No production changes.

[E323](../E323-brilliant-evasions/RESULT.md) found a real error in the local test for a voluntary piece offer. Here, Stockfish 19 Lite chose the studied capture as its top move on all 30 affected boards but reported a forced loss by mate every time. The review therefore assigned **Best**. It rejected the move for Brilliant on soundness before consulting the material rule. In E323's example 14, both orientations scored mate against the mover in three.

This distinguishes two questions. The board test can wrongly say a sacrifice was voluntary. Here the mistake changed **no final annotation**, because the resulting positions were already losing. Finite mate reports describe the shipped engine's assessment. They do not prove every mating line.

## Complete paired comparison

Every setup had the preceding knight check and the original played capture scored from the full synthetic history. The candidate changed only E323's in-check shortcut. Both app instances reused exactly the same primary scores. Each configuration contributes two boards to the table.

| Played decision | Unavoidable loss | At least one local save | Total |
|---|---:|---:|---:|
| Boards | 30 | 98 | 128 |
| Matched the engine's first choice | 30 | 59 | 89 |
| Required a separate played-move search | 0 | 39 | 39 |
| Below the soundness floor | 30 | 88 | 118 |
| Current board rule passes in isolation | 30 | 50 | 80 |
| Candidate board rule passes in isolation | 0 | 50 | 50 |
| Board rule actually consulted during classification | 0 | 10 | 10 |
| Current or candidate final Brilliant | 0 | 0 | 0 |
| Any final label change between methods | 0 | 0 | 0 |

All 80 current board admissions failed soundness. A direct board check after classification established this separately, without recomputing the labels. Across all 128 decisions the engine returned a losing mate on 95, and a centipawn evaluation below −50 on another 23. The 10 decisions reaching the board rule failed it in both methods. Those included both decisive roots, so no panel decision requested a two-line verification. Both methods finished with 89 Best, 26 Excellent, 11 Blunder and 2 Miss labels. Score pairs and numerical summaries were identical in both methods.

In the five configurations where every local save allowed immediate mate, all ten played decisions also had a negative mate score. The two orientations of E323's example 53 stayed Best. The remaining eight decisions were Excellent. This illustrates the difference between relative move quality and a good position. The material evidence agreed across reflections, whereas 7 of the 64 configurations changed whether the played choice matched top and 12 changed ordinary final labels across colors. Reflections measure robustness and are dependent.

## Positive and negative controls

The separate [development examples](../../../docs/benchmarks/2026-12-30-engine-retirement/GAME-QUALITY.md) both began as Best and requested a second line. In each arm `offer-rook` became Brilliant after the depth-16 search confirmed mate in two with a −1074 cp alternative. In `offer`, a second mate in four kept the label at Best. Both checks used the actual verification acceptance path. They demonstrate that awards and rejections worked in the harness. They do not establish precision on new decisions.

## Reproduction and audit

[Plan](plan.md) `41e39ce6`. Frozen code `25349b4989cbf5119dd824910df36aedf05012c0`. Use installed project dependencies and the pinned historical permissions snapshot described in the plan.

```powershell
./research/experiments/E326-brilliant-verification/run.ps1 -Revision 25349b4989cbf5119dd824910df36aedf05012c0
$runId = Read-Host '32-character directory name printed under research/runs/E326'
node research/experiments/E326-brilliant-verification/verify-libraries.mjs $runId
```

The [main](evidence/run.json) and [repeat](evidence/replay.json) stages passed three isolated controls, D001 procedural preflight, an E284 guarded receipt, deployed calibration checks and both live engine controls. Neither used any game record. The disjoint controls took 674 and 676 ms, projecting about 43 seconds per panel including extra verification workers. The full study stages took 33.1 and 32.9 seconds. Peak Node memory was 316,684 KiB. No more than one engine ran at once. One pass over the panel used 256 root decisions including the preceding checks, 167 restricted played searches and one additional exact recovery. These counts exclude the two development controls.

[Aggregate results](evidence/results.json), [all parsed observations and command records](evidence/observations.json.gz) and [primary dependency digests](evidence/code.json) matched byte for byte before compression. The observed outputs bind the complete two-ply score pairs and verification results. No human labels were collected.

**Provenance supplement.** After the replay, inspection found that the nested working directory caused the initial `git ls-tree` call to omit the library list from `code.json`. Both archives contained the libraries. The [supplemental verifier](verify-libraries.mjs) used `--full-tree`, compared every one of the 157 library files in both original exports byte for byte with a fresh archive of the same freeze, and checked LF-normalized SHA-256 against the Git blobs. [All 157 matched](evidence/libraries.json). This post-run check made no change to the protocol inputs, observations, classifier or outcomes.

## Decision

The local correction remains unpromoted. These related, mostly losing setups cannot tell us whether the shortcut matters in playable positions or for beginners. The higher-value follow-up is to audit *played* offers on representative games, stratifying by soundness and sampling both accepted and withheld offers. Keep the alternative engine recommendation separate. Measure final labels after verification, and let independent reviewers judge educational merit without seeing engine rankings, ratings or app labels.
