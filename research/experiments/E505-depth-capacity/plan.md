# E505 · Can deeper corrections rescue monotone selection?

2027-01-02 · D025 June fit only · exploratory feasibility bounds

[E504](../E504-monotone-safety/RESULT.md) ruled out the two-score
first-step cutoffs. The original task allows a larger reduction
for fewer players. Test that goal directly, including people who
never qualify for the first step.

## Full targets

Reproduce the E504 aggregate and underlying proof chain including
E489 and E501 cached observations. Recompute E415 reference gains,
counts and targets on all 10,000 general June fit histories. The
target y is the exact blitz rating before game three. For E315
three-game mean B and E321 history H, require half of the mean
absolute error saved by H versus B within each beginner band on
both raw and displayed scales. Start at E414 rank R, timed with
plain fallback primarily, plain alone secondarily. Retain the
stronger intermediate means and report inherited cuts from low B.
No upward action is available in this diagnostic.

## Admission and depth

Use E499 downward options strictly toward H under E418 eligibility,
one or more 50-point displayed steps below R. The final raw score
interpolates on the same path. As in E503 require no cuts from low
or equal R, no rounded tie and no increased error on either scale.
Assert that valid depths always form a prefix. A person skipped by
the selector must hold R. Selection is monotone as in E504. Depth
is completely free to use the true answer, making this an optimistic
test of the selector. Require any predicted-positive row to change.

For each eligible person determine whether there is a safe depth,
then use the largest safe monotone selection. Measure separately the
largest possible gain for each scale. A failure even there rules
out the selector class. Also choose a single safe depth maximizing
the sum of both gains, breaking ties toward the first step. Changing
every admitted player at that depth gives one simultaneous witness.
Count players with a new low or rounded-tie violation from B on
either scale. Distinguish such cases from inherited R errors. This
witness alone cannot establish deployable safety.

Primary is any nondecreasing binary selector of all E501 and E503
scores (all). Compare the E504 two-score pair and all scores with
independent rules by displayed R, base, increment and clock support
(cell). Test an expansion of the available evidence with lower B,
lower R and greater R minus H as additional favorable directions
(ordered), including a version split by cell. These directions
respect smaller baseline estimates and greater possible downward
correction. Include unrestricted selection with hindsight (oracle).

## Relaxation

Repeat while protecting only against cuts from a raw or displayed R
at or below y. Ignore rounded-only ties, overshoots, intermediate
losses and conflicts between scales. Credit nonnegative gains even
when this requires holding an admitted row. Failure of this looser
upper bound rules out the original means with the narrower protection
against further reductions. Compute necessary lower bounds on unsafe
selections and intermediate unsafe selections as in E504, granting
each reachable player their maximum positive gain over all depths
regardless of safety. Never sum independently optimized bounds.

Run replay.ps1 -Revision <frozen commit>. Sequential clean archives
with verified preflight, one logical CPU and 6 GiB Node heap. Budget
15 minutes and 4 MiB output per pass. Check receipts, results and
normalized records. No downloads, engine calculations, production
edits or July access.
