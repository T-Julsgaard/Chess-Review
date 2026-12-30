# E314 · Fresh 800–999 players and exceptional performances

2026-12-31. Independent test of the fixed [E313](../E313-narrow-peers/RESULT.md)
rules. No tuning. Freeze membership protocol before registration and all
scoring code and search inputs before reading test outcomes. As in E313
there is one local main worktree and no isolated research branch. Verify
from clean committed exports. No production edits or external contact.

## D021 selection

After D001 D002 collect preflight, reopen exactly the verified complete
frames used by E304 and the disjoint E299 window (367 frames in all).
Retain the D017 skip. No acquisition. Reuse E304's exclusion roster plus
all D020 players and games, including opponents. This gives fresh people
and games within previously used months. No overlap with training or any
earlier selected panel. Use E299's deterministic selection with E314 salt.
First 720 eligible three-game histories, or all if fewer. No replacements
after selection or score-dependent stopping. No filtering for stability,
result, eventual rating or strength. Eligibility uses normal rated standard
blitz, no BOT titles, within 200 points, both below 2500, ten nonforced
decisions per side or more. Same time control and source month, distinct
opponents, strictly increasing timestamps. Start in 800–999 and follow
even across a rating boundary. Four disjoint accounts per history.
Keep complete candidate histories for every focal player with any 800–999
observation. Exclude groups whose first otherwise admissible game is
outside the band. Archive locators and exact compressed membership. Repeat
selection in a clean export. Commit manifest and replay before searching.

## Models and primary comparisons

Reuse frozen E313 peers, SF19 Lite 20,000 nodes, same settings and complete
prefixes. Score every focal nonforced decision, both best and played when
different. No extra search to obtain a rating. Keep both SF19 Peers and
Moves only baselines. Compare E311 hard cutoff and E313 universal .05 with
smaller swings (primary), .05 uncompressed, E312 broad and full accuracy.
Also compare .05 internal percentile, unrounded vs rounded estimates,
and one descriptive alternative which **shows the same percentile as
performance** alongside the recorded account. Never count agreement with
the account as validation. No new parameter fit or changes to the estimates.

Take at most one pair per player using E293 largest tactical gap ≥.05 and
the E294 engine-free legal capture audit. Score a higher display for the
cleaner game as 1, equal as .5. Report point change and paired 95% bootstrap
interval vs hard and current, 20,000 draws seed 311. Require at least 250
pairs. Use one-sided 97.5% lower bounds for the two jointly required
claims. Require >−2 percentage points against hard and >0 against current.
If an interval overlaps the boundary call the claim unresolved. Report
outcomes on same-result pairs, disagreement directions, count of
best-move penalties, account-match frequency, strict and other zero
endings and further cuts. No penalty after a best move or strict ending,
no more than 2 points higher account matches vs current, ≥25% fewer
further cuts vs hard, no more ≥100 cuts or ≥300 swings. Report raw counts
and describe uncertainty. No generalization to other bands or promotion.

## Exceptional play

Define strong and weak contrasts without engine outputs. Separately
identify the subset of qualifying pairs with at least .10 tactical gap,
zero adverse decisions over at least 20 nonforced choices in the cleaner
game and ≥2 adverse decisions in the worse game. Require ≥30 pairs for
interpretation. Count cleaner ≥300 above account and worse ≥300 below,
opposite-direction flags and both recognized per pair. Repeat with
within-peer top and bottom deciles using the unrounded .05 percentile,
plus counts over all games and the ordinary complement of these pairs.
Report exceptional comparisons as descriptive only. Reaching a numerical
tail does not prove a deserved rating. Compare percentile ranks and
rating differences separately. Account-free Moves only is a strength
benchmark. No human preference or future strength claim.

## Cost and recovery

Estimate 3–10 min for each membership scan, 10–35 min for single-build
collection with up to 12 workers, <256 MiB of checkpoints and <10 MiB
committed. Two scans may run concurrently. Test synthetic mechanics first.
Validate matching registered caches and re-use exact history hits. Run
a pilot before full dispatch. Pause between queries, resume by validating
atomic game checkpoints. Freeze the resulting inventory before test
evaluation. Repeat test preflight and scoring from a clean export. Retain
receipts and compare all input, model, code and aggregate hashes.
