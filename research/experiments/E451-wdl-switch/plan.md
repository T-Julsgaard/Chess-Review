# E451 · What does WDL-only selection add or displace?

2027-01-02 · D025 June development · [E450](../E450-severity-crossings/RESULT.md)

## Question

The engines agreed more often on the WDL loss threshold among positions
already selected by SF19 on both scales. That comparison excludes every
extra position selected by WDL alone. Include all 3,295 unscored E448
games below 1800 by starting rating, without changing any score, flag
on a supported game, displayed rating, accuracy or extension code.

Check paired E448 events and original D025 June moves and SF19 Lite
20k observations. Reproduce E448, E449 and E450 aggregate results and
validate all deeper queries. Use exactly the first ten focal nonforced
decisions. Choose the first loss of at least 0.30 in SF19 expected
points from its own win/draw/loss probabilities. Retain the same mate
handling and numerical tolerance as E448. No tactical feature or reply
is used for selection. Compare to requiring the same loss also on the
0.5-per-pawn curve. Every prior selection must be retained or moved
earlier. Evaluate a fallback retaining any old selection and adding
WDL-only feedback only when the old rule abstained.

## Tests

Separate absent, same, moved earlier and added games. In moved games
compare the two exact decisions, including both gains and losses of
E448 corroboration (missed or offered immediate mate or an avoidable
material exposure realized on the next reply). For added games compare
with other first-ten decisions having best expected points within
0.10 on each scale, averaging eligible alternatives in the same game
before combining games. Include selections without controls in counts.
Report cleaner and worse-game exposures separately for each band.
The legal proxy is limited, and the cleaner game can contain a mistake.

Use E449's full-prefix 250,000-node checks with both bundled engines
on every new or earlier selection. Reuse prior queries only with the
exact same verified protocol, full prefix, build and restriction. Use
the E449 cache for old selections. Check legal roots, restrictions,
queries and identities. On each new selection count both builds
reaching 0.30 on WDL alone, on both scales, and 0.20 on both scales,
either below 0.10 joint loss and either elevating the move to best.
Never assume that deeper scores or the two engines are independent.

Analyze June calibration, general fit and extra beginner samples
separately. Resample whole players within starting band 5,000 times,
E381 generator and ordered limits 125 and 4,875. Use seeds 451, 551,
651 by sample, advancing once each for matched evidence, additional
cases and earlier choices within each band. Match E448 inclusion of
abstentions for matched draws. For deeper retention and paired changes
resample contributors to each kind of selection, withhold intervals
below 40 contributors or with degenerate limits.

For fallback to merit further study require in both general 800–999
samples at least 40 players with added cases, matched corroboration
gain lower limit above 10 points, both deeper WDL losses ≥0.30 for
at least 85% with lower limit ≥75%, both joint losses ≥0.20 in at
least 95%, and more extra notes on worse than cleaner games. In both
general samples in all four bands require no inversion in new notes
or their corroborated subset and no new move elevated to best. Full
replacement additionally requires no loss of corroborated counts or
joint 0.20 counts among shifted games, and none elevated to best, in
each band of both samples. No supplementary rescue or deployment.
The study diagnoses move feedback, not long-term player strength.

## Verification and restart

Run `./research/experiments/E451-wdl-switch/replay.ps1 -Revision <full freeze hash>`
from the root with E281_SOURCE, E448 run
`17219c7e51c247f89f6f024f4d0c82ba` and E449 run
`95a7d1938fab41a8b83b416edf41533b` attempt
`2b914a0fb5f441508c5f8d5a69642d77`. Use the printed run ID with
`-RunId <id> -Pause` or `-RunId <id> -Resume` and the same revision.
E449 checkpoint isolation and per-query validation apply. Each clean
pass has independent checkpoints and imports only verified matches.

Eight single-threaded workers, sequential builds and sequential passes.
A maximum of 3,295 additional cases implies at most 3.295 billion
requested nodes per pass before exact recoveries. Expect under 12 minutes
per pass based on E449, check a 32-case pilot per build. Stop if under
32 cases, above 3,600 projected or elapsed seconds per build or 7,500
seconds per pass. Use a 6 GiB controller heap, 16 MiB per compressed
proof and 4 MiB per aggregate JSON, excluding inherited verification
copies and local restart files. Require passing tests and identical
receipts, results, compact proofs and normalized records from two clean
exports. Retain per-position data only in ignored runs.
