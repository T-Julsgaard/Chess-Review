# E509 · Does opening consistency signal a safe first correction?

2027-01-02. D025 general June fit. Freeze before measurement.

[E508](../E508-vote-weight/RESULT.md) ruled out the vote family.
[E438](../E438-opening-evidence/RESULT.md) compared moves with
rating groups in identical positions. It found little useful support
after ply eight. Test within-player consistency, including moves made
in different positions or orders. Do not equate reuse with preparation.

## Inputs

Use the E281 D001/D002 train preflight and guarded loader. Verify D025
June fit against its manifest, full ordered enrollment digest and
E501 indices, recorded targets and controls. Verify disjoint triples.
Reproduce E493/E497/E499/E501 nested predictions and E503 safety
scores and their proofs from the two independent June caches.
Only these 10,000 general histories enter estimation, no July data.

Use E438 opening extraction through ply 20. Ignore forced replies
and repeat occurrences of the same position in one game. Compare
every chronological pair with matching focal color. Per game split
own and opposing moves by mover, deduplicate UCI moves for the broad
overlap. For each earlier own move estimate its background probability
of occurring in another game of that color from the first such game
per outside player, add-one smoothing with two prior trials. Exclude
the outer held fold and, on training rows, the player's own fold too.
Ignore outcomes, identities as predictors, clock values for plain,
and both sides' ratings except training labels and scoring.

Average across pairs. The control adds pair count, White fraction,
own and opposing set sizes on both sides of the pair, expected own
overlap, exact shared position count and opposing UCI overlap.
The candidate further adds own overlap minus expectation, exact
same-position matches and own moves shared anywhere in the first
eight plies of both games. Report exact recurrence beyond the initial
position and broad overlap separately. Track all players, including
those without exact recurrence.

## Comparison

Use E503's standardized ridge, penalty 0.05, same eligible players,
training restricted to valid clocks and plain fallback. Compare with
the unmodified E503 scores as well as the control. Predict a safe
first 50-point displayed decrease from E414 R toward H. A safe cut
avoids a rounded tie, starts above the exact pre-game-three rating on
both scales and worsens neither absolute error. Reproduce the baseline
by refitting. Test serialization, held-label invariance and feature
exclusion. Timed primary, plain secondary. Require lower Brier loss
in each fold and positive lower bounds on both paired reductions
overall. Use E501's 5,000 band-stratified player resamples, seed 501,
conditional on fixed held forecasts. No intervals below 100 players.

At the fixed E503 two-thirds cutoff, report selected and harmful
changes by band, lower starts, raw and displayed gains per eligible
player. Also compare selecting the original number of E503 cuts in
each held fold and clock stratum by descending probability, ordinal
breaking ties. No tuning. A useful rule must pass the predictive
test, make zero unsafe cuts, retain the E499 first-step gains on
both beginner bands on both scales and worsen neither intermediate
mean from R. These are first-step tests, not evidence that all
corrections relative to B are safe or the full target is reached.

Run replay.ps1 -Revision <frozen commit>. Two sequential clean
archives, each with a separate preflight and synthetic checks.
Budget one logical CPU, 6 GiB Node heap, 15 minutes and 4 MiB output
per pass. Compare receipts, results and normalized records.
No new engine work, network, production edits or release.
