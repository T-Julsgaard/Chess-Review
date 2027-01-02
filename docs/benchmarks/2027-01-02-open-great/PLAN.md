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
