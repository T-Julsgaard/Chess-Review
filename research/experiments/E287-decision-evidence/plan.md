# E287 · Is a move breakdown more reproducible than counting first choices?

2026-12-29. Baseline 57ae0934. Research and local preview only.
No production scoring or packaging change. The prior isolated research
checkout and branch are absent. Keep path-scoped commits on local main.
E285 and E286 showed that an exceptional-game label is unstable across
builds. Show observable counts and individual moves instead. Test the
sensitivity of those facts to engine choice before recruiting reviewers.

## D007, one fresh comparison

Reuse the 60 approved June–August 2026 D001 Lichess CC0 fragments in
the verified D006 cache only. Same period, new players. No acquisition.
Repeat D006 metadata, title, termination and legal-game criteria. Exclude
all D001 games and players, all valid rated blitz identities and games
in the D002 prefixes (including D003–D005), and every D006 role.
Order by SHA-256 of E287: followed by the game ID. Take one game per
account. Select 160 ordinary games first, then up to 50 at maximum
rating ≥2500, 50 at 2200–2499, 60 with at least one side having 10–14
nonforced decisions. For the last quota prefilter games of at most
32 plies by clock annotation count (require 20–32 annotations and
verify the length after normalization). No quota substitution. Keep
both colors together. Never use these roles to fit or tune.

Register split and hashes before searches. Only the sampler, integrity
checks and frozen evaluation may use the labels before reporting.
Use E282 nodes19 and nodes18, 20,000 nodes, full history, cold reset
including restricted played moves. Reuse matching prior histories,
configuration and restrictions. Up to 12 workers, checkpoint per game.
Pilot 12 games per build. Expect 5–20 minutes plus admission. Stop at
an estimated 60 minutes of search, 256 MiB observations or below 4 GiB
free. Preserve failures, freeze scores and code before comparison,
require a clean replay. No new searches from the extension.

## Decision evidence and gates

For each nonforced move keep the literal first choice. Separately count
other exact score ties per E283, then other moves with loss ≤.02 under
both E285 curves. Split changed mate scores and non-tied moves with
absolute CP separation above 100 out of this last category. Show these
separately as uncertain comparisons because point curves can saturate.
All other moves go into the remaining group. Never assert equivalence
on the strength of small measured loss alone. Report the most costly
disagreement (maximum of positive losses on both curves, earliest tie)
and show the played and preferred moves at the original position.
Do not score a human, award a label or infer assistance from these counts.

Primary endpoint on ordinary games is the percentage of nonforced
decisions where the builds disagree on inclusion. Compare the first
choice indicator to membership in first, tie or small-loss groups.
Average within each side then both sides per game. Require a reduction
of ≥3 percentage points with a positive lower two-sided 95% paired
bootstrap bound (10,000 resamples of games, seed 287). At 160 games a
paired SD of 10 points gives SE about .8 points. Also require the mean
absolute between-build difference of side-level shares to worsen by
no more than 2 points. To rule out indiscriminate inclusion, exclude
every changed mate, non-tied CP gap above 100 and loss above .02 from
the small-loss group and require ≥10% of ordinary decisions outside
the combined group on each build. Compare low (<1000), 1000–1799,
1800–2199, 2200–2499, 2500+, all 2200+ and 10–14 decisions. Any group
with ≥40 games must avoid >2 points worsening on either measure.
Report smaller groups as unresolved. No alternate thresholds.

Secondary descriptions include per-build counts, move overlap, how
often the largest disagreement is the same move, and whether a loss
above .10 remains above .10 in the other build. Report the shipped
Moves only and frozen E284 estimates against recorded ratings with
and without clocks, including MAE and signed bias on all groups.
Also report gaps between the two engines' displayed estimates. No
promotion or new claim of calibrated strength based on these checks.

Use only the already exposed E285 synthetic scenarios in the offline
preview. Include both builds, the exact decisions and their positions,
and clearly identify the research assumptions. Reconstruct the frozen
synthetic scores, check legal moves, rounding, accounting, navigation
and responsive layout. Human comprehension and usefulness cannot be
concluded from a mechanical gate. Record a separate human evaluation
plan. No user outreach, telemetry or silent data collection.
