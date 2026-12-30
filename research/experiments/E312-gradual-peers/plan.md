# E312 · Gradual opportunity and downward changes

2026-12-31. [E311](../E311-sf19-peers/RESULT.md) found 852 further cuts in
2,847 games below the rounded account. Its threshold can punish a best move.
[E308](../E308-protected-corrections/RESULT.md) concerned a different estimator.
Use E311's D004 and D017 development data, controls, rating bands and selections.
No new games or searches, no test files, no promotion or invitations. Freeze
before running. The isolated development checkout and branch are still absent.
Use local main and a clean committed export as for E311.

## Fixed changes

Keep the existing SF19 displayed move quality. For each nonforced move let
x = min(1, best expected points / .35). Weight its quality by x²(3−2x).
Only the pre-move opportunity matters. This retains decisive errors from
.35 or more and restores weight when the game recovers. Use a weighted
mean with no prefix rewrites and refit with the same 5,700 training sides,
200 bandwidth and percentile transform. Require positive total weight and
full peer support. Log low total and effective evidence. No tuning.
Compare three fixed displays against current SF19 Peers, WDL refit,
Accuracy, E311 hard ending, Moves only and recorded rating.

1. Smooth uses full peer deviation from the raw account.
2. Reduced uses 75% of that deviation, before rounding.
3. Guard uses Reduced, floored at the current SF19 estimate whenever its
   display is strictly below the rounded account. This mechanical protection
   may inherit changes to the old score or hide poor play. Audit both.

## Checks

Reproduce the 852, including 33 of 81 below 800. Count players, overlap at
each step, strict endings, recoveries, shifts ≥100 and ≥300, same-player
cleaner and worse cases, and cases newly cut and resolved. Compare raw and
displayed changes. Decompose the path by scoring full accuracy through
the hard model's peer pool before excluding the ending. A diagnostic only.
A below-account estimate is not necessarily wrong. Check hard vs smooth
on every adjacent prefix from ten decisions followed by a best move.
Count quality declines and visible drops. Check exact strict ending
invariance for all candidates. Check new best-move drops for Guard,
including when crossing its protection boundary.

Reuse E311's 1,179 paired tactical comparisons, scoring ties as half.
Require each candidate to gain ≥3 percentage points over both current
and WDL refit with positive lower bounds (20,000 player bootstrap draws,
seed 311 as in E311, Bonferroni six comparisons, 99.167% two-sided).
Require ≤2 points lost vs current and hard ending in each E311 subset
with ≥30 pairs and overall. Require ≤2 points added to current same-band
frequency in the unstratified sample. Require no best-move drops, no
strict ending changes, full coverage, at least 25% fewer further cuts
than 852, no increase in ≥100 cuts or total ≥300 shifts vs hard, and
no increase in cuts below 800. Report residual harms even on a pass.
Separate check for complete visible protection requires zero further cuts.
Fewer cuts from compression are not proof of better measurement.
Report rankings in recoveries and on both ends of the paired distribution.
Repeat later-outcome checks on D004 validation's 150 cases with the E311
strength criteria. No strength claim based on performance checks.

Separately check SF18 vs SF19 on D004 validation games at 20k nodes each
and SF18 depth 16 vs SF19 20k on the paired subset. Require aligned history,
legal nonforced moves and matching game digests. Cross-tab a large WDL
expected-points loss ≥.25 against the engine-free capture audit, plus
missed and offered immediate mate, top choices and milder losses [.05,.25).
This is a descriptive disagreement audit. WDL thresholds do not recreate
UI labels. Absence of a capture flag cannot establish positional accuracy.
No strategy, brilliant or human quality ground truth is implied.

Use D001 D002 train preflight in the pinned source root before guarded
loaders. Freeze code, run synthetic tests, then two jobs including a clean
export replay. Two legal workers each. Estimate 4–9 min and <2 MiB each
excluding verification copies. Retain fitted peers, aggregates and run
records. Document deviations and next action.
