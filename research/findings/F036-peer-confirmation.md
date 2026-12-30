# F036 · Game conditions improve average peer predictions modestly

2026-12-30 · Reproduced on new accounts · Decision criteria missed

[E292](../experiments/E292-peer-confirmation/RESULT.md) tested the one
shared setting from [F035](F035-error-direction.md). On 500 previously
unused Lichess blitz players, one per game, half below 800 and half
800–999, a peer distribution partly weighted by game length and legal
choices improved the mean quality CRPS relative to E290 expanded.

| Build | Relative gain | Absolute gain and adjusted 97.5% interval |
|---|---:|---:|
| Stockfish 19 | 1.108% | 0.02024 [0.00979, 0.03095] |
| Stockfish 18 | 0.949% | 0.01594 [0.00714, 0.02488] |

The average effect cleared zero on both builds. SF18 missed the
required 1% relative improvement. Below 800 on SF19 the combined
fifth-frequency error rose 0.8 percentage points, failing the
no-worsening rule. Only 10 and 12 games changed top, middle or
bottom classification. All 55 additional sides at 1000+ matched
the old local method per engine.

[Guarded inputs](../datasets/D012-peer-confirmation/README.md),
[admission](../datasets/D012-peer-confirmation/admission.json) and
[results](../experiments/E292-peer-confirmation/results.json).
Frozen 20,000-node observations. Clean replay matched. Same source
months, no bot tests or independent human assessments. This does
not measure single-game Elo or prove the flags are right.

**Hold.** Examine low bottom-fifth frequencies on development data.
Check strong short games independently. Do not tune on D012 or
relabel these research results as an extension improvement.
