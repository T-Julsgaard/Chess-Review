# E344 · Patterns across three games

Append the 17 fields from [persistence(x, q)](persistence.mjs) to the
[E321 history](../E321-sf19-histories/model.mjs). No additional engine
work. The function uses only per-game decision counts and five fields
already stored in the E325 archive. It ignores player identity, rating,
result, timing, sample, weight and the other measures in `q`.

## Recovering counts

Let N be `q[i].n`, the focal player's nonforced decisions. Recover C as
`expm1(eligibleCount)`. [E315](../E315-moves-recognition/model.mjs)
counts a decision as contested when the best expected score lies in
[0.10, 0.90]. The four event types below also define the field names.

| Type | Per-game count | Denominator before smoothing | Add to numerator / denominator |
|---|---|---|---|
| errors | `errorRate × (C + 8) − 1` | C | 1 / 8 |
| repeats | `repeatErrors × (C + 5)` | C | 0 / 5 |
| adverse | `tactic_adverse × (N + 5)` | N | 0 / 5 |
| loose | `tactic_loose × (N + 5)` | N | 0 / 5 |

Errors lose at least 0.15 expected points in contested decisions.
A repeat follows another such error within three nonforced decisions
in the same game. [E321 tactical events](../E321-sf19-histories/mistakes.mjs)
require a non-top move losing at least 0.10 expected points. Adverse
events count decisions with a missed material opportunity, avoidable
material exposure, missed mate or avoidable mate offer. Loose counts
the subset with avoidable material exposure.

## Exact outputs

* `persist_choices` and `persist_contested` sum N and C respectively.
  `persist_supported`, `persist_errorGames` and `persist_repeatGames`
  count games with positive C, errors and repeats respectively.
* For each type above, `persist_<type>Rate` pools event counts and
  denominators across all games, then adds the smoothing constants
  once. `persist_<type>PairMin` takes the smallest similarly pooled
  rate among the three pairs. `persist_<type>Multi` counts games
  with two or more events of that type. For example, six errors in
  one game give `persist_errorsMulti` equal to one. Two errors in
  each of three games give three.

## Validation and limits

Require three aligned entries, integer N from 10 to 200 under the
400-ply limit, matching sequence fields in both E321 vectors, finite
nonnegative inputs and counts within 1e−8 of integers. Require
C ≤ N, errors ≤ C, repeats ≤ max(0, errors − 1) and loose ≤ adverse ≤ N.
The loader must establish game identities and order. The counts alone
cannot detect every possible mismatch.

Zero contested opportunities retain the smoothing value 1/8 for
errors and zero for repeats. Pair minima can reflect sparse support.
These summaries ignore chronology and reuse overlapping decisions.
Tactical counts depend on engine losses and cannot independently
validate playing strength. [Synthetic checks](persistence.test.mjs)
cover all six game orders, support, clustering and validation.
