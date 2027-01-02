# E489 · Can refitting identify unsafe rating reductions?

2027-01-02 · D025 June fit only, 10,000 general histories

[E420](../E420-switch-limits/RESULT.md) ruled out simply
raising the E418 benefit threshold. [E430](../E430-vote-limits/RESULT.md)
tested votes between objectives and training populations. Here vary
which groups of players trained the same model. Measure sensitivity
of the full rank conversion, eligibility and size of the recommended
benefit. Look for an error signal within similar original switches.
This development experiment cannot authorize a rating change.

## Refits

Reproduce E414–418 results, including the E418 protected switch and
all folds. Keep E315 mean B and E321 history H frozen. The target
is exact blitz rating immediately before game three. For every
outer holdout remove each of the four remaining folds in turn.
Train E414 on the other three. Fit E418 on their inner out-of-fold
scores from the other two, with E414 conversion itself out of fold.
Keep every cell (rounded B, rounded H, control) intact. Cache only
identical training memberships. Assert the three-fold rank bundle
hash against E418 and compare score application with labels reversed.
The two excluded folds never enter any of those training steps.

For each deletion record the protected benefit prediction times
its own displayed rank-to-history drop. Use zero if the opportunity
disappears. Negative predictions remain negative. Track variation
in the rank forecast separately. Test only existing protected
switches. Primary is timed with the original plain fallback, plain
alone is a secondary diagnostic. No true rating, identity, game
outcome or test-derived calibration enters a prediction.

## Is instability informative?

Match switches without labels within the same outer fold, timing
support, displayed reduction and original protected benefit-fraction
bin of width 0.10 from zero. Sort by that fraction then source order.
Pair consecutive players once and report unmatched counts. For pairs
where only one original rank display is at or below target, score
whether that unsafe player has higher sample standard deviation of
the four predicted benefits. Ties count half. Compare with choosing
the smaller original fraction and with rank deviation alone. Repeat
for absolute display error increases. Report 5,000 paired draws of
discordant pairs stratified by fold with fixed counts, seed 489.
These intervals condition on the trained fits. Require at least 100
discordant pairs and lower 95% limits above chance and above the
original fraction control on the primary unsafe outcome. Report
all switches even if the matched diagnostic lacks support.

## Candidate and controls

For an original switch, require positive predicted benefit in all
four refits and deletion mean minus two sample standard deviations
strictly positive. This is a fixed sensitivity margin, not a
statistical confidence interval. Compare with all four positive
alone and with unmodified E418. Keep the original R unless accepting
the original H. Do not select any thresholds from this study.

Report raw and rounded error changes versus B and R by band, harmful
cuts including those inherited from R, cuts from ties, and severe
losses. Use E418 requirements on both scales, including half the
positive H gain versus B in each beginner band, both intermediate
bands no worse than R and B, and zero cuts from a low estimate or
rounded tie. Retain the minimum 100 players per band requirement.
Even a promising signal needs replication. No changes to Peers.

## Reproduction

Run ./research/experiments/E489-training-stability/replay.ps1 -Revision
with frozen hash, E281_SOURCE and ignored E410 pace cache. Two clean
one-processor exports, 6 GiB heap, 25 minutes maximum per pass.
Expect under five minutes per pass from E418. Compare receipts,
normalized records, fits, aggregate reports and compressed refit
predictions. Keep the latter ignored and under 12 MiB. Check the
first three-fold refit before continuing. Restart an interrupted
pass from verified inputs. No engine searches or new acquisition.
No calibration players, supplements or July labels in training.
