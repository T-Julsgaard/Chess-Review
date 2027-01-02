# E426 · Is there usable information within matching displays?

2027-01-02. [E425](../E425-score-conflicts/RESULT.md) found that
shared answers from rounded reference scores cannot meet all the
targets. Test whether differences hidden by rounding help rank
players, identify beneficial raises and improve actual decisions.
Do not infer one from another.

## Inputs

Use the verified E281 D001 D002 training gate. Reproduce E425 admission
and result including the exact joined digest, forecasts, outer folds,
receipts and all prior comparisons. D025 general June fit only, 10,000
held predictions. No test players, fitting, searches or production work.

B is the three-game mean of E315 estimates, M the median, R E414 rank,
H E321 history and S E418 weighted choosing R or H. D rounds to 50.
Evaluate only visible opportunities D(U) > D(S) for U = max(B,R).
The action is a full raise from S to U. Signals are the signed
remainders x − D(x) separately for R, B, H and M, and their equal
average. Primary is timed R. Plain R and other signals are controls.
All inputs are available without the target rating or other players.

## Matched evaluation

Within each held outer fold match D(B), D(R), D(H), D(M) and the
switch indicator. A broader secondary comparison drops D(M) but
retains the fold and other keys. These matches force the same start
and end displays. Use all unordered pairs for descriptive comparisons.
Pair the same people once each in a separate analysis, sorting each
cell by a seeded hash of the input ordinal, keeping adjacent pairs
and discarding an odd leftover. Neither matching nor pairing uses y,
the exact rating before game three. Models and conversions for each
pair excluded both of its players and their opponents.

Measure correct ordering by y among unequal labels and correct choice
among pairs with one strictly beneficial and one strictly harmful
display raise. Half credit for tied signals. Also give exactly one raise
per pair to the higher signal and compare with the exact expectation
of swapping the assignments at random. Tied signals split assignments
equally. Include every pair, even if both raises would hurt. Report
change in absolute error and harmful raises per pair, plus the best
possible assignment with the same action count.

For the disjoint pairs give 95% percentile limits with 5,000
deterministic paired resamples for ordering, discordant choice, and
gain over random allocation. Require the primary lower limits above
half, half and zero respectively for evidence of incremental value.
These are conditional development checks with overlapping training
data. They cannot establish transfer to new months. Verify pair
membership without labels.

## Individual decisions

On every eligible player raise to U only with positive remainder,
retaining S on ties. Compare to S and to the exact expected outcome
of permuting that same number of raises within each primary cell.
Include singletons. Give raw and display results over the full 10,000,
group gains, error increases versus S, and further low or tied cuts
versus B and R. Apply E423's group, individual and support requirements
on both scales. No cutoff search. A positive ordering result cannot
qualify an individual rule.

## Reproduction

~~~powershell
$d = 'research/experiments/E426-raw-evidence'
node --test "$d/study.test.mjs"
& "$d/replay.ps1" -Revision <registration-commit>
~~~

Two independent clean exports on one logical CPU. Estimate 1–3 minutes
each, limit 15 minutes, 6 GiB Node heap and 4 MiB output. Interrupt
and restart from the pinned revision with E426_CACHE, E426_DECISIONS
and E426_LIFTS for identical E415, E418 and E423 caches.
