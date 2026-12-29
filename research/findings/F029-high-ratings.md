# F029 · Combining move evidence improves high-rating estimates

2026-12-29. [E284](../experiments/E284-high-ratings/RESULT.md) follows
[F028](F028-performance-review.md). The frozen E284 combination
improved recorded Lichess blitz rating prediction on 469 players rated
2200+ in 264 disjoint games. Available-clock MAE fell from 448 to 353
for SF19 and from 447 to 358 for SF18. Improvements versus both shipped
and E283 also held with clocks masked. All eight paired 99.375% intervals
exclude zero. Ordinary errors improved. The 1000–1799 group lost up to
3.1 points versus E283. Short games remain unresolved.

In 100 games with a player at 2500+, the 143 eligible players averaged
2583. Both engines averaged about 2136 for them with clocks. Only three
estimates on each reached 2500. High ratings are still compressed.
The independent predictor alone trailed the combination. Feature-level
causes remain untested.

The SF19 peer diagnostic improved average distribution error. Its
percentiles still skewed high among 2200–2499 players. At a hypothetical
3200 both shipped peer models lacked support. Neither diagnostic validates
a performance-to-rating conversion or establishes what happened in a
particular bot game.

**Hold release.** Preserve direct move evidence. Require fresh validation
of uncertainty and high-rating thresholds including separate elite
development quotas. [D006](../datasets/D006-high-ratings/README.md)
was consumed by E284. Use it for development only.
