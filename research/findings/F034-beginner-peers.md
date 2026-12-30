# F034 · Closer beginner peers and persistent strength bias

2026-12-30 · Rating research · Reproduced · No promotion

[E290](../experiments/E290-beginner-peers/RESULT.md) screened
240 moves-only settings per engine. No setting improved below 800
while meeting the intermediate and general safeguards. Even the best
settings with no pooled intermediate loss added 8–9 points of
1000–1399 error and 10–11 at 800–999. The fallback matched E284 by
construction. On 122 new sides below 800, it still overestimated by
284 points on SF19 and 275 on SF18. The earlier [E289](F033-beginner-validation.md)
augmented correction again reduced beginner MAE at an intermediate cost.

Adding 560 beginner performances cut average local cutoff distance
below 800 from 194 to 71. On 266 sides in 147 new games below 1000,
mean CRPS improved 1.65% and 1.64% versus E289 local, above the 1%
point target. The adjusted absolute gain intervals crossed zero
(−0.046 to +0.124 and −0.044 to +0.113). All 534 sides at 1000+
were unchanged on each build. Tail calibration at 800–999 worsened,
especially on SF18. The original shipped SF19 percentile had better
pooled tail balance on its own metric.

[Registered data](../datasets/D011-beginner-peers/README.md) and
[admission](../datasets/D011-beginner-peers/admission.json).
Disjoint accounts within the existing Lichess blitz frames.
Fixed 20,000-node searches on two builds. Fits, selection and
[results](../experiments/E290-beginner-peers/results.json) reproduced
from clean exports. D011 confirmation consumed. No direct comparison
to the depth-based shipped SF18 percentile. No independent human,
Chess.com, bot or other time-control validation.

**Decision.** Retain the research database. Avoid another uniform
downward correction. Estimate expected harm as well as benefit on
held-out training folds. Protect lower intermediates separately.
Before retesting peers, balance the opponent mix, measure both tails
at 800–999 and plan for a smaller effect on fresh players. A precise
performance Elo still lacks [independent validation](F032-performance-tails.md).
