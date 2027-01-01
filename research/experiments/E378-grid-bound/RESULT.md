# E378 · The 50-cell grid cannot meet both requirements in training

2027-01-01 · [Plan](plan.md) · [Certificate](train-results.json) · [Main](train.json) · [Replay](train-replay.json)

**Stop tuning the choices within this grid.** If the six training
bands each reach 85% coverage, at least one of the two intermediate
bands must incur at least 13.83 more units of mean interval cost
than the unpenalized E376 grid. If both beginner groups must also
keep the protected grid's cost or improve on it, the lower bound
rises to 22.69. These are conservative lower bounds on cost, not
points of Elo error. They do not predict outcomes on other players.

## What is actually ruled out?

Keep the same 50 groups, based on the three-game B estimate and
the difference between H and B. Each group can choose any of the
136 E376 intervals around B. The [E376 study](../E376-grid-coverage/RESULT.md)
selected a single assignment. Here every possible assignment is
covered by a lower bound. Even drawing from a mixture of assignments
cannot achieve the goals in expectation for this training panel.
The result does not apply to a different grouping, more information,
a different width limit or a one-game model.

In each band, coverage counts all 10,445 June training players
within their own bands including targeted supplements. Cost uses
the 10,000 general training players only. Cost is width plus 20
times distance outside the interval. The protected E376 choice
increased intermediate training costs by 73.10 and 81.23 versus
its control. The bounds leave room to reduce those penalties but
rule out eliminating both with this menu and the coverage floors.

## Reading the evidence

The [calculation](bound.mjs) assigns each constraint a nonnegative
weight and totals the minimum weighted cost over the 136 options
in each cell. The sum cannot exceed the weighted total of any
actual assignment. It is positive in both tests. Meeting the
coverage requirements would make their contributions nonpositive.
The two intermediate costs must therefore carry at least that
positive amount, after allowing for the weights. This argument
also applies with the additional beginner constraints.

| Conditions on the training frame | Solver rounds | Lower and upper bounds on scaled worst violation | Minimum increase in at least one middle band if conditions hold |
| --- | ---: | ---: | ---: |
| 85% coverage in all bands | 60 | 7.39248297 to 7.39248320 | ≥13.83 |
| Same coverage and both beginner cost limits | 80 | 13.74128828 to 13.74128846 | ≥22.69 |

The middle column combines cost increases with miss-rate excess
scaled by 1,000. It is a bound for randomized policies. The final
column uses only intermediate weights in the denominator. The
optimizer supplies candidate weights and mixtures. The sign and
interval come from integer checks over the complete menu. Inspect
`primary` and `retention` in the certificate for rational bounds,
integer weights and mixture counts. Do not interpret the last
column as the achieved cost of any particular method.

## Reproduction

Both [one-CPU exports](admission.md) at `8d078eb1` reproduced the
E376 training digest, routing, fitted actions, receipt and result
hash starting `7cca8302` in 26.59 and 26.88 seconds. Nine synthetic
checks passed. The fit-only loader drops calibration rows by role
before reconstructing forecasts. No evaluation, engine work or
production change. A separate [verification script](verify.mjs)
enumerates endpoints from signed offsets with no simplex or menu
imports from the solver. It checks both rational lower bounds
against the original training inputs.

The first supplementary check at `7a3fa626` stopped at its equality
assertion. The verifier included beginner costs instead of intermediate
costs in the first problem. This was specific to the additional
checker. The frozen original calculation and certificate are unchanged.
The corrected checker selects only groups with a cost constraint in
each problem. The [regression cases](verify.test.mjs) isolate each
intermediate cost and the additional beginner condition. An
invocation with the revision argument missing stopped at startup.
With the full revision `1efaef0d` specified, the [independent
check](verification.json) and [repeat](verification-repeat.json)
verified both lower bounds in 15.51 and 15.29 seconds. Both
reproduced the original input and evidence hashes. To repeat,
run `node research/experiments/E378-grid-bound/verify.mjs <full revision>`
on one logical CPU after training preflight.

See [E380](../E380-tail-information/plan.md) for a separate test
of whether game variation can locate the ends more precisely.
