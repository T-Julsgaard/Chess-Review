# E288 · Can both methods recognize unusually good and bad games below 2500?

2026-12-29. Baseline e56f6e91. Research only. The previous isolated
checkout and branch are absent. Stay on existing main with path-scoped
local commits. No runtime edits, outreach, downloads or model promotion.

## New paired sample

Use D007's checked D001 frames, eligibility and exclusions plus all D007
participants and games. Use normal finishes only, decisive rated blitz,
both ratings below 2500, opponent within 200 points. Seek two games by
one focal account against distinct opponents in the same month and
time control. Focal ratings must differ by ≤50 and lie in the same band.
Select one win and one loss, legal with ≥10 nonforced decisions per side.
Group candidates by player, month and clock. Visit games in SHA-256 order
of E288: followed by ID, pairing with the earliest compatible prior game
in that order. Resolve simultaneous matches in white then black order.
No account may recur outside its pair. Take up to 30 pairs below 800,
30 at 800–999, 90 at 1000–1799, 40 at 1800–2199 and 10 at 2200–2499.
No substitution. Record unfilled quotas. This deliberately enriched
sample is for within-player contrasts only. No user prevalence claims.

Freeze D008 before paired searches. Use the same two 20,000-node
single-threaded cold full-history protocols as E287. Reuse earlier
identical histories and restrictions through D007. Up to 12 workers,
checkpoint by game. Pilot 12 games per build, expect 8–20 minutes
plus admission. Stop at projected 60 minutes, 256 MiB observations or
under 4 GiB available. Freeze observations and evaluation code before
comparison. No test access except sampling, integrity checks and frozen
analysis. Preserve failures and replay from a clean export.

## Methods and targets

For a reviewer's nonforced decisions take the mean of the per-move
average of nonnegative loss on the engine WDL and calibrated expected
points curves from E285. Higher quality means lower loss. Keep each
engine separate. Use only D004 training sides below 2500 as reference.
No tuning. Midrank ties. Context candidate uses Gaussian rating weights
(bandwidth 200). Moves only candidate uses uniform weights, never a
header. Report ranks separately from estimates of recorded strength.
The reference is the training mix, not the distribution of extension
users. A top or bottom fifth is a research flag, not a verified label.

Compare against the supported SF19 shipped contextual percentile and
against each shipped Moves only estimate ranked on its own training
reference. Also assess E284 strength estimates the same way, without
combining strength with game quality. Require ≥30 effective reference
sides, report any gaps. Check both SF19 and SF18 Moves only. Show SF18
fixed-node peer candidate descriptively. Its shipped peer method needs
separate depth evidence and cannot use these scores.

Primary contrasts are paired wins with ≥.03 lower mean WDL loss per
decision than the same player's loss under the **other** engine. Require
the method's rank for the win to beat the loss by ≥20 percentile points.
Compare success rates with baseline on the same supported pairs. Require
≥50 qualifying pairs, ≥5 percentage points gain and positive lower
bound in all three contrasts. Resample whole focal players 10,000 times
(seed 288) with two-sided 98.34% intervals (Bonferroni for three).
With 80 qualifying pairs and 20% discordance expect SE about 5 points,
so modest changes may remain unresolved. No repeated looks.

Protect against indiscriminate labeling. On all pairs count wins in the
top fifth, losses in the bottom fifth, the two opposite flags separately
and both correct flags together. Require neither opposite rate to rise
by >5 points overall, no decline >5 points in win-above-loss ordering
overall or >10 within any band of ≥30 pairs, and ≥95% pair coverage.
Smaller groups unresolved. Opposite flags are outcome discordance,
not proof of mistakes. Report reversed quality contrasts (loss better
by ≥.03), similar games (absolute gap <.01), cross-build flag stability,
displayed shifts versus headers for shipped and E284 estimates, and
absolute errors and signed bias by band. Compare with unchanged-header
ordering and the simple unweighted WDL loss order. No outcome, rating
change or opponent in the predictors. Results and cross-engine agreement
are proxies, not independent human assessments of exceptional play.
A failed contrast precludes a general improvement claim.
