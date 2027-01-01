# E378 · Can any choice of E376 ranges protect intermediates?

2027-01-01. Training-only diagnostic. No production, point estimate
or evaluation change. [E376](../E376-grid-coverage/RESULT.md)
covered beginners but increased intermediate interval cost.
Check whether the tradeoff follows from those exact cells and
options or only from the fitted choices. No model selection on
June calibration data. See [training admission](admission.md).

## Two nested questions

Keep the original E376 partitions and all 136 choices in each of
50 cells. Every option contains B, uses the 50-point grid, and
has width at most 800. Use all 10,445 June training players to
measure coverage by band. For cost use only the 10,000 general
training players. Cost is width plus 20 times distance outside.
Check that the original two actions recover their original routing,
cost baselines and all six miss counts.

* Primary. Can every band reach 85% coverage while the two bands
  1000–1399 and 1400–1799 each pay at most their own mean cost
  under E376's unpenalized control?
* Retention. Also require both bands below 1000 to pay at most
  their respective mean cost under E376's protected fit. Their
  general training counts are small. Supplements affect only
  the coverage constraints.

No pooled cost constraint. The unpenalized grid already minimizes
ordinary training cost, so requiring no overall increase would
mostly test for ties. Never compare these training losses with
E357's calibration losses or use them to justify a display.

## Certificate

Each cell action contributes a vector. Sum over cells to get
the two changes in intermediate mean cost, then six values of
1000 × (miss fraction − 0.15), then optionally the changes in
beginner mean cost. A policy passes if every component is at
most zero. Scale affects numerical optimization, not the sign
test. Compute integer numerators first. Use a contribution of
850 for a miss or −150 for a hit before dividing by band size.

For any nonnegative vector of criterion weights summing to one,
the smallest weighted sum over all policies is the sum of the
50 independent cell minima. It lower bounds the best possible
worst component, even if policies could be randomized. A **strictly
positive** bound proves infeasibility within this family. If the
other constraints hold, divide that positive bound by the sum of
the two intermediate weights to obtain a lower bound on the larger
intermediate cost increase, provided their sum is positive.

In the opposite direction a policy with nonpositive components
proves feasibility. A mixture with nonpositive expected components
establishes only randomized feasibility. It may rely on fractional
choices unavailable in one fixed mapping. Report separately. An
inconclusive certificate leaves the question open.

## Construction and independent checks

Use a finite zero-sum game to propose multipliers. Start with the
separable response to uniform weights. Solve the restricted game
by simplex with positive payoff shift, then add a minimum-response
policy. Stop after a gap at most 1e−6, a repeated response or 180
policies. The floating solver never decides feasibility. Quantize
weights and mixture masses to integer units of 1e−8 and renormalize.
Recheck every menu entry with integer arithmetic, common denominator
and exact comparisons. Record both rational bounds, distributions,
support policies and solver iterations. Verify weak duality. If
not ruled out, try deterministic assignments from the two original
policies, mixture support and last response. Sweep in cell order
for at most 30 passes to reduce the sum of squared positive errors.
Accept a witness only after checking all unscaled integer totals.

Use [bound.test.mjs](bound.test.mjs) to check a game with known
nonzero value, a conditional cost bound, an exclusively randomized
solution, near-zero rounding, exhaustive small-instance comparisons,
supplements and a full synthetic roster. Require matched code,
inputs, reconstructed model, training evidence, output and receipts
in both [clean exports](replay.ps1). No solver output can identify
a safe correction for an individual or prove a claim about a new
sample. The June training data and choice of model family have
already been studied.
