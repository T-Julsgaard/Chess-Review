# F041 · More history reduces average error but misses many beginners

2026-12-30. [E297](../experiments/E297-longer-history/RESULT.md)
and [evidence](../experiments/E297-longer-history/results.json).
Development only. [Previous finding](F040-protected-history.md).

Across 1,500 unstratified Lichess repeat players, using six
games instead of three reduced average strength error by 14.8
points with clocks and 13.6 without. The study reached only 57
players below 800 out of the required 75, including supplemental
players. Both primary results remain unresolved. The direct
six-game fit further improved general error while increasing
beginner error relative to averaging six predictions.

A classifier using all six games identified more useful
corrections than one using the first three. Even so, at the
0.80 score threshold, two estimates already too low fell
further with clocks and seven without. No threshold met the
safety, coverage and gain requirements. No confirmation or
production use of the reductions. Keep the known rating separate.
These results cannot validate game ranks. Evaluate performance
on both global and peer comparisons independently.
