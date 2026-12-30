# E308 · Protecting already-low estimates

2026-12-30 · Reproduced development check · **Reject the correction.**

[Plan](plan.md) · [Finding](../../findings/F052-protected-corrections.md)
· [Results](results.json) · [Main](train.json) · [Repeat](replay.json)

The published single-game Moves only estimate and E284 sometimes
disagree by hundreds of points. Even when a conservative rule
acted on fewer than 1% of players it still reduced a displayed
estimate already at or below the rounded account on each engine.
It missed the minimum of 30 cuts, protection requirement and
beginner target. The no-clock routes also failed. Keep the
published model. Leave the separate contextual comparison alone.

## What was measured?

First game of each [D017](../../datasets/D017-longer-history/README.md)
player, 2,215 below 2500 including 1,500 unstratified and just 57
below 800. Development data. No new searches. Score each person
using blockers learned only from players in the other four folds.
Apply a 150-point reduction only if the published number exceeds
the conservative E284 forecast by at least 150 and no calibration
case with similar or stronger evidence would be harmed. See the
[exact guard](metrics.mjs). No account, outcome or opponent
rating enters a player's proposed correction.

Each row covers the same 2,215 games. Low counts a reduction to
a raw value already at or below target. Visible low uses the
rounded starting estimate and rounded account. Worse counts
increased raw absolute error. Gain is reduction in mean absolute
error in Lichess blitz points. Crossings can help.

| Route | Cuts | Low | Visible low | Crossed | Helped | Worse | Mean gain | Under 800 gain |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| SF19 available clocks | 8 | 0 | 1 | 2 | 7 | 1 | 0.40 | 2.63 |
| SF18 available clocks | 9 | 1 | 1 | 1 | 7 | 2 | 0.39 | 0.00 |
| SF19 hidden clocks | 10 | 1 | 2 | 1 | 8 | 2 | 0.41 | 2.63 |
| SF18 hidden clocks | 10 | 0 | 1 | 2 | 8 | 2 | 0.48 | 0.00 |

With clocks available the two engines selected different actions
for 9 of the 13 players selected on either. The largest error
increases were 147.54 / 150 points, SF19 / SF18. General mean
gain was 0.20 / 0.18 points. At 1400–1799 it was −0.17 / −0.04.
Across all 2,215 games the number of errors of at least 300 fell
by just one on each engine. Among 57 players below 800, only one
received a reduction on SF19 and none on SF18.

## Why fine-tuning this threshold cannot solve it here

Assume a rule cuts whenever evidence is at least as strong as for
another case it cuts. Stronger means a gap at least as large and a
forecast no higher. A protected raw underestimate in that region
would also have to be cut. Therefore the whole region is unavailable
if the rule must protect all such cases. Even with perfect knowledge
of each target, every remaining case can improve by at most the
smaller of its positive error and 150. For a rule using only the gap,
any protected case with at least that gap blocks the action.

Optimistic mean improvement bounds below 800, using labels from
the entire development sample for this diagnostic only.

| Route | Gap alone | Gap and forecast | Without the ordering constraint |
|---|---:|---:|---:|
| SF19 available clocks | 2.63 | 13.16 | 129.89 |
| SF18 available clocks | 0.00 | 10.53 | 123.63 |
| SF19 hidden clocks | 2.63 | 7.89 | 129.89 |
| SF18 hidden clocks | 2.63 | 7.89 | 123.63 |

All four bounds using both signals are below 20. The last column
assumes completely unrealistic access to the true target. The
bounds concern only this sample and bounded monotone reductions.
They do not apply to a new predictor, another population, other
inputs or future individual outcomes. A cross-fitted rule has five
different calibration sets. This bound concerns one common rule
on the full sample, not the five separately fitted decisions.

## Verification

Frozen at `8badb874`. Main and separate clean export took 308
and 306 seconds. Identical receipts, evidence, models, reconstructed
[E303](../E303-beginner-evidence/calibration.json) calibration summary
and aggregate SHA-256
`163b037913aae04634e4f58efe7fe630cfb7dfa1ed8ece3be4a4fae0b848e9e9`.
Tiny synthetic panels exhaustively checked the permitted action
sets. The [replay](replay.ps1) runs guarded train preflight, tests
and reconstruction from the project root using the existing D017
snapshot. Keep local outputs under `research/runs/E308`.

All processes exited. Next investigate the separate SF18
depth-based peer calculation. No release changes or invitations.
