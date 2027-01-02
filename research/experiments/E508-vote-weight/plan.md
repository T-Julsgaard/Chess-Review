# E508 · Is the vote weight the problem?

2027-01-02 · D025 June fit only · exploratory feasibility diagnostic

[E507](../E507-held-ordering/RESULT.md) found worse predictions in
all five folds. Determine how much could be rescued by adjusting
the reliance on those votes alone. Reproduce E507 and its input
chain and match the reference predictions. Keep the 10,000 general
histories, timed primary and plain secondary, target before game
three and all original query and reference partitions.

## Hindsight forecast limits

Let p be E503 safety, k the vote count, and q the fraction supporting
a reduction, setting q to p for no votes. Original vote prediction
is p + k/(k+8) times (q−p). Minimize Brier loss over convex blends
of p and q. Compare one common weight, any weight nondecreasing
with k, and independent weights by k. This includes every constant
prior strength for the nondecreasing rule. Compute the quadratic
coefficients directly. For increasing weights use weighted isotonic
regression via pooled adjacent violators, clipped to [0,1]. Check
against exhaustive contiguous partitions on synthetic cases and
verify the nested optima. These use the outcomes on purpose to give
upper bounds. Repeat within each outer fold separately.

To isolate reference identities from position, take d equal to the
E507 vote forecast minus its geometry control. For an additive
adjustment p + a d the reduction in Brier loss is
2a mean((safe−p)d) − a² mean(d²). Report the linear term's coefficient
and the peak over nonnegative a, without clipping forecasts. Use
E507's paired 5,000 cluster draws as a descriptive check. This
tests a single direction at the original score, with no causal or
independence claim.

## Consequences for actual rating steps

Also bound binary selection for every rule nondecreasing in p
and q within each k. Allow different rules across counts including
zero. This includes any threshold on the above blends. As in E505,
never select a person dominated on both axes at the same k by
someone who cannot be safely selected. With perfect knowledge grant
each admissible person the best legal raw and displayed gains
independently over all E499 downward steps. Begin at E414 R.
Require half the gain of E321 H over the E315 three-game mean B
on both scales in both beginner bands including all holds.

Test E503 safety from R, then protect only against further cuts
from an already-low or equal R and ignore every negative contribution.
A failure of this relaxed ceiling rules out tuning vote weights for
the protected beginner task even without intermediate mean constraints.
No passing ceiling would establish generalization or safety from B.

Run replay.ps1 -Revision <frozen commit>. Sequential clean archives
with verified preflight, one logical CPU and 6 GiB Node heap. Budget
15 minutes and 4 MiB output per pass. Compare receipts, results and
normalized records. No downloads, engine calculations, production
edits or July access.
