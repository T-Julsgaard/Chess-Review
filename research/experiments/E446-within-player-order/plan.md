# E446 · Does the peer adjustment rank a player's own games better?

2027-01-02 · D025 June development only · [E445](../E445-contested-order/RESULT.md)

## Scope

E445 showed a small 800–999 gain in comparisons across the pool of
low games. Nearly all compared games from different players. The
tactical audit only establishes a relative contrast within one player.
Check whether ordering improves on that task. No cutoffs are tuned.
Keep the E441 and E443 evidence, E444 and E445 replays and all previous
membership, receipt and source checks. Use only D025 June calibration,
general fit and the separate fit supplement. No holdout or engine work.

## Within each player

Use E324's largest legal tactical contrast in three games, requiring a
gap of at least .05. Select the pair before examining scores. Keep the
same pair even if one score is missing and report complete pairs over
all judged pairs. Use the same support for all scorers. Credit one for
ranking the cleaner game higher, half for a tie within 1e-12 and zero
otherwise. Measure exact percentile ordering without rounding or
conversion to rating. No claim about true skill or a production display.

Compare the following on each complete pair.

* Base uses the larger of E377's two original percentiles, which controls
  whether both are low.
* Fixed uses the larger percentile after blending each scale toward
  E381's beginner reference using the first pregame rating for all
  three games. Use full beginner weight through 1000 and linearly return
  to the original by 1100.
* Updated evaluates the same blend with each game's own pregame rating.
  This is the primary comparison vs base. E440 applies the blend only
  to existing lows. Here extend its continuous ranking to all supported
  games to test the mechanism. Keep the actual flag policy unchanged.
* Secondary checks use mean instead of maximum percentile with the
  original and fixed references.

Decompose updated minus base credit into fixed minus base and updated
minus fixed, counting strict reversals, ties, and changes where the
two original scales disagree. Verify original low counts and complete
double-low pair counts against E445. Report all, any original low,
both original lows, exceptional pairs and same-result pairs separately.
Only the first two are decision criteria. No pooling samples or bands.

## Decision and uncertainty

On all complete pairs and on those with a low, bootstrap 5,000 paired
draws of complete players conditional on coverage within each starting
band, using E381's generator and ordered limits 125 and 4,875. Use
seeds 446, 546 and 646 for calibration, general fit and supplement,
incrementing once per analysis in band order. Withhold limits below
40 eligible or if degenerate. Report exact changes even then.

In each general sample at 800–999 require at least 40 complete pairs
and 20 affected orders in the full group, positive updated gain with
lower limit above zero and positive gain among low pairs. Require no
negative full-group change below 800, and no loss in either full or low
comparisons at 1000–1399 and 1400–1799. A pass would justify further
research only. E443 safeguards remain mandatory for actual flags.
Exploratory results cannot override the primary test.

## Verification

Run `./research/experiments/E446-within-player-order/replay.ps1 -Revision <full freeze hash>`
from the repository root with E281_SOURCE and E441 run
`b211172807c54478982e384a4fbdee54` and E443 run
`34fc187cffff44bb9ad0e59bc212489c`. Two independent sequential exports,
one logical CPU. Expect 1–2 minutes each. Stop on failed synthetic checks,
mismatched proofs, receipts, results or normalized records, above 900
seconds, 6 GiB heap or 4 MiB JSON per run. Aggregate evidence only.
