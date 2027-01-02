# E447 · Which beginner performances lack a score?

2027-01-02 · D025 June development only · [E446](../E446-within-player-order/RESULT.md)

About four in ten judged pairs at 800–999 lacked a score in at least
one game. Before changing the evidence requirements, check whether
missing scores disproportionately affect one side, how often both
games were long, and whether incomplete comparisons have larger
tactical gaps. Reproduce E444 through E446 and retain their verification
chain. Reuse E441 and E443 saved profiles. No new scores or searches.

## Definitions

Use E324's pair, one per eligible player, selected by tactical evidence
before scoring. Keep the four starting bands, separate D025 June
calibration, general fit and extra beginner samples. Use E377 raw
support, shared by every E446 ranking. Count both scored, cleaner
only missing, worse only missing and both missing. Track exceptional
contrasts separately. Compare the number of unscored single games
with the number of incomplete pairs. No overall pooling across bands.

E371 requires at least ten choices with best expected points ≥0.10
and at least five in (0.05, 0.95), on each scale separately. E441
stores the number in [0.10, 0.95) jointly with the same lower tolerance.
Apply the following disjoint explanations to missing games.

* Fewer than ten nonforced decisions. Support is impossible.
* At least ten decisions with at least five in E441's joint set.
  Both five-position gates must pass, leaving a failure of the
  ten-choice requirement on at least one scale.
* At least ten decisions but fewer than five joint positions.
  The two scales need not agree on the same positions, so the failing
  requirement is unclear. Never infer absence of competitive positions
  from that joint count alone.

Require support whenever at least ten joint positions exist. For pairs
flag any short game, both games with at least 20 decisions and all
missing games explained by the second category. These diagnostics
can overlap. Compare complete and incomplete groups on mean tactical
rate gap, two or more adverse moves, realized material losses, mate
errors and joint loss ≥0.30 in the first ten nonforced decisions.
Tactical frequency has a mechanical relationship with game length.
Keep proportions and raw counts, avoid claims about causation.

## Interpretation

Primary statistic at 800–999 is worse-game minus cleaner-game missing
rate within the same pair. Use 5,000 paired whole-player draws within
each band and sample conditional on a judged pair, E381 generator,
seeds 447, 547 and 647, advancing once per all and exceptional set in
band order. Withhold limits below 40 or for coincident ordered limits
125 and 4,875. Require positive lower limits in both general samples
to call the direction replicated. Check if a majority of incomplete
pairs have a short game. If at least 20 incomplete pairs with both
games of 20 or more choices occur per general sample, prioritize the
long-game evidence gap. No promotion or test sample decisions.

## Reproduction

Run `./research/experiments/E447-missing-comparisons/replay.ps1 -Revision <full freeze hash>`
from the root with E281_SOURCE and inherited runs E441
`b211172807c54478982e384a4fbdee54` and E443
`34fc187cffff44bb9ad0e59bc212489c`. Two independent sequential exports,
one logical CPU each, expected 1–2 minutes per pass. Require passing
synthetic tests, exact inherited proofs, identical receipts and results
and matching normalized records. Stop above 900 seconds, 6 GiB heap or
4 MiB JSON per pass. No individual evidence in tracked results.
