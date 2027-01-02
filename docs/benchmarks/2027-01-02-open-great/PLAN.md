# Great moves without a preceding error

Freeze the product at 3a04f1af2dc42c343bd79782918d327750507cd9. Research only.
Compare the published classifier with an otherwise identical rule removing the
preceding error / miss conditions. Retain book, forced and mate exclusions,
the first-pass Excellent requirement, the same-depth best-move requirement
and Brilliant precedence. Use the existing capped expected-score gap of 5
percentage points and compare 10, 15 and 20. Also report keeping the old
Great cases and applying a higher threshold only to the expansion.

Use the same D001 100-game development sample and verified primary scores as
the scheduling study. The first 15 games have complete depth-16 alternatives.
Measure workload there, then extend the comparison on later games by searching
every newly eligible candidate. Keep games 51–100 separate as a replication
slice where available. Prior exposure precludes a fresh validation claim.

Measure retention, additions and misses against the broader depth-16 rule,
changes to other labels, candidate counts, and paired engine work. Compare
the unfiltered expansion, requiring a first-pass top match, and screening
new candidates by a cheaper two-line pass before depth-16 confirmation.
Protect existing Great and Brilliant checks. Account for the cost of the
screen. Never let a preliminary result certify a Great. Check how often
badges mean recapturing on the last capture square and how often the best
move holds a roughly level position while the next move loses. These are
descriptive proxies. No independent human difficulty labels are available.

For a proposed shortcut, target at least 98% of additional depth-16 labels,
no loss of old Great labels at the original threshold and no extra labels
against the corresponding full rule. Prefer a large reduction in background
work. Keep initial scoring unchanged. Report misses and timing limitations
even when the targets fail. No production changes.

## Routing choice after 35 replays

On the first 35 games the flat five-point expansion included 191 extra
Great labels. Of those, 79 immediately recaptured on the same square.
At 15 points the expansion included 82 additions, 49 of them recaptures.
A depth-10 screen requiring the same best move and at least a two-point
gap missed one defensive save. A union of two stages retained it.

Carry forward the following prototype for the second half of the sample.

1. Always complete existing Great and sacrifice checks. Retain all current
   Great awards. For additional candidates require a final 15-point gap,
   with no condition on the opponent's last move.
2. On the additional roots run one two-line probe. Continue if either
   depth 8 or depth 10 names the played move with a five-point gap.
   Always continue on missing or invalid evidence. Confirm at depth 16
   from a cold start. Keep score and grade evidence separate from probes.
3. Compare a uniform 15-point rule, a version excluding direct recaptures,
   an optional first-pass match requirement and the other screens. Report
   effects on positions with a best move within 0.5 pawns of level and a
   runner-up at least two pawns down, including mates against the mover.
   Count a direct recapture only if both moves captured on the same square.
   Never assume it was obvious to a human.
4. Check cold depth-10 reruns on the original complete sample for ordering
   and score agreement. On the first 50 games take at most one addition per
   game per recapture stratum for a cold depth-18 sensitivity test. Use a
   fixed hash order and report how many still clear the gap.

The union is an exploratory response to a development miss. Games 51–100
have not been inspected for this comparison. The existing study used these
games before. Report the second half as a replication, not unseen data.
