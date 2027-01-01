# E370 · Reconstruction and replay

This is an exposed development check. See [the decision rule](plan.md).
The two triples share a player. Their errors may be correlated. The
evaluation is retrospective and conditions on players who completed
six eligible games. There are only 57 participants below 800, short
of the required 75, regardless of numerical performance.

## What is reconstructed

* Use the pinned D001 and D002 training guard and E361's
  [admission](../E361-six-games/admission.mjs). Verify D017
  registration, the 13,290 games, all 15,505 accounts, compact
  first/last SF19 score signatures, membership, legal roots, score
  masks, protocols, matching parents and completed verification.
  Do not open the E361 prediction cache or any new test panel.
* [E361](../E361-six-games/analysis.md) supplies the direct-score
  procedure. Rebuild E315 inputs from both sides in games 1–3,
  then from the focal side only in games 4–6. Refit on 10,632
  early sides per rotation with the entire held-out group and
  opponents excluded. Require fold 4 to reproduce the original
  direct tree. Check all five refit proofs, the digest of all
  scores, and the complete serialized E361 aggregate against its
  paired runs before computing the H comparison.
* H is E321's raw plain triple predictor. Its archived model saw
  four of the five D017 folds. Applying that tree to all subjects
  would leak labels. Refit for each fold in order 4, 0, 1, 2, 3.
  Train on 1,772 D017 first triples in the original order excluding
  the held fold, followed by the same 412 training supplements.
  Keep E321's 240 rounds, depth four, no clocks, one row and one
  initial rating per training player. Both held triples use the
  same refitted tree. Require the exact frozen H tree digest in
  rotation 4. Stop on any mismatch. No replacement estimator.
* The supplements originate in the **August D022 training
  partition**, via [E317](../E317-beginner-intervals/panel.mjs).
  [E321](../E321-sf19-histories/panel.mjs) relabels the training
  samples `below` and `lower` as D024 fit, weight one. Verify this
  transformation against all 1,236 ordered fit games and both
  registration/replay pairs. Count 92 and 320 players respectively.
  The D024 July acquisition supplies no additional training players.
  Reject overlap with any D017 game, focal player or opponent.
* Recover the corresponding inputs from the hash-verified
  [E322 extraction](../E322-weighted-histories/inputs.mjs), matching
  E321 provenance, artifact hashes and fit score inventory.
  Check all three ratings, order and plain features against the
  reconstructed original 1,772 rows. On each supplement require
  all three game ratings to match, reconstruct the plain vector
  from its ordered archived single-game vectors and compare it to
  the archived vector. The paired E322 training archive also
  contains calibration rows and direct and out-of-fold predictions.
  The inherited reader validates their structure. None enter
  the H fit, predictions or comparison. E321's test run metadata
  is fingerprinted solely because E322's extraction locked it.
  No test observations, test results file, calibration game file
  or D024 score arrays are required. This reuses the verified
  extraction without re-extracting August games from source frames.
* Both methods share E315's 118 pre-tree inputs, including the
  earlier model features. H never consumes the E315 tree output.
  Compute the 118 means and ten spans in E321 feature order.
  E321's feature function also builds an unused tactical branch.
  Change both the placeholder name and values on every triple and
  require identical plain vectors. Check ordered names and all
  finite values. Targets only enter training for other folds.
  Games 4–6 never enter training. All six ratings are retained for
  alignment checks, with only the first used as the measured target.
* Resolve each held-out index exactly once. Bind separate digests
  for each rotation's training inputs, tree and held predictions,
  all H pairs and all joined rows. Pass
  `{general,fold,ratings,direct,h}` to `report` in original player
  order, with exactly six ratings, six direct scores and two H
  scores. Recheck the digest after reporting. Retain only aggregate
  outputs and hashes. The shared training folds and previously
  explored panel preclude a fresh generalization claim.

## Run after freezing the study

From the repository root in PowerShell, with the original pinned
`scratch/verify-d001-qJi4j5` (or explicitly set `E281_SOURCE`),
E297 prior cache and registered local frames available, run

```powershell
$study = 'research/experiments/E370-repeat-confirmation'
node --test --test-concurrency=1 "$study/loader.test.mjs" "$study/effects.test.mjs"
$revision = git rev-parse HEAD
& "$study/replay.ps1" -Revision $revision
```

Use the full frozen study revision for a later replay. Inherited
checks compare some parent records against local HEAD too, so keep
those parent files immutable. Each pass runs training preflight and
the synthetic suite in sequence with one logical CPU. Two separate
Git archives under `research/runs/E370` admit only ten compressed
Git artifacts, then copy E297's prior cache and frames locally.
Study code, plan, loader notes, both suites, runner and parent
fingerprints are locked. No downloads or engine searches.

E361 ran about 275 seconds per pass. Allow roughly 6–10 minutes per
E370 measurement on comparable hardware plus preflight and export
time. This is a projection, not a timing result. Set a 6 GiB Node
heap ceiling. Check elapsed time and cumulative projections after
the first 36 games of each block and after the first rotation of
each estimator. The first rotation is scaled to five. Reject any
projection or checked runtime reaching 45 minutes per measurement.
These are stage checks, not a watchdog for individual calls.
Reject aggregate output of 32 MiB or more.

Require identical receipts, result bytes and run records except
stage and command. Timing and peak memory are recorded separately.
Preserve any failed attempt for diagnosis. A changed procedure
requires a new freeze and two clean runs.
