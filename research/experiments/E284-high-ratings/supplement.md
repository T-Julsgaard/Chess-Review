# E284 · Numeric rules fixed before fitting, 2026-12-29

Use all 12,000 training games. The board and opening feature definitions
in [style.mjs](style.mjs) are authoritative. Reconstruct legal play, use
nonforced positions for tactical rates and all opening moves for the first
ten moves of development and first twelve moves of pattern counts per
side. Material exposure is a one-exchange approximation, ignoring pins,
continuations and counterplay. Treat it as a noisy predictor. No engine
searches on the training or validation splits.

Index exact lines, moves by turn, consecutive own moves, and local replies
using training data alone. Each key occurs at most once per side, and
colors cannot share a key. Subtract the entire matching game contribution
before training on a row. Drop counts below two after subtraction. For each
family use total log frequency, support sum n/(n+12), and the sum of
centered strength (sum−1650n)/(n+12) divided by 1 plus total support.
The fixed 1650 is a shrinkage reference. No outcomes, game identifiers,
ratings at inference, or opening lookup outside training.

[Candidate](candidate.mjs) uses E282 Huber with penalty 100 and delta 250,
then depth 3/160 and depth 4/320 histogram boosting. Independently with
all clocks masked and with complete timing only, remove each fit's average
signed error on the 1,200 ordinary development games. Among fits within
12 MAE of the best ordinary fit, choose minimum MAE above or at 2200
on the entire development split. Break ties in grid order. Do not refit.
Record independent errors separately.

Let C be ordinary validation mean rating on that route, B the E283
estimate, S the centered independent estimate. Use

    B + 450 tanh((0.68 (S − C) − 0.40 (B − C)) / 450)

This puts more weight on skill when two different sets of signals agree
away from the center, with a smooth bound for conflicting evidence.
Coefficients are hypotheses. Use the same rule for each engine.
Apply clock evidence only when both estimates can use it, clamping the
combined change from plain to ±100. Independent estimates are diagnostic
and uncapped. No display filters or use of known test strength.

Summarize absolute errors per side. Bootstrap paired gains by resampling
games with replacement, keeping the side count in the denominator of
each resample. Use sorted zero-based draws 31 and 9968 for the primary
intervals. Also report equal-game averages. For descriptive 2500+
intervals use draws 249 and 9750. Use all strata for band and short-game
safety, plus an ordinary-only short diagnostic. Report groups under 40 as
unresolved. Criteria in [plan](plan.md) remain unchanged. No promotion.

## 2026-12-29 diagnostic repair

The initial train run at 59e82843 stopped in the first Huber fit's
validation report because the 2500+ sample was empty. No candidate
scores were emitted or compared. Allow an empty descriptive elite group
and log training counts. No estimator, grid, selection, split or test
rule changed. The 2500+ test remains sealed for final evaluation.
