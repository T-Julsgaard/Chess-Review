# E289 · Beginner bias and independent evidence of game quality

2026-12-30. Baseline 741707b1. Research only. No production edits or
outreach. The isolated development checkout and branch are absent.
Use path-scoped commits on the existing local main.

## Sample, resources and blinding

Build D009 from the same 60 checked D001 Lichess CC0 blitz fragments
as D008. Exclude all earlier games and accounts through D008. D008
eligibility except allow draws. Normal finish, no BOT title, ratings
below 2500 and within 200. Require at least 10 nonforced decisions
per side. In SHA-256 order of E289: plus game ID, select 150 ordinary
games first, no repeated players. Then take same-player pairs with
the **same result** (win/win, loss/loss or draw/draw), matching month,
clock, band and focal rating within 50. Distinct opponents. Use D008's
greedy ordering. Request 65 focal players below 800, 35 at 800–999,
50 at 1000–1799, 15 at 1800–2199 and five at 2200–2499. No substitution.
Everyone belongs to one game or one pair. This is a same-period test
of new players. Do not fit, tune or inspect individual cases.

Register the manifest before search. Reuse matching D008 and earlier
observations at the same history, restrictions and settings. As in
E288 use 20,000 nodes, both builds, full history, cold resets, single
thread per worker, 12 search workers maximum, per-game checkpoints.
Pilot 12 games per build. Expect 10–25 minutes including admission.
Stop at projected 60 minutes of search, 256 MiB observations or less
than 4 GiB available. Offline fitting and replay use registered inputs
only. Freeze all code, models and searches before evaluation. Allow
only integrity checks, sampling, blinded collection and frozen analysis
on D009. Preserve failures and replay in a clean export.

## Moves only strength

Investigate regression toward typical ratings. Compare shipped, E284
and a bounded downward correction on E284 using an engine-free estimate
of the likelihood of beginner play. Use E284 board features including
training-only opening statistics without clocks, header, opponent, ID
or result. Train one deterministic depth-three boosted model, 160
rounds, on ordinary D006 training sides, target 200 below 1000 and
zero otherwise. Rebuild the opening book on those rows with self
exclusion. Clip the predicted fraction to [0,1]. Subtract up to 300
points times that fraction, tapering linearly from full at E284 1200
to zero at 1600. Apply to the E284 plain estimate then retain the
original bounded clock increment. Floor at 400. No threshold selection.
Check separation on ordinary D006 validation and record training mix.
Require a compact pilot first. Compare with correcting everyone by
the same mean amount (diagnostic on test, never a deployable method).

Primary strength endpoint per engine is mean absolute error reduction
versus E284 with observed clocks on below-800 paired focal players
(average both games per player). Require ≥50 players, ≥50 points gain
and positive lower bound. With 65 players and SD 120, SE is about 15.
Require absolute signed bias to improve, no average MAE worsening >10
on ordinary games or >15 in any paired band with ≥30 players, no >3
percentage point increase in sub-800 predictions on ordinary sides
rated ≥1000. Require improvement below 800 when clocks are hidden too.
Report coverage, compression by band, errors above 300, and changes to
the raw rating. These are strength checks, not performance validation.

## With rating

Compare the shipped SF19 peer percentile, the E288 200-point Gaussian
reference and a proposed local percentile using the same two-curve
quality against the 180 closest D004 training sides by rating (include
all distance ties, midrank). Report both fixed-node builds separately.
Do not substitute fixed nodes for the SF18 shipped depth path.
On ordinary sides and paired focal games check how often the top and
bottom fifths occur. For paired players below 1000 require reduction
of at least .03 in the sum of absolute deviations from .20 in both
tails versus E288, with positive lower bound and ≥70 players on each
build. This small panel resolves only large changes. Require no >.05
increase in this error on ordinary games, full coverage and no >5
point decline on the independent ordering test. These are checks of
marginal ranks in a selected cohort. Do not translate ranks to Elo.

## Validation without an engine judge

Use a rule-based tactical measure computed solely from legal moves,
with no ratings, results, clock times, engine evaluation or fitted
parameters. For each nonforced move count avoidable exposure if the
opponent has a legal capture netting ≥3 material units after the best
immediate recapture on that square and credit for material gained by
the played move. Require a legal alternative avoiding that exposure.
Separately count whether a clean capture worth ≥3 after immediate
recapture existed and was passed up. Use conventional 1/3/3/5/9 values
including promotion gains. Count at most one adverse event per decision.
Report avoidable offers of mate in one and missed mates separately.
Material can be sacrificed intentionally. This proxy tests tactical
discipline and cannot establish a game's true quality.

Among matched pairs with ≥.05 difference in adverse-event rates, give
credit if the cleaner game ranks higher, half for a tie. Compare E288
Moves only with shipped Moves only, E288 context with SF19 shipped peers
and local with E288 context. Report both engines where applicable,
including top/bottom fifths, strong losses, weak wins, draws, the
reverse cases and 20-percentile separation. Require ≥50 pairs, ≥65%
ordering, ≥5 percentage point gain over comparator and positive lower
bound on that gain. With 80 discordant-quality pairs and SD .5, SE
is about 5.6 points. No selecting thresholds from test outcomes.

Nine planned contrasts total (2 strength, 2 peer calibration, 5
tactical). Resample independent players 10,000 times, seed 289,
two-sided Bonferroni intervals at 1 − .05/9. Recompute nonlinear tail
error each draw. Small cells unresolved. Report negative outcomes.
No overall success claim if any planned comparison fails.

Prepare an offline blinded assessment for independent human judgments
of matched pairs. Separate keys and scores from review files. No
participant data or outreach. A separate preregistration and actual
independent ratings are needed before human validation claims.
