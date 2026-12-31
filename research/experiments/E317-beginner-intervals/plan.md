# E317 · Beginner corrections and uncertainty from repeated play

2026-12-31. Research only. [D022 acquisition](terms.md) was frozen at
4ee0603b. E315 overestimated beginners. E316's global spread damaged
intermediates. E303's symmetric ranges missed too many beginners. Test
whether a local correction plus a separate evidence threshold works.

## Population and splits

Use a fresh window of the registered August 2026 Lichess CC0 standard
archive, following E299's history selection. Exclude all earlier games
and participants through D021. Hash-order eligible account and time
control pairs with E317 salt. Take the first three qualifying games
in chronological order against different unused opponents. No account
can cross groups. Normal termination, rated blitz, no bots, both ratings
below 2500 and within 200, 20–400 plies, at least ten choices per side.
Keep the first 2,500 eligible histories as the general sample. Then
up to 600, 800, 450, 450 and 400 additional histories by starting band
below 800, 800–999, 1000–1399, 1400–1799 and 1800–2499 respectively.
Keep shortfalls. Within each sample allocate successive groups of ten
to four training, two calibration and four test histories. Reserve
every fourth training history within sample for learning range shape.
Store each role separately. Compare the clean registration and freeze
files before fitting. Only the focal player's pre-game-one rating is
the evaluation target, including at three games. This is retrospective
and conditioned on having repeated play and close matchmaking. No
claims about future strength, game excellence or Chess.com ratings.

## Rules fixed before outcome analysis

No engine search. Use frozen E290 plain with no clocks as the board
control. Use its opening index, board features, nominal time control
and plain score to learn a residual and a separate under-1000 signal
on both colors of fitting games only, using each side's own pregame
label. E282 boosting, 240 rounds, depth four, 0/100 classification
targets. Enrichment means the signal is a gate, never a population
probability. Average each signal over the first game and separately
over three games. Report unrestricted residual and a primary downward
correction capped at 300, linearly ramped from zero at signal 20 to
full weight at 65, also tapered from full weight at control 1150 to
zero at 1450. Never use any rating, sample flag or identity at inference.
Freeze the model before test.

For each horizon, learn 5th and 95th percentiles of signed residuals
on the nearest 120 reserved training players in the space of corrected
estimate, signal and control disagreement. Use held-out general
calibration players for a single additive endpoint correction using
rank ceil(0.9 × (n + 1)) of max(lower − target, target − upper).
Compare a global symmetric range and a conservative variant taking
the largest calibration correction across general and all true bands,
applied equally to everyone. No label-based routing. Round outwards to
50 points. Flag insufficient evidence over 800 points wide. Never clip
to fit or silently exclude broad cases. Report raw and displayed
coverage, directional misses, widths, display rate, coverage among
displayed cases and Wilson intervals. Marginal calibration does not
guarantee coverage in subgroups or after abstention.

## Decision and follow-up

Report overlapping general and band results separately. No aggregate
release decision on the enriched mixture. Require 100 test players
per group, positive lower 95% paired bootstrap gain for both beginner
bands, no observed MAE deterioration in general or higher bands,
at most one percentage point added false sub-800 displays in either
middle band. Audit all further downward moves at or below target
before and after rounding, including ties. Any blocks a protection
claim. Report large errors of at least 400. E311 paired resampling
by player, 20,000 draws, descriptive intervals. The primary horizon
is three. One is a separate practicality check. For ranges require
at least 85% coverage overall and among displayed cases, at least
100 displayed cases and half shown, mean outward width at most 800
in each group. Report uncertainty even on passing groups. No release
on these diagnostics alone.

Check transport separately on exposed D018 with the same histories
as E316. Compare shipped SF19, E315 and adding the frozen E317
correction to E315, with single and repeated estimates. Do not
transfer coverage claims to a different model. Include a separate
contextual performance check using existing SF19 evidence. No
changes to production, reviewer contact or re-fitting from test errors.

Budget one worker per run, two paired runs, no engine searches. Expect
a few minutes each for registration, fit and test, up to 7 GiB per
registration, under 15 MiB of compressed derived histories, additional
temporary exports of the verified frames for independent reproduction.
Pause between stages or resume acquisition from verified files. Use
new outputs for repeat runs. Keep receipts and compare hashes.
