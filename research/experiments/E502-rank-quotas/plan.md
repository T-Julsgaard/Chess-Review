# E502 · Can different recipients repair the same cut counts?

2027-01-02 · D025 June fit only · exploratory feasibility diagnostic

[E501](../E501-fixed-action/RESULT.md) found better average outcomes
with clock details alone, but worse outcomes for beginners and
1400–1799. Separate the ability to choose within similar forecasts
from the ability to shift changes between forecast groups.

## Frozen comparison

Verify the E501 code, records, receipts, matched E489 and E501 local
caches and all reconstructed E493, E497, E499 forecasts and proofs.
Reproduce E501 downward predictions and its pooled allocation. Use
only the 3,519 timed opportunities from the 10,000 general June fit
players. Keep the 1,247 E499 displayed decreases as single steps
of 50 points below E414 R. Measure absolute error against the exact
blitz rating before game three. Raw steps use E499 interpolation.

Match E499's count within held fold, clock availability, displayed R,
base and increment. Independently relax the rank constraint, the
time control constraint, then both. Never relax fold or clock
availability. Rank E501 summary and summary plus clock scores in
each group with the original tie rule. Include E499 recipients,
the expected per-player gain under a uniform assignment in each
group, forced decisions and interchangeable volume. For actual
bands and all eligible players report added gain vs holding R,
worsened estimates and further reductions from low or tied R.
Keep all eligible denominators fixed. Report paired 95% limits as
in E501 with frozen decisions. Primary is the clock versus summary
displayed gain in the fully constrained comparison. Require positive
lower limit, no negative intermediate means vs R on either scale
and at least E499 first-step gains in each beginner band on both
scales to pursue the restricted clock selection.

## Hindsight limits

Compute each band's best possible mean by selecting the required
number of highest gains per group, with zero contribution for
everyone outside that band. Minimize each count separately using
ascending contributions. These are optimistic independent limits,
never a joint solution. Cross-check all limits against observed
assignments and check they relax monotonically. A strictly negative
best gain rules out that allocation even without other requirements.

Separately construct one simultaneous assignment. Require every cut
to start strictly above the exact rating on both scales, exclude
rounded ties and allow no increase in either error versus R. Retain
safe E499 beginners first, then other safe beginners and other safe
players in index order. Leave excess slots unused. Count minimum
required skips as the sum of positive within-group shortfalls of
safe recipients. Compare realized beginner gains with E499 first-step
gains for both bands on both scales. Failing that comparison by this
priority rule would not prove impossibility. Actual ratings enter
only hindsight limits and scoring. These checks cover incremental
harm from R only. They do not address inherited reductions from B,
multiple steps, whole-population beginner targets or release.

Run replay.ps1 -Revision <frozen commit>. Use sequential clean archives,
verified E281 preflight, one logical CPU and 6 GiB Node heap. Budget
15 minutes and 4 MiB output per pass. Compare receipts, results and
normalized records. No new searches, downloads, July evaluation or
production edits.
