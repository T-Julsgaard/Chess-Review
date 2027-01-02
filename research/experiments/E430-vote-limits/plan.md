# E430 · Can agreement protect players from harmful switches?

2027-01-02. D025 June fit diagnostic. [E429](../E429-switch-examples/RESULT.md)
found 160 harmful cuts common to the original and fixed mix timed
models. Test the proposal to switch only on unanimous decisions.
Also bound the entire class of rules based on the votes, including
non-monotone rules. Use no new training or engine work.

## Frozen inputs

Use verified E281 D001 D002 training permission, E416 admission
for E415's held forecasts and E429's four nested decision sets.
Reproduce E418 and E429 results, cache and lineage checks. Evaluate
the same 10,000 general June histories against the exact rating
before game three. No supplemental evaluation rows or later months.

## Decision and bound

For both plain and timed E414 rank R, consider only E418 opportunities
to lower R to E321 H, where H displays below R and the three-game
E315 mean B. Otherwise keep R. A vote is positive if the frozen
decision would switch. The primary timed rule needs four positive
protected votes from E429's original, fixed, expanded and reweighted
fits. Also check plain, all eight protected votes across plain and
timed and all sixteen including natural decisions. Ineligible votes
are negative. These are correlated models, not independent reviews.
Apply E418 mean, safety and support checks on raw and displayed scores.
Report mean absolute error changes versus B and R and harmful cuts.

For each of those three information sets group all eligible players
by their complete binary pattern, including all-negative patterns.
A rule may choose either R or H separately in every pattern. In each
beginner band, start from R's total error improvement over B. Add
every positive within-band gain from switching entire patterns with
zero further cuts of R across all players. This is a hindsight upper
bound under just one protection. Ignore ties to the rounded target,
harm relative to B, intermediate mean requirements, and the need for
the same choices across bands and scales. This favors the proposal.

If the resulting gain misses half of H's positive improvement in
that band, allow patterns with further cuts. Sort positive gains
by gain per further cut, allowing the last pattern fractionally.
Round the minimum required cost up to an integer, with numerical
tolerance. This lower bound applies to deterministic whole-pattern
decisions. Verify by exhaustive enumeration on small synthetic sets.
Require bounds to respect information refinement. Never use these
label-aware decisions as predictors. The conclusion is restricted
to binary recommendations and the fixed R/H endpoints.

## Verification

~~~powershell
$d = 'research/experiments/E430-vote-limits'
node --test "$d/study.test.mjs"
& "$d/replay.ps1" -Revision <registration-commit>
~~~

Restartable from the frozen revision. E430_CACHE and E430_DECISIONS
allow identical relocated E415 and E429 held caches. Two independent
clean exports on one logical CPU. Estimate 1–3 minutes each, limit
15 minutes, 6 GiB Node heap and 4 MiB output per export. No downloads,
new games, production changes or evaluation-month access.
