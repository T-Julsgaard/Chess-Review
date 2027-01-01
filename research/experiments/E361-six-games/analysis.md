# E361 · Six-game analysis protocol

2027-01-01. See [collection and provenance](plan.md). This is
development on previously studied [D017](../../datasets/D017-longer-history/README.md)
players. It is not independent confirmation, a validation of game
performance, or a recommendation to collect users' histories.

## Frozen comparison

Use one observation per focal player. Retain all six chronological
games at one clock against six distinct opponents. Verify the approved
D001 D002 training permission, E297 roster, original frame locators,
complete six-game and two half memberships, frozen 20,000-node SF19
Lite protocols, both inventories and compressed and decoded hashes.
Require the original order and folds, exact game signatures, training
reference receipts, role and calibration hashes. Neither engine
searches nor a new backfill are part of this analysis.

Repeat [E315](../E315-moves-recognition/plan.md) clock-free features,
including time control, on both sides of games 1–3. Reproduce its
dense parity sample, using both the unabridged evidence path and
the E315 side path. Compute only focal features in games 4–6.
Include only the frozen E283 and E284 priors, public SF19 Moves
only values and original 118 E315 fields. D017 disjointness from
earlier fitting sources rests on E297's guarded exclusion roster.
No E321 history estimate, opponent score as a feature, account
rating, result, later game or fit on the second half is allowed.

Use the five original equal player folds, each with 443 focal
players, 300 general. In turn hold out every player and opponent
in one fold. Fit E282's deterministic E315 direct recipe on the
other 1,772 histories, both sides of games 1–3 in original game
and player order. Each of the 10,632 training rows uses that
side's pregame rating. Use the original 240 depth-four trees and
no clock traces. Require exact serialized tree equality when
excluding fold 4 with the direct tree in the paired E315 training
artifact. Never fit, evaluate or use the E315 guard offset.
Predict all six games of each held-out focal player using the
same fitted tree. Record fold, training input, feature, model and
prediction hashes, without preserving any game or player identities
in the aggregate. No model selection or fitted recalibration.

## Effects and denominators

The target throughout the primary comparison is the focal player's
unrounded recorded rating before game 1. Take arithmetic means of
the **raw** scores through each prefix of length 1–6, then apply the
E285 clipped 50-point grid only for the displayed comparison. Also
average games 4–6 separately. Apply this exact procedure to E315
direct, the E284 candidate and the shipped SF19 Moves only formula.
No rounding of individual games before averaging and no substitution
of unsupported scores. Any missing or nonfinite score stops the run.

* Primary contrast is direct first six versus first three, general
  draw, raw mean absolute error (MAE). Positive gain means the
  longer history has lower error. Report displayed effects separately.
* Compare the equally long last three with first three against the
  same target. Quantify change in the recorded rating at games 4
  and 6, bias, late-minus-early estimate changes and a secondary
  check with both triples scored against game 4's rating. This can
  expose drift or changed conditions but cannot identify its cause.
* Prefixes 1, 2, 4 and 5 are diagnostics against the first three.
  Report also the incremental gain of game 6 over the first five.
  No horizon is selected from these results.
* Report MAE, signed prediction minus target, errors of 300 or more
  in each direction and false sub-800 estimates among actual ratings
  at least 800. For paired changes count smaller, equal and larger
  absolute error, at least 100 points of extra error, cuts, cuts from
  already-low estimates, new false sub-800 classifications and repairs.
  The low check includes equality and compares both baseline and
  target on the grid for displayed safety. All error magnitudes
  still use the unrounded target.

The overall group contains only the 1,500 unstratified players. Also
show the general draw below 2000, general-only bands and the same
true starting bands including targeted supplements. Use below 800,
800–999, 1000–1399, 1400–1799, 1800–1999 and 2000–2499. Preserve
1800–2499 combined for the original E297 safety comparison. No pooled
prevalence across the enriched draw. One analysis row per player.
Report counts and support, including empty cells, and fold-level
directions in the general draw.

## Uncertainty and limits

Use E297's paired bootstrap of whole players for six versus three and
late versus early MAE gains on both scales for each method. Use
20,000 replicates, seed 297, central 97.5% interval, conditioning
on fitted predictions. Also report paired direct versus E284 and
shipped MAE gains at three and six games in the general sample.
Intervals are descriptive, unadjusted for the exploratory comparisons,
and do not account for training-set dependence among folds.

Apply E297's development screen to raw direct. Require 1,000 general
players, 75 starting below 800 including supplements, a general gain
of at least 10 with positive lower bound and no original band worse
by over five points. Also flag the two separate upper bands at that
margin. An undersized or absent required band leaves the conclusion
unresolved even with favorable point estimates. D017 has only 57
players below 800. Preserve any numerical failures. An average gain
cannot establish that extending histories protects an individual
already underestimated. Report safety failures separately.

## Reproduction

From the repository root, after committing the completed collection
inventory and archive alongside this analysis, use the full frozen
commit for both isolated exports. Set E281_SOURCE to the approved
snapshot if different from the default. Keep the existing E297 roster
and frame cache. The runner pins one CPU, repeats the test suite,
training preflight and guarded source admission, and compares stage
receipts, model and observation hashes and complete aggregate bytes.

```powershell
$study = 'research/experiments/E361-six-games'
node --test --test-concurrency=1 "$study/effects.test.mjs"
& "./$study/replay.ps1" -Revision $revision
```

Pilot the first 36 games of each half and first model fit. Expect
roughly 10–25 minutes per stage, limited to two hours. Keep each
stage under 32 MiB retained aggregates. The runner prints both output
paths under `research/runs/E361/`. Time and peak memory are stage
specific. Restart an interrupted analysis in fresh exports against
the same committed collection. Record any deviation before retrying.
No per-player scores or raw training rows enter the summary.
Keep the anonymous block predictions and ratings in ignored stage
files `scores.json.gz` for the E364 diagnostic only. Require byte
agreement in addition to the decoded proof. Publish only the hashes
and aggregate run results. The caches do not contain game moves,
account IDs or names and require the same training authorization.
