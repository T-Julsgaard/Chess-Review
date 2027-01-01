# E365 · July replication of deeper Brilliant verification

2027-01-01 · [E351 design](../E351-july-awards/plan.md) · [Amendment](plan.md) · [Results](results.json) · [Cost](cost.json) · [Main](main.json) · [Replay](replay.json)

**Both the preliminary and final checks passed.** The 200,000-node
policy reduced final disagreements with a 1,000,000-node comparison
from 114 to 53 (53.5%) in the July screen. This replicates the
direction of [August](../E343-deeper-awards/RESULT.md) on different
players. All three budgets use SF19 Lite. The deepest evaluation is
a correlated proxy for this application decision. Human preference,
the best move in a position and the accuracy of ratings are separate
questions. Keep this as a candidate for an isolated browser prototype.

## Final labels

Of 8,015 first games, 803 had at least one selected decision. At
689 decisions the route was identical in every arm. They contribute
zero disagreement without assigning an award. The other 217 went
through the application classifier with all three sets of primary
evidence. No check remained unresolved. The 15 extra players
contributed five decisions across four games and no disagreements.
Bands below exclude those extras except where indicated.

| Sample | Decisions | 20k differences | 200k differences | Repaired | Introduced |
| --- | ---: | ---: | ---: | ---: | ---: |
| All selected | 906 | 114 | 53 | 81 | 20 |
| Below 2000 including extras | 776 | 97 | 41 | 71 | 15 |
| Below 800 | 19 | 0 | 0 | 0 | 0 |
| 800–999 | 57 | 9 | 3 | 6 | 0 |
| 1000–1399 | 248 | 25 | 11 | 19 | 5 |
| 1400–1799 | 304 | 40 | 21 | 27 | 8 |
| 1800–1999 | 143 | 23 | 6 | 19 | 2 |
| 2000–2499 | 130 | 17 | 12 | 10 | 5 |

Surplus awards fell from 87 to 38, and missing awards from 27 to
15. Corrections reached 79 players and new disagreements reached 19.
Two experienced both. Net repairs per 100 players with selected
decisions were 7.60 [5.11, 9.96] overall and 8.13 [5.52, 10.60]
below 2000 in 5,000 paired player draws. The preliminary screen
alone gave 92 repairs and 29 new disagreements (126 to 63). Excluding
offers dropped by the E332 check correction kept all 61 net final
repairs. The small lowest band cannot establish safety. These results
do not estimate the number of awards or missed candidates elsewhere.

## Work and limits

Charging every occurrence, even a repeated prefix, implies 1,298
queries and 13 recovery searches at 200k. The 262.2 million additional
requested nodes equal 3.18% of the 412,765 original focal searches
at 20k. The median game required no deeper check. The 99th percentile
was one position and the maximum was 11. This excludes the separate
million-node research reference and application verification. Requested
nodes cannot establish browser latency.

In a full pass the deduplicated 200k and 1M comparisons needed
1,274 and 1,284 new queries plus 13 and 7 recoveries respectively.
Both reused 16 previously scored queries. Application replay used
45 distinct primary recoveries of line metadata (one additional
exact-score search) and 105 distinct two-line verifications.

## Reproduction and timeout

The original [E351 attempts](../E351-july-awards/RESULT.md) stopped
at a 15-second research deadline. No partial result entered either
comparison. Both registrations at `c4c1b959` matched (1,989 and
1,947 seconds). Amendment `31582f73` kept the 40-minute phase cap
and changed the individual depth-16 verification deadline to 60
seconds. D001 D002 test preflight passed. Retain the original
[harness hashes](code.json), [extension hashes](extension.json),
[registration](registration.json), [cases](cases.json.gz),
[deeper proofs](deeper.json.gz) and [observations](observations.json.gz).
Both passes agreed byte for byte on inputs, results, observations
and costs. Result SHA-256 `3178b4dcc9d591b2b37daaf61dd3a3e6df27703e270f165d5d773178a95156fb`.

[Main](timing-main.json) resumed the verified deeper pass and 25
primary and 55 secondary checkpoints. Its 119 seconds exclude
original searches, registration and failed attempts. One of its 50
remaining fresh secondary searches took 18.68 seconds. [Replay](timing-replay.json)
ran separately in 960 seconds, including 704 seconds for deeper
comparisons and 216 seconds for application checks. One of its 105
secondary searches exceeded 15 seconds (30.84 seconds). Both passes
had maximum observed worker shutdown below 12 ms. Preserve different
load conditions when interpreting timings. A deployment timeout or
browser wait policy cannot be selected from these two runs.
