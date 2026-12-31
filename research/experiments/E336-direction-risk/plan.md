# E336 · Learn when a downward correction would make an estimate worse

2026-12-31 · Research only · [D025 development](../E325-population-histories/RESULT.md) · [D026 confirmation](../E335-peer-confirmation/plan.md)

## Question and roles

Can three games of move evidence identify an overestimate without
also cutting an already-low estimate? E325 showed that requiring
agreement on a large correction missed almost every beginner. Keep
the same safeguards. Change what is learned. No changes to the
extension or to the one-game or Peers displays.

Use the 10,000 general June fit histories only for training. Both
E315 and E321 predate D025. Use the disjoint 2,317 June calibration
histories with the E325 sampling weights for thresholding and
diagnostics. August results motivated the study. Do not fit on them.
Freeze all code and coefficients before July evaluation. Use only
the D026 July test histories, excluding every previous participant
and opponent as in E335, with **unit** weights in the natural sample.
Report supplemental below-800 players only in a separate expanded
diagnostic and as a further safety veto. Never use them to meet the
minimum sample size. Do not interpret the eligible close-match blitz
population as extension usage.

## A single proposed correction

Let B be the three-game mean of E315 direct forecasts, H the frozen
E321 plain history forecast and D the 50-point grid clipped to
0–5000. Use only actions where D(H) < D(B). Keep B on deferral.
Target y is the first pregame rating. Forecasts use E321's 179
history features, B, H, their gap and the range of the three direct
forecasts. Exclude IDs, account ratings, weights, roles, opponent
ratings, result, clocks spent and all peer scores. Preserve E315's
original game features. No extra search.

Fit two E322 regressions (240 rounds, depth 4, minimum 40 units).
No supplemental fits. These are scores used to order decisions,
not calibrated probabilities.

1. For all 10,000 players predict the indicator D(B) ≤ D(y).
   On any actionable cut this is exactly the union of raw and
   displayed further-cut events, since D is nondecreasing. Count
   ties against safety.
2. On visible actions alone predict normalized absolute-error gain
   (|B − y| − |H − y|)/(B − H). It lies in [−1,1]. It is negative
   if the drop overshoots so far that the correction is worse.
   Reject any action with predicted gain ≤ 0.

On June calibration, accept eligible actions with danger score
strictly below the minimum among eligible unsafe actions. If no
unsafe case exists allow all eligible cuts. Keep tied scores together.
Use the full drop to H. Report the most optimistic possible gain if
all harmful actions remaining inside this accepted set were deferred
with perfect hindsight, always dividing by the full beginner group.
No selection based on that diagnostic. Report the frozen rule in July
even if June fails, retaining B as the selected estimate in that case.

## Checks and boundaries

Compare current SF19 Moves only averaged over three games, B, H,
unrestricted visible drops, positive predicted gain alone, danger
alone calibrated on all visible drops, and a calibration gap ranked
by largest drop at most the primary's raw count, including whole
tie blocks. For context show fixed risk-score ceilings of 0, .05,
.10 and .20 with the gain filter. These are descriptive only.
They cannot replace the primary. Keep all deferrals in mean errors.
Report cut rate and risk per cut, further cuts per already-low player,
raw and shown error, signed bias, crossings and counts of helpful,
harmful and ≥100-point harm. Report the number of cases in which
a cut helps on the raw scale and hurts on screen or vice versa.
If no further cut occurs, report the exact one-sided 95% upper limit
1 − .05^(1/n) per issued action only for frozen rules on independent
unit-weight July general histories under the independent common-risk
assumption. With no actions leave this undefined.

Apply [E325 safeguards](../E325-population-histories/rules.md) to
the natural data. Require strictly positive gains in each beginner
band retaining at least half the positive E321 plain improvement.
Require no deterioration at 1000–1399, 1400–1799, 1800–1999, below
2000 or overall, zero raw and displayed further cuts anywhere and a
real change. At least 25 calibration and 100 July players per checked
band through 1999. Require a positive lower 95% paired limit below
2000 and in both beginner bands in July. Use the E322 fixed-mix
5,000 player draws, seed 322. Hold back the rule unless both stages
pass. Even a pass establishes neither universal safety nor better
game-by-game performance recognition.

## Reproduction

Run D001 and D002 preflight and pinned source permission before any
access. Rebuild E325 inputs from its locked June feature archive,
and July from guarded E335 membership and score observations. Check
complete digests, code, role and membership, current position order
and engine bindings. Require independent main and committed export,
byte-identical fitted models, aggregate results and extracted July
features. One CPU per process, 36-game extraction pilot, two hours
per stage and at most 256 MiB retained per stage. Record timings,
commands and environment separately from deterministic results.
No concurrent training during the 12-worker search. No production
candidate can be selected on the July results.
