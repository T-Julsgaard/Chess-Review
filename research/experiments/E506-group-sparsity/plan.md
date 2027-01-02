# E506 · How much of the apparent capacity is due to sparse groups?

2027-01-02 · D025 June fit only · exploratory diagnostic

[E505](../E505-depth-capacity/RESULT.md) found an assignment that
meets both beginner goals when all scores plus three forecast
directions can be used independently in each displayed rank, base,
increment and clock availability group. That bound sees the answers.
Does the ordering help beyond its tendency to leave few comparable
players? Reproduce E505 including E504 and the forecast chain before
computing the following controls.

## Keep the comparison structure intact

Use the strict orderedCell assignment, timed primary and plain
secondary. Use the same E505 definition of safety and the single
chosen depth per safe person. Keep R, B, H, eligibility, observed
benefits, exact pregame rating before game three, safe status and
original denominators fixed. Treat the full vector, including the
three added directions, as an indivisible position in the ordering.
Reassign players to those positions within groups. Do not recalculate
player benefit or alter group sizes. Keep weak comparisons and ties.
An assigned player is admitted only if all positions equal or higher
in every coordinate are occupied by safe players, including their own.

Count singleton groups, selected players with no other dominating
position, selected players in entirely safe groups and the direction
of comparable safe versus unsafe pairs. Report intersections to avoid
adding overlapping groups. Verify E505 selection counts and both
common-depth gains in each band.

## Two controls

For group size n, k safe players, position with d dominators including
itself and a specified safe occupant, the chance of selection under
uniform reassignment is the product of (k−i)/(n−i) for i from 1 to
d−1, zero for d greater than k. Average over all positions to obtain
the exact inclusion probability for each safe player. Weight their
observed savings by that probability for the expected gain.

Shuffle players independently within each group 5,000 times using
seed 506. Compare mean selection size and beginner gains with exact
expectations (six Monte Carlo standard errors plus numerical tolerance).
Report central 95% shuffle ranges and frequency of meeting all four
beginner goals together. These are descriptive controls for ordering
and sparsity. Scores and gains may share inputs, players are not
randomly assigned in reality, and these are not sampling intervals.

Separately hold each group's actual number selected fixed and choose
uniformly among its known safe players. Use exact expected gains for
this second control. It isolates assignment within safe players.

Primary is timed 800–999 displayed gain versus B. Require more than
the upper shuffle endpoint and fixed-count expectation, plus raw
gain exceeding the first control's mean, before pursuing this
ordering further. Even a pass cannot establish predictive ability,
an individual rule, protection against B or eligibility to ship.

Run replay.ps1 -Revision <frozen commit>. Sequential clean archives
with verified preflight, one logical CPU and 6 GiB Node heap. Budget
15 minutes and 4 MiB output per pass. Compare receipts, results and
normalized records. No downloads, engine calculations, production
edits or July access.
