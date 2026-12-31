# E316 · Does restoring the rating spread help?

2026-12-31. Exploratory follow-up motivated by the first E315 results
on D019–21. In D020 only two of 1,217 displayed predictions were below
800. The model substantially compressed both ends. These exposed panels
will stay out of this follow-up. No product edits or new engine work.

Use the 443 D017 histories reserved from E315 tree fitting, fold 4.
Learn a positive linear transformation by matching the mean and standard
deviation of its predictions to those of the recorded starting ratings.
This deliberately tests wider predictions, without assuming that matching
marginal distributions is optimal or calibrated conditionally. Fit
separately for a player's first game and mean of three game predictions.
No stratified weights or clipping except existing display caps. Confirm
the same one-sided quantile as E315. Freeze both transformations before
testing. Do not select one based on scores. Reuse guarded D001 D002
train and test admission and hash-bound D017 and D018 scores.

Use all 1,720 D018 players, 5,160 games, disjoint from E315 fitting
and diagnostic panels. Already used in other studies, so diagnostic
only. No fitting on D018. Each target is the player's first recorded
rating. Three-game scores are retrospective, never single-game outputs.
Compare raw E315, adjusted E315, E284 plain and shipped Moves only
using the same number of games. Compare mean absolute error, signed
bias, over and undershoots ≥300, sub-800 displays and cuts to estimates
already at or below target. Show paired 95% intervals on gains against
raw E315 and shipped, 20,000 draws seed 311 at player level. General
selection overlaps bands. Require a gain of at least 30 points with
lower bound above zero below 800 vs raw E315, no increase in general,
800–999 or either middle band, no more than 5 points lost at 1800–2499,
and no more than 1 percentage point added false sub-800 displays in
either middle band. Separately audit already-low reductions against
both raw E315 and shipped. Any such reductions block a protected claim.

Repeat the E315 performance diagnostics on D018 using the original
unchanged single-game methods and labels, both general and all, as a
cross-check on recognition. Report only counts below 30 pairs. No
human or strength inference from those contrasts. No enlargement of
the review packet. Plan up to four CPU processes, no searches, 3–10
minutes for calibration and 3–10 for scoring with clean parallel replays.
Keep hashes, receipts and aggregates. No new branch or production change.
