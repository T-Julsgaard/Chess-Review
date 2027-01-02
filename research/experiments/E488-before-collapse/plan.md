# E488 · What happened before the mate offer?

2027-01-02 · D025 June fit and calibration only

[E487](../E487-before-mate/RESULT.md) proved that all restored
offers lost by force before the move, but also exposed a new
regression. Check earlier play in every affected game. Test a
single conservative qualification using the original E483 rule
for substantial loss. Targeted sample, no July, no release.

## Fixed policy

Keep E485 throughout except on games that E487 would restore.
For those games, withhold the additional high if any focal
decision in that game lost at least 0.10 on both original 20k
scales. This includes errors before the first offer and after
an opponent declines. No thresholds fitted. Keep the existing
warning visible, E377 and the numerical estimate unchanged.
The policy never sees opponent replies, other games, or audit
results. The label remains conditional on existing engine output,
not on a legal certificate being available during normal analysis.

Measure both methods on the full E479 pair denominators, both
beginner bands, both intermediate bands and the supplement.
Preserve all targeted split flags, avoid any individual main
regression versus E485 or E479, improve at least one intermediate
pair over E485, and do not lose net in any main 800–1799 cell.
Bootstrap changes within player strata using E476, 5,000 draws,
seed 488 onwards. Keep unconditional mate and exceptional-direction
criteria separate and report failures. No restored case may
have an unproved pre-offer loss or a confirmed substantial drop.

## Earlier losses and controls

For all 11 E487 high games with an offer and all 12 protected Peers
games, search every nonforced focal decision at 500k nodes on
both builds. Include one control per affected game without
replacement, a different player with no mate offer and the same
sample, band and primary source of praise (E377, else Peers
addition, else Moves only addition). Require continued praise
after E485. Prefer the same additional method membership, then
the closest decision count, then source order. Exclude all
affected and target players from controls. Report missing matches.
Search a game only once. Include both E486 regressions and every
E487 adverse change separately. Do not equate group averages
with paired evidence.

Verify complete histories and E487 proof bindings. From best
and played scores compare original and deeper substantial and
severe declines using E483 cutoffs on all scales. At the first
mate offer and before it, distinguish low best scores (all at most
0.05), available chances (all at least 0.10) and uncertain positions.
Report direct transitions from available chances to low played
scores, the last available chance, the distance in focal decisions
and declines that do not coincide with a material event. No
claim of inevitability from low expected points. Score each full
control game and each full affected game alongside the prefixes.
Track timing and preservation of the 12 targets.

## Reproduction

Run ./research/experiments/E488-before-collapse/replay.ps1 -Revision
with frozen hash and E281_SOURCE. Requires E487 and its ignored
sources. Use -RunId <id> -Pause and -RunId <id> -Resume.
Reproduce E474, E480, E481, E483–487. Reuse every exact matching
search from E483, E485, E486 and E487. Pilot eight requests per
build. Four workers, a single build at a time. Estimate under
twelve minutes per pass from E486. Two-hour pass limit, one hour
per build, 6 GiB heap, 16 MiB per compressed proof and 4 MiB per
tracked JSON. Require matching receipts, normalized records,
aggregates and compressed proof bytes in separate clean exports.
