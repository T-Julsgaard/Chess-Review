# E491 · Does it matter who gets each adjustment?

2027-01-02 · D025 June general fit, no July, engine work or new fits

[E490](../E490-supported-reductions/RESULT.md) improved mean error by
partly reversing reductions. Did it add information about which players
to protect beyond the two displayed predictions, fold and clock support?

## Fixed comparison

Reproduce E490 from both verified archives. Use all 10,000 players,
one forecast per player and exact rating before game three. Primary
comparison is timed E418 switch versus its E490 closest rule. Also
report plain switch and both E414 rank arms. Only displayed estimates
matter for this diagnostic. Keep nondecreases fixed. Within original
decreases group exactly by displayed B, displayed original endpoint,
held fold and clock availability. Redistribute the closest displays
uniformly without replacement inside each group. No matching on outcomes,
actual rating bands, raw forecasts or refit variation.

Count singletons, other constant groups, movable players and changed
displays. Prove the assigned displays stay between the two endpoints
and preserve their histogram within each group. For every player score
the exact mean over all possible donors, including self. Compare the
observed versus expected mean absolute error improvement over original,
remaining cuts when B is already at or below target, their cumulative
point cost, original helpful cuts removed and severe losses (100+ points
versus B). Check observed totals against E490. Report by the six original
bands and overall, with denominator all players in each band.

## Interpretation

Also shuffle 5,000 times per arm, seed 491, using the same assignments
across bands. Report central 95% reference range and plus-one upper
tail for the gain. Require at least 100 movable players and 100 changed
displays among them for interpretation in a group. Flag possible
incremental targeting only for a primary gain above the 97.5th
percentile with enough support and fewer already-low cuts and less
point cost than expected. Band and other arm comparisons are descriptive.
Neither the exchangeability of players nor the independence of shared
fits is established. This is a conditional reference, not a significance
test, a general shrinkage baseline or fresh confirmation. Between-group
targeting and original decision quality remain in the reference.
E490's failed safety and band checks stand regardless of this outcome.

## Reproduction

Run ./research/experiments/E491-matched-forecasts/replay.ps1 -Revision
with frozen hash, E281_SOURCE and ignored E415 and E489 paired caches.
One processor, heap 6 GiB, target under three minutes per pass, limit
15 minutes. Restart interrupted comparisons from the verified inputs.
Require identical receipts, normalized records and results from two
clean exports. Track under 4 MiB of aggregate JSON. No production changes.
