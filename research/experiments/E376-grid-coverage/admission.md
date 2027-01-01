# E376 · Model provenance and independent replay

Use only the June development panel for [the grid study](plan.md).
The evaluation histories share no registered games or accounts with
the earlier B and H fitting cohorts. This excludes overlap by recorded
ID. It cannot detect alternate accounts or remove prior exploration of
the same June calibration players.

## Data path

1. Require D001 and D002 preflight and E336 guarded `train` access.
   Require E325's frozen feature extraction, receipt, D025 manifest,
   paired records, membership, selection, inventory and fit/calibration
   score hashes. Redisplay neither player data nor game records.
   Admit June features only. No D025 test game, raw score archive,
   engine search, download or new extraction enters this study.
2. Require paired train records for E315, E321, E325, E344, E357
   and E374 with exact code, model and aggregate bindings. Verify
   both compressed and uncompressed bytes for the eight admitted
   artifacts. Four are the original E374 inputs (E325 features,
   E321, E325 and E344 models). Add the E315 model, D025 hashed
   reservation roster, D017 development file and D024 fit file.
   The last two serve only to verify historical membership and
   exclusions. Metadata includes both D025 acquisition inventories
   because registration binds their hashes.
3. B is the arithmetic mean of three E315 direct forecasts. E315
   trained on both sides of D017 first triples in folds 0–3. Its
   offset using fold 4 is never applied. H is the E321 raw plain
   triple predictor, trained on D017 focal first triples in folds
   0–3 plus 412 prior D022 training histories stored as D024 fit.
   Ignore E321 calibration maps and tactical models. Verify D017
   first-triple membership and the shared score inventory. Verify
   D024's original fit role and bound training inventory. Neither
   model was trained by E325 or E344.
4. Check **all** six games and all opponents for every D017 group,
   including fold 4. Check all three games, focal players and
   opponents from D024 fit. Hash each game and account ID with
   E325's D025 prefix and reject any intersection with the entire
   signed reservation roster, including unscored people. Require
   13,290 + 1,236 earlier games and 15,505 + 1,648 earlier accounts.
   The E325 extraction and its replay bind the anonymous feature
   rows to that panel. They checked each game against the roster.
   This audit does not acquire or relink identities to feature rows.
5. The E325 archive retains ordered per-game vectors. Recompute
   each of the 38,286 direct forecasts and compare exactly in order.
   Recompute H from E321's 128 plain features on both June roles.
   Check the first 36 inputs of each role and all later inputs.
   Pass only `{B,H,y,sample}` to the fitting step, with 10,000 general
   participants, 76 below-800 supplements and 369 additional 800–999
   participants. The sample flag and first rating affect fitting only.
   Compute no E344 P for these fitting rows.
6. Recreate E344 B, H and P tables on the 2,317 held players. Pass
   their existing E374 target structure for scoring, along with
   E357 and E374 interval arrays in original order. Check every
   E357 and E374 aggregate against the published paired result
   digest before fitting. At inference only B and H route the new
   ranges. Keep P and spread exclusively for the historical controls.
   Verify immutable input digests before and after the grid study.

## Reproduction

Freeze the study and E374 records locally. From the repository root
with the pinned E281 source in `scratch/verify-d001-qJi4j5` (or
explicitly configured via `E281_SOURCE`), run

```powershell
$study = 'research/experiments/E376-grid-coverage'
node --test --test-concurrency=1 "$study/admission.test.mjs" "$study/grid.test.mjs"
& "$study/replay.ps1" -Revision (git rev-parse HEAD)
```

The script performs two sequential clean Git exports from the same
full revision, preflights each, restricts children to one logical
CPU and runs synthetic checks before each study. Older integrity
checks also compare frozen parents with local HEAD. Parent records
must remain unchanged. No engine workers, frame caches or network
are required. E357 alone took about 21 seconds per run. Allow
several minutes per E376 pass for the prior reproductions, model
checks and grid comparisons. Limit the Node heap to 6 GiB and
reject elapsed time at or above 30 minutes per measurement. This
is a completion check, not an external watchdog.

Keep outputs under 16 MiB per pass in the isolated
`research/runs/E376` paths. Check the compressed grid models after
round trip. Require byte-identical model, result and receipt files
between runs. Match the complete run records except stage, command
and duration. These include the prior model and range proofs, input
digests, roster counts, environment, code and aggregate hashes.
No per-player scores or identity records are retained as results.
Failures stop the comparison and must be documented before any
procedure change.
