# E403 · Would smaller changes rescue the matched comparison?

2027-01-01. Development only. [E402](../E402-matched-order/RESULT.md)
missed its primary ordering and safety tests. Do not select or refit
a different model. Distinguish overshooting from choosing the wrong
people and test whether a smaller cut can retain the beginner gains.

## Reproduce the original choices

Use E402 admission and the same D025 June fit histories, with D001
D002 training permission on the verified E281 source. Reconstruct
the frozen five folds, features and forecasts. Require the exact
E402 aggregate, fit proofs, prediction digests and receipts, and
verify a separate held reconstruction before measurement. Retain
only aggregates. No new searches or additional game data.

Keep the six game-three rating groups and the 10,000 general
players, with the two targeted groups separate. B is the mean of
three E315 predictions. H is the E321 plain forecast. D rounds to
the 50 grid clipped to 0–5000. Error always compares with the
unrounded third pregame rating. Use the same E402 eligibility
D(H) < D(B), and the primary rich ranking only. This is a failure
diagnosis, not a feature selection or promotion test.

## Actual and optimistic smaller cuts

* Keep the matched rule's selected people. Compare the original
  change to H against max(H, B−50), a raw reduction up to one step.
  Keep all other players at B. Tabulate raw and displayed gains,
  worse outcomes, increases of 100 or more in absolute error, further
  cuts of estimates at or below target, and reduced rounded-account
  ties. Distinguish selected cases where D(B)−D(H) is at most 100
  from larger moves. A visible change has a minimum size of 50.
* With hindsight let every selected player pick their own ideal
  score anywhere from H through B, including no change. Project
  y into the interval for raw error, D(y) for grid error. Compare
  the best possible gain with half of each positive H gain in each
  beginner group from E402. A miss rules out changing only amounts.
* Remove the choice of people but preserve the eligible population.
  For each beginner group separately, sort ideal positive benefits
  and find the smallest number of people needed to meet that
  group's goal, permitting oracle selection. Also report the best
  possible gain with the original number of selected people in
  the band. Ignore joint feasibility. Repeat raw and displayed.
* Finally, replace the original calibration cutoff by an independent
  hindsight threshold per held fold and D(B) cell. Permit only
  strict prefixes ordered by increasing rich score, keeping ties
  together. Rank only eligible general people. The first person
  protected under E402 (B ≤ y or D(B) ≤ D(y)) blocks that entire
  tied block and everyone after. Measure optimistic per-person
  benefits in the remaining prefix, even allowing zero changes.
  This upper bound assumes every admitted prefix must itself avoid
  protected people. It does not cover arbitrary second-stage selectors
  within an unsafe prefix. Ignore supplemental safety constraints and
  minimum support to favor the bound. Verify against direct comparisons.

If the smaller action fails any required scale or safety check,
retain B as the research control. No proposal for the live extension.

## Verification

~~~powershell
$d = 'research/experiments/E403-cut-capacity'
node --test "$d/study.test.mjs"
& "$d/replay.ps1" -Revision (git rev-parse HEAD)
~~~

Run two sequential clean exports, one logical CPU and 6 GiB Node
heap. Expected 1–3 minutes per export, 15 minutes each maximum.
Stop the command and rerun both at the same frozen revision to
resume. Require identical scientific records, hashes and receipts.
Retain aggregate evidence under 8 MiB.
