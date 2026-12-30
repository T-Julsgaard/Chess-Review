# E309 · Can the SF18 primary review support the same warning?

2026-12-30. [E307](../E307-rating-details/RESULT.md) limits its
peer warning to SF19. [E302](../E302-zero-opportunity/RESULT.md)
and later checks used two fixed-node builds. They did not evaluate
SF18's primary depth search. [D004](../../datasets/D004-rating-prefix/README.md)
already includes a depth-16 subset with both fixed-node searches
on the same histories. No collection or training. Research only
on the current local main. No isolated research checkout available.

## Question and hypotheses

A zero expected-points stretch on the engine's WDL scale does
not force zero loss in the extension's depth-based accuracy
formula. SF18 primary scores use a calibrated curve of centipawns
and mate. Therefore test the same strict warning independently at
depth 16, never substituting SF18's 20,000-node search for it.
Use published score functions and agree with the actual runtime
on complete-game estimates. Compare only the continuation effect,
never assert that an earlier estimate is better or the game over.

## Data

Use all D004 train and validation games with depth18 evidence.
The D004 test scoring files stay closed. Results concern this
selected development subset. Report both roles separately and
pooled, both sides below 2500, supported peer comparisons only.
Show counts below 1000, 1000–1799 and 1800–2499. Sides from
one game share positions. Count distinct games and give no
independent-player confidence claims. The full D004 depth inventory
has 1,951 games across three roles. No selection on outcome or
score. Verify the 676 SF18 development validation sides and E282
count of 38 in the same display band on all those sides, including
fallbacks and sides outside this study's rating bands.

## Measurements

Rebuild the depth-only primary review via calibratedReview,
including exact histories, the actual legal counts and recorded
ratings. Use primary root WDL from that same depth-16 evidence
solely for the E302 strict condition. At least three final
nonforced choices and at least 25% of decisions have zero best
expected points, immediately after a move from ≥0.35 to ≤0.10.
For each qualifying side compare full peer estimate and the
diagnostic prefix before the final stretch. Require ten earlier
decisions for the primary comparison. Use the released averaging
and contextual formulas unchanged and round both to 50. Report
number rising by at least 100, median change, unchanged and
declining counts, crossings above rounded account, endings with
positive total accuracy loss and wins or draws. Separately report
effects on the same players' SF18 Moves only when the prefix
removes the same turns. Compare strict flags with SF18 fixed-node
evidence. Report SF19's own strict check, using its own WDL
estimate. No extra fixed-node search is proposed for SF18.

As in E303 require ≥100 eligible sides overall, ≥90% rising
by at least 100, median rise ≥150 and ≥20% crossing. Report
shortfalls and failures even with partial support. This screen
could justify only independent confirmation, never automatic
suppression. No warning beyond default depth, inference of
personal strength or claim of user benefit. Freeze code and plan,
test synthetic boundaries, verify inputs, rerun in a separate
export with identical untimed hashes. Allow 2–5 minutes per run,
under 1 MiB retained aggregates. Keep original artifacts unchanged.
