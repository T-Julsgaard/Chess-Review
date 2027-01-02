# E471 · Can two earlier games put a third performance in context?

2027-01-02 · D025 June development · Account-free performance only

[E384](../E384-recent-comparison/RESULT.md) required game three to
differ from both earlier games on both scales. Few players qualified.
Here use all eligible ordered histories below 1800, one third-game
prediction per player. Compare that game to players whose first two
looked similar. No numerical Elo change, no extra games assumed for
the extension, and no implication of a trend or complete account history.

## Frozen design

Use the verified E453 rows and reference, E325 features and E467 labels
as corrected. Require aligned memberships, prior game ratings, decision
counts, scores and fold exclusions. E325 validates strictly increasing
timestamps within a history and E315 forecasts each game separately.
Use only mean raw E315 direct prediction from games one and two to
describe earlier strength. No recorded rating, current E315 prediction,
outcome, tactical label, or eventual three-game forecast in the candidate.

Use one game-three RMS quality per general June fit player across all
10,000 histories as the reference. For each general fit history omit
the player's whole fold. Use all general fit references for calibration
and extra beginners. Freeze these four percentile calculations.

* Unconditional game-three RMS. This is the account-free comparator.
* Length only, Gaussian weight in log2 nonforced game-three decision
  count with standard deviation 0.5 (a factor of √2).
* Earlier play only, Gaussian weight on earlier mean with the E330
  200-point bandwidth.
* **Primary** joint comparison, product of both weights.

Same midrank ties and half-observation regularization as E330, effective
reference count at least 20. Upper and lower deciles flag unusually
strong and weak games, respectively. Keep abstentions. Report the
original recorded-account RMS percentile as context only. A diagnostic
equal-volume comparison uses the same number of strongest and weakest
ranks as the primary within each evaluation cell, on common support,
without breaking ties at a cutoff. Report achieved counts. This check
uses the evaluation distribution and cannot be a deployment policy.

## Tests

Use the tactical audit independently of any selection by engine
scores. Compare corrected game-three adverse rate with the pooled rate
of the two earlier games (total adverse divided by total decisions).
A reduction of at least five percentage points favors a high, an
increase of at least five favors a low. Keep smaller differences
including ties inconclusive. Separately count movements of at least
five points relative to both prior games in the same direction.
A favorable direction is a proxy, never proof of a deserving player.
Count right, opposite and inconclusive separately for each tail,
unsupported and neutral predictions. Include paired 5000-draw
whole-player intervals for right and wrong changes with seed 471 onward,
omitting fewer than 40 players or degenerate intervals.

Keep calibration and held-out fit separate by first rating and retain
extra beginners separately. Require no lost coverage, strictly fewer
opposite flags below 1000 in both general samples without fewer useful
flags there. In each intermediate band and each beginner band separately,
require no increase in opposite or decrease in useful flags for either
direction in either general sample. Require no combined net deterioration
(right minus opposite) under equal volume in each such band. No use of
July data, no selection between diagnostic variants. Even a pass is
only for independent follow-up. Neither Elo model changes.

## Reproduction

Run `./research/experiments/E471-prior-performance/replay.ps1 -Revision <full freeze hash>`
with E281_SOURCE, E453 and E467 sources as in E470, plus the E325
committed June feature artifact. Two independent
clean exports on one processor, 6 GiB heap. Synthetic tests then
one pilot on 50 histories. Estimate under three minutes per pass,
1800 second limit and 4 MiB per tracked file. Restart an interrupted
run in fresh exports. Require equal receipt, normalized record and
result hashes.
