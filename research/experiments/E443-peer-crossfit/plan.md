# E443 · Test the fixed peer rule outside its own reference group

2027-01-02 · Development only · [D025](../../datasets/D025-population-histories/README.md)

[E440](../E440-peer-widths/RESULT.md) recovered intermediate feedback in June
calibration, but the useful low-flag deficit at 800–999 remained five.
[E442](../E442-loss-patterns/RESULT.md) had only 19 matched comparisons.
Increase support before investigating another switch. No search over widths,
no model training, no independent test, no production changes.

## Population and reference

Use the registered D025 June fit histories only, including all 10,000 general
players with unit weights. Report 76 additional players below 800 and 369 at
800–999 separately. Never add them to the reference or general totals.
Require the roster and membership proofs, verified disjointness including
opponents, three consecutive observations per player, and exact agreement
of every general reference measurement with E381. Check the original
D017 reference, hash-bound E377, E381 and E439–442 results, saved SF19 Lite
20,000-node search protocol, legal moves, skipped positions and repeated
queries. No new searches. The E381 table previously informed the design.
Excluding each fold controls direct self-inclusion, while the entire exercise
remains development evidence.

Assign each focal player to one of five folds using the first eight hex
digits of SHA-256 of E443: followed by the focal ID, modulo five.
For each fold construct E381 comparison tables from the remaining general
histories. Require at least 200 contributing accounts per cell and scale.
Use E440 raw rules with pregame rating and the 1000–1100 linear transition,
retaining E377 neutral, high and unsupported decisions. No rounding test.
Group by first rating. Use the same within-player cleaner / other legal
tactical contrasts and exceptional subset as E377. These are proxies for
relative performance, with no labels for actual strength.

## Decision and diagnostics

Require all of the following point screens on general players.

* Retain at least 90% of E377 low flags on the other game below 2000,
  with at least 40 contributing players.
* In each beginner band reduce cleaner-game lows vs E377, keep them at or
  below E381 and meet or beat the E439 equal-volume control on both
  cleaner and other counts. Align separately within each starting band
  using all three games, with fractional weights for ties.
* In each of below 800, 800–999, 1000–1399 and 1400–1799 require
  nonnegative change vs E377 in the mean signed high/low contrast
  and no increase in players with repeated low flags.

Report paired 95% intervals where available using E381, 5,000 resamples
of players within starting strata, seed 381, conditional on the fitted
tables. Report changes on exceptional contrasts and supplementary results
as diagnostics. For withdrawn flags check the E441 two early losses
rule and E442 peak/rate ceiling and matched product ordering separately
by band. Neither rescues a failed primary screen. A pass permits further
research only. Record ties, low support and conflicts between samples.

## Reproduction

Run `./research/experiments/E443-peer-crossfit/replay.ps1 -Revision <full freeze hash>`
from the repository root with the pinned E281_SOURCE, E371 reference run
`317c7ab5f12b416587772f75628d82d1` and E381 peer run
`286385869b9c4a0ca0286abb93e8039d`. Two independent sequential exports,
one logical CPU, 6 GiB heap. Expect several minutes per run. Check a
36-game projection against 2,700 seconds and enforce that duration per
run. Allow 32 MiB for aggregate results and compressed local derived
cache per pass, excluding inherited verification inputs. Require identical
receipts, cache and result bytes, matching normalized manifests and
synthetic tests. Keep individual observations under ignored runs only.
