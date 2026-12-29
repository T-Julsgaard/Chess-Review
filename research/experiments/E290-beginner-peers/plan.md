# E290 · Protect intermediate players and expand the beginner reference

2026-12-30. Baseline f648e930. Research only. The previous isolated
branch and checkout are absent. Keep path-scoped commits on local main.
No promotion or outreach. Same guarded 60 D001 CC0 Lichess frames,
no acquisition. E289 lowered estimates too often and its closest
180 peers still reached about 182 points away below 800.

## D011

Verify D010 against its immutable manifest, guarded frames and D009
exclusions. From D010 training only reserve the first 180 games with
lower rating below 800 and first 120 with lower rating 800–999, in
the original hashed order. Use this 300-game fold for engine-scored
peer data and development of strength blending. Exclude these games
from the new board fit. Do not use the E289 augmented classifier to
choose settings since it saw this fold. Never count D010 as fresh.

Exclude D001 through D010 games and accounts. Use E289 normal blitz
eligibility (no BOT titles, both below 2500, ratings within 200,
at least ten nonforced decisions per side). In SHA-256 order of
E290: plus game ID, take 160 ordinary games, then up to 80 games
with lower rating below 800, 60 at 800–999 and 100 at 1000–1799.
Both players must still be unused. No substitution. Analyze the
ordinary cohort separately and also by individual rating on the
entire test panel. Count all sides in each band and resample whole
games. No fitting on this test. Only the sampler, integrity checks
and frozen final run may use the test labels.

Commit membership before search. E289 protocol on both builds,
20,000 nodes, single-thread full history and cold reset, exact
restriction and history cache through D009, up to 12 workers.
Pilot 12 games per build. Expect 12–35 minutes including admission.
Stop at projected one hour of searches, 256 MiB or below 4 GiB free.
Keep per-game checkpoints and preserve failures. Freeze observation
files separately for the reference and test, and lock the settings
before final comparison. Use original inputs and clean exports for
replay. No repeat selection after exposure.

## Moves only

Compare shipped and E284 with a new blend. E284 is the primary
control. E289's two corrections are diagnostic. Learn a second
strength prediction on D006 training plus the remaining D010 games
using the E284 board features, self-excluded opening statistics,
additional phase, development and material features, with separate
plain and clock-aware routes. Deterministic histogram boosting as in
E282, depth 4, 240 rounds. No account, rating, outcome, opponent
identity or stratum at inference. Use only own choices and their
board and timing context. Retain the ±100 clock limit and 400 floor.
Avoid hard shifts on a single weak move. Test blends with a larger
downward adjustment only where low estimates and E289's first board
detector agree. These signals share inputs. No statistical independence
claim. Freeze the finite grid and selection rule in code before
evaluating development data.

Choose one setting per engine using only D004 validation and the
300 reserved D010 training games. Prefer no mean absolute error
(MAE) regression at 1000–1799 versus E284, then lower beginner MAE.
Report all development alternatives, a no-change option and the
tradeoff if no candidate qualifies. No past confirmation roles for
tuning. Fit, development and confirmation remain distinct.

Each engine must reduce below-800 MAE versus E284 by ≥30 rating
points with a positive adjusted lower bound and at least 60 games.
With paired SD 95 and 80 games expect SE about 11. Require improved
absolute bias below 800, gains with hidden clocks, no worse MAE at
800–999, and **no increase in observed MAE at 1000–1799** with
the upper bound on harm below 10. Require ≥100 intermediate games.
No >5 point MAE increase on ordinary games, 1000–1399, 1400–1799
or 1800+ for bands with ≥40 games. Report smaller bands as unresolved.
No >1 percentage point increase in sub-800 estimates on 1000–1799.
Report absolute and signed errors, >300 misses, missing clocks and
coverage. Point estimates alone cannot prove zero harm.

## With rating

Build a reusable engine-specific peer database by appending both
eligible below-1000 sides from the 300-game fold to E288's D004
reference. Keep each game's two builds together. Use E289's local
180 nearest sides with distance ties and midrank on the two-curve
quality score. Transition linearly back to the original local
distribution from rating 900 to 1000. Require exact identity with
the old local method for every rating ≥1000. Retain the shipped
SF19 percentile and E288 Gaussian as descriptive controls. Never
feed fixed nodes to the shipped SF18 depth-based comparison.

For each build require at least 100 test games contributing sides
below 1000. Primary endpoint is a reduction in mean continuous ranked
probability score (CRPS) for the observed two-curve quality among
these players versus E289 local. Express quality on 0–100 scale.
Require ≥1% relative improvement and positive adjusted lower bound
on absolute gain. Small changes may be unresolved with this sample.
Require full coverage, at least 400 new beginner sides, ≥40% reduction
in average effective distance radius below 800, no CRPS regression
above 2% at 800–999, and no increase above .03 in summed absolute
top/bottom fifth frequency error below 1000. Report rank frequencies
and proximity separately. Narrower peers alone do not prove a
better percentile or an Elo conversion.

Use 10,000 paired, whole-game bootstrap resamples, seed 290,
two-sided Bonferroni intervals for six contrasts (two engines times
beginner MAE, intermediate MAE and beginner CRPS). Keep the ratio
of sums when games contribute different numbers of sides. No
promotion or claim of improved human performance recognition.
