# E293 · Separate performance from strength

2026-12-30. Baseline 0c3c1f98. No runtime edits or outreach. Prior
isolated branch and checkout still absent. Research only on local main.
Reuse D001/D002 guarded snapshot and existing exact matches. E288
selected opposite results, E289 matched results, E292 sampled a single
side per game. None supplies outcome-unselected triplets on new players.
Keep D012 closed for further comparisons. No new acquisition.

## D013

Exclude games and accounts through D012. Same 60 Lichess frames,
normal non-BOT rated blitz, both below 2500, within 200 points, valid
UTC time and at least ten nonforced decisions each. Group by account,
source month and time control. Visit groups in SHA-256 order with
E293: prefix. Use the first three eligible unused games in time
order with distinct timestamps and distinct opponents. Use no result,
clock usage, score, estimate or stability filter. Mark all four
accounts used. Up to 60 below 800, 50 at 800–999, 65 at 1000–1399,
65 at 1400–1799 and 60 at 1800–2499 by pre-first rating. No replacement
for unmet quotas. Do not equate this mix with extension traffic.

Freeze membership before searching. Same cold single-thread full
history protocol at 20,000 nodes per query per build, up to 12 workers,
reuse exact cache through D012, 12-game pilot per engine. Estimate
18–35 minutes including checks, ≤30 MiB checkpoints. Stop for >1 hour
pilot search projection, >256 MiB or <4 GiB free. Save per game,
verify on resume, keep receipts and raw evidence. Freeze scoring and
observations before the one analysis. Replay independently from clean
exports and compare hashes. No selection on this panel.

## What does one game say about strength?

Recorded pre-first Lichess rating is a proxy for playing strength.
For Moves only compare shipped and E284 estimates with and without
clocks. Primary per engine is E284 mean single-game absolute error
(average across all three against the same starting rating) minus
absolute error of the three-game mean. Require ≥150 players, ≥20
points improvement with positive adjusted lower bound. Report
one, first two and all three, within-player variation, rating drift,
large misses, errors by band, and the change in mean squared error
attributable to within-player spread. An empirical limit for these
predictors is not a theoretical minimum. Also measure first-game error
against the next two ratings and each game against its own rating.
When a rating is supplied keep it labeled as recorded. Show how
often the shipped SF19 context adjustment resembles that input and
how much it varies. Never score a known input as a prediction of itself.
SF18 shipped peer estimates require a different depth protocol.

## Did performance differ?

Freeze both E288 global two-curve quality rank (no rating, compared
with the E284 strength percentile) and E292 contextual rank (with
rating, compared with E290 expanded). Same engines and reference
rows as their original studies. No conversion to Elo. Include
shipped Moves only rank and shipped SF19 peer rank for diagnosis.
Check whether holding the peer rating at its first value matters.

Use E289 rule-only material audit, including avoidable clean piece
loss and missed immediate clean capture, plus separate mate counts.
Per player take the widest adverse-rate contrast of the three,
breaking ties in chronological pair order. Require ≥0.05 gap.
Primary performance comparisons per build and method are gains in
the fraction placing the cleaner game ≥20 percentile points higher.
Require ≥75 eligible players, ≥5 percentage point gain with positive
adjusted lower bound and no more than 3 points increase in reverse
separation. Report ordering, both extremes and same-outcome subset.
Signals can misread sacrifices or overlook strategies. They do not
supply human labels or prove exceptional play.

Six primary comparisons. Use 20,000 paired whole-player bootstrap
replicates per contrast, seed 293, two-sided Bonferroni 5% family.
Do not pool engines as independent. Treat <30-player slices as
unresolved. No new deployment decisions from secondary results.

## Why are few games in the bottom fifth?

Describe both tails per method, by individual rating, decision count
(10–19, 20–39, 40+) and result, including missed mates and clean
loss indicators. Compare peer ranks to the global quality ranks and
both builds. On beginner games quantify how much of a bottom-fifth
gap remains after standardizing the training reference to the sample's
rating and length mix. Use held-out D010 reference folds and ordinary
D004 validation as development diagnostics. Report missing cells and
overlap. Composition is a possible explanation, not a causal claim.
Prototype a separate display for one-game evidence and strength, using
synthetic examples and measured aggregate uncertainty only. No account
data, human judgment claims or live integration.
