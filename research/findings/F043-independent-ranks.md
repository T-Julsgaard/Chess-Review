# F043 · Independent rankings and strength

2026-12-30. [E299](../experiments/E299-independent-ranks/RESULT.md)
independently tested [E298](F042-performance-loss.md) and a
weaker variant on 5,160 new games. No promotion.

- None of four ranking choices passed both builds. Full improved
  SF18 separation but increased large engine disagreements by
  200 games for Moves only and 224 for With rating. Below 800
  the SF19 full peer version reversed 39 pairs, up from 29 of 124.
  Blend stabilized results but neither SF19 gain excluded zero.
- For predicting a recorded rating from three games, E284
  reduced general mean absolute error from 218 to 182 on SF19
  and 215 to 180 on SF18. Below 800, overestimation remained
  about 340 and 329 respectively. Do not subtract these group
  means from individual estimates. Preserve the safeguards in
  [F040](F040-protected-history.md).
- With supported SF19 peer ratings, 388 of 5,160 rounded estimates
  matched the rounded input. Eight players had identical displays
  across three games. These calculations cannot diagnose a bot
  import. Check both browser paths, timing and player-facing labels.

Retain the original research control. Keep the public extension
unchanged. Independent reviewers have not assessed the contrasts.
