# E315 · Moves only and exceptional decisions

2026-12-31. Research only. No runtime changes, external distribution or
training on evaluation panels. Single main worktree with no isolated
research branch available. Freeze the plan and code before fitting, then
register the model before evaluating and reproduce from clean exports.
Use guarded D001 D002 train and test preflights. Keep gameplay and
reviewer files local. Reuse 20,000-node SF19 observations without new
searches. Estimate 5–20 minutes per pass with up to four concurrent
single-process jobs. Aim for under 10 MiB retained, excluding exports.

## Single-game strength prediction

E291 and E308 found that threshold cuts could damage intermediate and
already-low estimates. Test a new direct estimator. Unlike a correction
from two ratings alone, include repeated errors and the sequence of
opportunities on the player's own turns. Fit a deterministic depth-4
Huber-gradient tree ensemble, 240 rounds, using E282 training code and
E290 habits, E283 quality features and E284 plain estimates. Include
early choices, a second and third serious loss, streaks and subsequent
chances after mistakes. No names, ratings, result, color, month,
selection data, per-move clocks, opponent scores or future games as
features. Base time and increment allowed as in E284. No output fed
from the independent tactical judge. Require at least ten choices.
Test the sparse reconstruction against the earlier dense feature path.

D017 development only. Both sides of the first three games in each of
2,215 histories. Keep every player and opponent in one fold. Fit on
folds 0–3. Reserve fold 4 for a conservative alternative. For the first
focal game per held-out player, calculate the upper 95% split quantile
of recorded rating minus the direct forecast. Lower shipped Moves only
only where it exceeds that upper estimate, stopping at that estimate.
This is a distribution-dependent guard, with no promise of subgroup
coverage or protection under selection shift. Freeze both rules without
selection. E284 is an independent plain research control, shipped SF19
Moves only is the production control.

Score D019 (3,660 focal games including 1,200 general), D020 (1,217
below 800) and D021 (720 first games at 800–999) separately. No pooling.
All are player-disjoint from training and previously exposed in other
studies. These are diagnostic replications, never a new locked test.
Report mean absolute error, signed bias, ≥300 overshoots, ≥300
undershoots, false below-800 predictions at 1000–1799, already-low
cuts before and after rounding, crossings and harms. Paired 95%
bootstrap intervals on mean absolute error gain vs both controls,
20,000 draws seed 311, one independent focal game per person.
Require ≥30 gain and lower absolute bias vs shipped on D020, ≥20 gain
on D021, positive lower bounds for both, no average harm on D019
general, 1000–1399 or 1400–1799, ≤5 points of harm at 1800–2499,
≤1 point extra false sub-800 percentage in each middle band.
Separately require zero already-low reductions for any protection
claim or release. Check against E284 as well. No promotion or tuning.

## Independent signals for exceptional play

D021 all 2,160 focal games. Reproduce E314's tactical contrast and
95 exceptional pairs before evaluating. Recompute the same .05 peer
percentile and current, hard and smaller estimates on the exact
prefix under review. Compare Moves only and both new rules on the
existing performance rankings, separately from prediction error.

Use legal mate-in-one opportunities and avoidable mate-in-one offers
as a separate objective test. Neither is used by E314's adverse
capture definition. A positive game delivers mate with no missed
or avoidably offered mate. A negative game has at least one such
mistake. Pick the first of each per person. Compare order with half
credit for ties, high and low flags (±300 vs rounded account, or
outer deciles for percentile), and wrong directions. Minimum 30
pairs, otherwise report counts only. Also check the first same-result
comparison with no adverse captures against at least one realized
clean material loss (overlaps E314). Do not interpret these proxies
as judgments by people. Report opportunity and result confounding.
Do not assign winners from game results.

Prepare local, anonymous reviewer packets. Use E314's maximal-gap
pair. End both excerpts after an equal number of nonforced focal
decisions with at least ten, before terminal moves or claimable draws.
Reaudit exact excerpts. Deterministically sample up to 24 still
exceptional, 12 other hard-vs-smaller disagreements and 12 other
controls without replacement, independently of reviewer votes. Recompute
scores and flags on the visible moves only. Keep the matching key
private, omit identity, rating, result and all model outputs in
review copies, counterbalance presentation for three reviewers.
Do not invite anyone or invent judgments. Report exclusions. Require
two independent votes with both orders represented before using a
majority. Record ties, abstentions, recognition and agreement. This
enriched sample cannot estimate population prevalence. Human
validation remains pending until actual responses exist.
