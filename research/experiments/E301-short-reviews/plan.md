# E301 · Diagnose short reviews without inventing personal strength

2026-12-30. Research on local main after [E300](../E300-browser-ratings/RESULT.md).
Same controlled loss and two-decision mate. No fitting, changes to
the extension or new player data. The [E300 estimates](../E300-browser-ratings/test-results.json)
are frozen aggregate checks, with no saved per-move signals in
the evidence. Recapture only the missing components in disposable
Chrome. Keep E300 unchanged.

## Reconstruction

Exercise both builds, one worker at depth 8, 1500 versus 3200,
Moves only on the 12-decision loss to obtain the primary and
fixed-node observations together. The mate uses context because
no fixed-node search is needed for Moves only below ten decisions.
Also run the SF18 primary analysis of the poor loss at default
depth 16 to test whether a shallow depth is essential to the result.
Stockfish 19 uses the same fixed budget at both depths.

Require reconstruction of both original raw estimates to within
1e-7 when available, and exact matching of displayed numbers.
Decompose context into eligible decisions, score used for peers,
effective support, percentile and Elo transformation. Compare the
primary accuracy with that peer input. Recalculate both models on
each prefix for diagnosis only. Never assume that the full-game
reference calibrates these short sequences. Report real data for
every decision of the synthetic loss. Check the first E294 drop
from at least .35 to at most .10 in the fixed-node expected score,
and how many following decisions had a best score at most .10.
Compare with the opponent's opportunity to give the game back by
tracking the highest subsequent best score for the focal player.
Do not infer intent, known strength or reviewer agreement.

## Local review concept

Keep direct evidence separate from a recorded account rating.
Use the active search's exact first choices over nonforced moves
and the actual evidence source. Label rating search and primary
search separately if they differ. Do not label two moves as a
rating or convert a small peer percentile into an Elo claim.
Show the recorded rating separately when available and surface
missing or unsupported peer comparisons. Provide an inspectable
example of both modes, with the old display for comparison.
Do not silently require new SF18 searches.

Repeat from another clean extension export. Verify full untimed
reconstruction, short-sample handling, prefix consistency, all
authored decision counts, disclosure of missing evidence, and
test the local concept at desktop and narrow width. Human preference,
seasonal differences and performance on real people remain outside
this diagnostic. No production changes or external sharing.
