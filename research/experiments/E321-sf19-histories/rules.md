# E321 · Frozen comparisons

2026-12-31. [Protocol](plan.md) · [Tactical definitions](mistakes.md)

Score three consecutive selected games of one player together, whether
their colors match or differ. Gaps and intervening games are possible.
Use first-game rating as the label for the whole triple, including each
row of each matched single-game training control. Report estimates of
that recorded rating retrospectively. Neither feasibility in a live
review nor out-of-sample performance on the player's next game follows.

## Features

E315 inputs from the focal side only. Full prefixes include both sides.
No personal identifiers, opponent ratings, declared results, move clocks
or recorded rating as inputs. Use time control as in E315. Keep the
earlier E315 direct prediction out of every trainable feature set.
The frozen E283 and E284 predictions and shipped SF19 moves-only estimate
inside the E315 vector are allowed. Each single-game control uses these
features either alone or with 17 tactical features.

Take the mean of each feature across games. Add max minus min across
games for base, shipped, second and third losses, steady play, repeat
errors, error rate, longest streak, recovery and subsequent loss.
For each tactical feature also include maximum and number of games with
nonzero value. In the separate descriptive report, recurrence means at
least two games with a nonzero value. Repetition within one game cannot
alone satisfy that definition. This is a label association check. No
reviewer established that a flagged move was the cause of the loss.

## Estimation

Primary point comparison uses unrounded, unadjusted estimates. All new
trees use E282 histogram boosting, 240 rounds, depth four, learning rate
0.05, minimum leaf 40, gradient clipped at ±250. Each training history
gets equal influence within its design. E315 direct mean uses the earlier
frozen fit with its own training population. A matched average trains on
three rows per player and the history tree on one. This changes effective
leaf support too. The history experiment tests that full training recipe.

As a secondary sensitivity check, fit an intercept and nonnegative slope
by weighted least squares for each of the five point estimates separately
using the calibration sample. Apply the maps only after averaging, never
to individual games. Test on the untouched accounts. Keep these exploratory.

Two additional trees use all history features, each with a separate
threshold label of zero or 100. Divide by 100 and clip to [0.005, 0.995]
before converting to log odds. Fit a separate weighted sigmoid for each
threshold. Minimize total weighted logistic loss plus half a positive
and half a negative at log odds zero and 0.001 times total weight times
squared departure of the nonnegative slope from one. Pool any reversed
probabilities to their mean at prediction. Test the fixed cutoffs from
the plan. Also audit E318-style caps applied to E315 mean at probability
≥0.5. Cap at 750 on the below-800 event and at 950 on the below-1000
event, using the lower applicable cap. No ratings are changed.

## Reading test-results.json

Each row names the three models compared. The first is stored as base,
the second as plain and the third as rich. The latter two gains use base
as reference. richVsPlain measures the third against the second.
Positive values mean fewer points of absolute error.

| Key | Base | Plain | Rich |
| --- | --- | --- | --- |
| groups | E315 mean | History | History with tactics |
| matched | Matched mean | History | History with tactics |
| tacticalAverage | Matched mean | Matched mean with tactics | History with tactics |
| shipped | Shipped SF19 mean | E315 mean | History with tactics |
| scaled | Recalibrated E315 | Recalibrated history | Recalibrated history with tactics |
| scaledMatched | Recalibrated matched mean | Recalibrated history | Recalibrated history with tactics |
| scaledTactical | Recalibrated matched mean | Recalibrated matched mean with tactics | Recalibrated history with tactics |
| guarded | E315 mean | 750 cap only | Both caps |

The matched plain history comparison uses matched.plain.gain.
The matched tactical history comparison uses tacticalAverage.richVsPlain.
The added value of tactics within histories uses groups.richVsPlain.
Read each within the desired population. The main below group includes
supplements at unit weight. generalBelow is the natural subset alone.
Use general for weighted overall accuracy, alert precision and reliability.
Do not use the true-band distribution to predict for individuals.

Displayed comparisons use E285 rounding to the nearest 50, including
the target for testing already-low status and the unrounded target for
absolute errors. Count any further cut, including on a tie. Give actual
sampled counts alongside weighted estimates. Use ordinary percentile
intervals without a multiple-testing adjustment for descriptive paired
gains. A zero observed false positive count does not establish safety.
For example, even zero in 200 has a one-sided 95% binomial upper limit
of about 1.49% under independent sampling.
