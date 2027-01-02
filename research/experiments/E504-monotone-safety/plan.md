# E504 · Can combining safety and benefit scores protect both groups?

2027-01-02 · D025 June fit only · exploratory feasibility bounds

[E503](../E503-first-step-safety/RESULT.md) found that a first-step
safety cutoff gave up most beginner gains. Before changing the cutoff,
test every cutoff jointly with the [E501](../E501-fixed-action/RESULT.md)
signed benefit score. Then ask if any binary rule that never reverses
a favorable ordering of these scores could meet the goals.

## Same opportunities

Verify E501 and E503 matched runs, receipts, records and code. Check
E501 and E489 cached features and nested decisions by compressed and
uncompressed hashes. Reproduce E493, E497, E499, E501 downward and
E503 forecast hashes and fit proofs. Use the same 10,000 general June
histories. Primary is timed with plain fallback (3,519 eligible).
Plain alone (3,566) is secondary. Both assess a first displayed cut
of 50 points below E414 R with E499 raw interpolation. Keep exact
blitz rating before game three as target.

Use fixed eligible band denominators and compare total absolute
error saved against R, leaving holds unchanged. Require both E499
first-step gains retained below 800 and at 800–999, and nonnegative
gains at 1000–1399 and 1400–1799 on both displayed and raw scales
(1e−7 total numerical tolerance). Separately require zero unsafe
cuts across all bands. Safe means no low or equal starting value,
no rounded tie and no error increase on either scale. No inherited
B-to-R changes, upward adjustments or multi-step claims.

## Exhaustive tests

Scan all distinct inclusive thresholds including the empty prefix on
each axis and their complete product, with whole ties. Use E503 timed
safety and E501 summary plus clocks in the timed branch and their plain
counterparts without clocks in plain. Report threshold-pair counts,
including duplicated selections. Record whether both beginner targets,
both intermediate means and safety can be attained together and the
fewest unsafe selections before imposing safety.

For any coordinatewise nondecreasing binary rule selecting a player
also selects anyone with at least as high scores on every axis. Thus
an unsafe row blocks all rows weakly below it, including identical
scores. Take everyone unblocked. Check upward closure and safety.
All selected gains are nonnegative on both scales, so this one set
attains all protected maxima simultaneously. Test each axis alone,
the two together, and all E503 safety and E501 signed benefit variants
together. Finally allow a different rule for each displayed R, base,
increment and clock availability group. Count safe beginners blocked
by unsafe intermediate cases, allowing overlap with other blockers.

For a relaxed lower bound on unavoidable unsafe cuts, count distinct
unsafe rows dominating each opportunity. With at most k unsafe cuts
only rows with count at most k may enter. Sum all positive gains there
including those from unsafe rows. The smallest k that could preserve
the required gains is a lower bound. Take the maximum requirement
across both scales and beginner bands. Repeat counting only unsafe
intermediate blockers. These are necessary conditions. No transfer,
cutoff selection, probability estimates or deployment from hindsight.

Run replay.ps1 -Revision <frozen commit>. Sequential clean archives
with verified preflight, one logical CPU and 6 GiB Node heap. Budget
15 minutes and 4 MiB output per pass. Compare receipts, results and
normalized records. No downloads, engine calculations, production
edits or July access.
