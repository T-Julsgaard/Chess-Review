# F035 · Predicting correction costs and peer context

2026-12-30 · Development evidence · Reproduced · No promotion

[E291](../experiments/E291-error-direction/RESULT.md) reused 4,050
approved Lichess blitz games. Five-fold engine predictions and
held-out reference folds address leakage. The development sets
informed previous decisions. Never interpret the selected effects
as independent confirmation.

- Across both builds, trees with extra beginner games achieved
  only 2.35 and 3.10 points of below-800 MAE gain while protecting
  intermediates. Required 30. Direct weighting can buy large gains
  at unacceptable cost to 1400–1799. Keep E284 as a control.
- Opponent balancing failed. Exactly one of 18 game-condition
  settings passed both builds. Below 1000, among 659 sides from
  359 games, CRPS improved 1.49% and 1.21% versus E290 expanded.
  Ordinary validation alone showed smaller gains. No adjusted
  confidence intervals on this selection sample.
- [Inputs and receipt hash](../experiments/E291-error-direction/prepare.json),
  [first comparison](../experiments/E291-error-direction/results.json)
  and [supplement](../experiments/E291-error-direction/context-results.json)
  reproduced. The sorted peer query took a fraction of a millisecond
  on one desktop. Browser and lower-end hardware remain untested.

Freeze the common candidate for [E292](../experiments/E292-peer-confirmation/RESULT.md).
Length and legal choices can reflect how well a player performed.
A better quality distribution still needs an independent assessment
of unusual games. See [F034](F034-beginner-peers.md).
