# E477 · What blocks strong-game recognition?

2027-01-02 · D025 June development · Diagnostic

[E476](../E476-single-game-consensus/RESULT.md) found only 74 eligible
games in 2,364 below 1000. Determine the largest possible gains under
the existing restrictions and test one change shared by both formulas.
No change to the extension, strength displays or engine settings.

## Definitions before measurement

Reconstruct E476 and require the same output hash. Partition all games,
cleaner sides and worse sides into unsupported, high, low and five kinds
of supported neutral games, in priority order.

1. An engine mate was lost, irrespective of other errors.
2. At least two decisions each lost 0.30 expected points on both scales.
3. Exactly one such decision.
4. A severe loss occurred but no single decision met that threshold on
   both scales.
5. The game passed both original vetoes.

Use E441 loss profiles, checking both severe and mate fields against the
old marker and each move count against E453. Cross-tabulate by sample and
first-game rating. Within every group count the original high votes and
the two RMS votes, jointly and separately. A high vote on one original
scale is sufficient for the E476 rule. Inspect the share of cleaner games
that could receive additional flags after applying the E476 safety tests.
A safe game here has no offered mate, no unresolved missed finish and no
realized material loss. Still report overlap and original risks.

## Ceiling and selector

A hindsight ceiling adds only to safe cleaner games, assuming perfect
knowledge of both sides and all audit outcomes. Never export it as a
model. Compute it for all eligible games, then for the subsets passing
each RMS threshold and each E476 voting rule. Also measure the ceiling
if the severity veto applied only to a joint error, and if removed
entirely while retaining the other exclusions. Report raw counts and
weighted paired net differences with the E476 5,000-draw stratified
bootstrap, seed 477 onwards, including separate exceptional pairs.
If even the ideal eligible ceiling has a nonpositive lower limit in
either 800–999 sample, additional ranking alone cannot clear that
observed requirement. No population bound follows.

For a real candidate retain every E476 addition, letting a severe loss
veto further additions only when the two original measures both lose
at least 0.30 on the same move. Preserve support, lost-mate exclusions,
old highs and lows and the two-method distinction. Count the additions
over E476 independently so a gain cannot hide a new cost. Apply E476
screens on all increments and the combined additions. Compare against
requiring only the RMS vote as a secondary control. Do not select by
actual outcomes, other games, weights, or the legal audit. No tuning
from July. All estimates are descriptive and the development samples
are reused.

## Reproduction

Run ./research/experiments/E477-high-eligibility/replay.ps1 -Revision
with the frozen hash, E281_SOURCE and the E476 input caches. Two
separate clean archives, single processor, 6 GiB heap, target three
minutes per pass with an 1800-second limit. Require paired inputs,
identical normalized records and results, each file under 4 MiB.
Restart interrupted runs in fresh exports. No new searches or raw
records in reports.
