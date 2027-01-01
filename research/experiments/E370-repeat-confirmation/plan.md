# E370 · Does a second set of games confirm a beginner estimate?

2027-01-01. Development only, on exposed D017. No fresh holdout,
production change, network, per-player reporting or new engine work.

[E361](../E361-six-games/RESULT.md) and [E364](../E364-history-limits/RESULT.md)
found that both three-game averages of the single-game E315 predictor
were too high for all 57 beginners below 800. A blend cannot recover
a rating outside those endpoints. Instead test the separate E321
plain model H, trained to score a whole triple directly. Its earlier
intermediate regression makes agreement on an independent block
of moves worth checking. Games 4–6 belong to the same player, so
the two estimates can share persistent error. The analysis is
retrospective and does not establish prospective strength.

## What stays separate

See [loader and replay](loader.md). Guard D001 D002 train. Preserve
D017's original five folds with all opponents kept together. The
published E321 plain tree already saw four of these folds. Never
apply that tree to its own training rows as evaluation. Refit H for
each held-out fold using the remaining 1,772 histories and the same
412 additional fit histories in their original order. Verify that
excluding fold 4 exactly reproduces the original H tree. Refit E315
under the E361 protocol, reproducing the entire E361 aggregate and
prediction proof. No training on games 4–6. Never use E361's private
cache. Keep ratings, participant identities, game outcomes, opponent
estimates and clock traces out of prediction. Use only the first
rating as the outcome and for subgroup accounting.

## One rule, two controls

B averages the three raw E315 direct scores from games 1–3. H1 and
H2 score games 1–3 and 4–6 respectively with the same held-out E321
plain tree. Use E285's 50-point grid. The primary proposal lowers B
to max(H1,H2) only if both history estimates display below 1000 and
the higher estimate displays strictly below B. Otherwise keep B at
full precision. Do not select thresholds after observing results.

Compare with raw H1 (unrestricted) and a single-block rule using
H1 alone with the same visible-decrease and below-1000 requirements.
Count first-only, second-only, both and neither low signals. Within
each band compare the actual overlap to the product of the two
observed marginal rates. The product is descriptive. It cannot
establish independence or rule out confounding by strength.
Count how many further cuts disappear, how many helpful cuts vanish
and how often repeated evidence still cuts too far.

For every first-block-eligible player compute an upper bound on
possible positive gain. With hindsight one could move from B to the
closest point to the target in [H1,B]. For the joint rule restrict
eligibility to corroborated cases and the interval to [max(H1,H2),B].
Compute the corresponding grid bound separately. The bound grants
perfect knowledge of each rating and is never a prediction.

## Accounting and decision

For raw and displayed estimates, report MAE, bias, gain over B,
numbers improved and harmed, errors worsened by at least 100,
cuts, cuts when already low or tied and new false sub-800 estimates.
All error amounts compare to the unrounded pregame-one rating.
For displayed direction only, compare both B and target on the grid.
Use 20,000 paired whole-player draws, E297 seed 297, central 97.5%
limits for gains and the paired change versus single-block gating.
Keep each player intact. Descriptive only, conditional on the fitted
models, with no adjustment for multiple comparisons or dependence
from overlapping training folds.

Use E361's 1,500 unstratified players for the general group. Show
that group below 2000, plus bands including supplements, split at
800, 1000, 1400, 1800 and 2000. No pooling supplements into general.
Require lower paired gain limits above zero in the general draw
below 2000 and both beginner bands on both scales. Require at least
half the positive H1 gain over B in each beginner band, no loss
overall or at 1000–1399, 1400–1799 or either higher band, actual
changes and zero further cuts including ties anywhere. Keep the
75-person minimum below 800. The available 57 necessarily leave
support unresolved. Report numerical failures separately and never
promote the rule or open a fresh test on this evidence.
