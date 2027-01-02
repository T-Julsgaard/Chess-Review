# E481 · What did the material losses cost?

2027-01-02 · D025 June development only

[E480](../E480-search-warnings/RESULT.md) found 66 games with material
losses among the 1,157 remaining extra midpoint Peers highs. Check
the exact moves, including multiple losses, without treating engine
agreement as an independent verdict. No veto or rating change here.

## Freeze

Require E480 and E474 aggregate reproductions from both sets of
matching ignored diagnostics. Reconstruct the E294 realized-loss
decision mask whenever any game has a realized loss, including
unflagged games missing event indices. For efficiency first test
whether the played reply actually made a clean capture after credit
for the focal move. Only then check whether an alternative would
have avoided the exposure. Require full agreement with the E473
corrected count, the E480 indexed subset and decision order. Games
with an audited zero retain zeros. Use verified D025 game archives,
pinned chess library and original E480 score alignment. Keep a
paired hash-bound compressed mask without game or player identities.

## Measures

For each material event use the original engine line, played
line and two expected-point scales. Use mutually exclusive categories,
in order. Call the engine's first choice top. Otherwise mark a
retained win if both played values reach 0.95, already lost if both
best values are at most 0.05, severe if both losses reach 0.30,
substantial if both reach 0.10, and other for the rest. Report
overlap separately for a drop of 0.30 on either scale and a new
forced loss. At game level distinguish only top or winning moves,
any severe or substantial decline, already lost only and all other
cases. Show mixed and multiple-event games. E477 eligibility already
excludes joint severe losses, so zero of those cannot validate
performance. For unresolved missed finishes use E474's independent
short proof at the exact ply and distinguish continuing predicted
mate, retained win or neither. No change to the original legal counts.

Compare E479 midpoint flags after the narrow E480 veto for Moves
only and Peers. Tabulate eligible games without the flag as a
descriptive control, excluding the same immediate offers in both.
Keep the legacy highs separate. Include the E477 incremental subset,
fallback, gained flags and cleaner 800–999 games. Reproduce the
original pair denominators. Compare realized loss events per 1,000
decisions with an inverse-sampling-weighted difference and 5,000
player bootstrap replicates within sample and stratum, seed 481
onwards. Account for all three games, allow a player to contribute
to both groups and report missing draws. No independent causal or
human validation claim, selection from results or July access.

## Reproduction

Run ./research/experiments/E481-cost-of-material/replay.ps1 -Revision
with frozen hash, E281_SOURCE and ignored E473, E474 and E480 pairs.
Use two independent exports, one core, 6 GiB heap, target under five
minutes per pass with 1800-second limit. Require equal records,
receipts, mask and result hashes. Tracked files under 4 MiB each.
Restart interrupted passes in fresh archives. No engine work or raw
records in reports.
