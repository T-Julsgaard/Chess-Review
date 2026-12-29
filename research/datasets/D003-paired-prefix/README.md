# D003 · Player-disjoint second sample of D002 archive frames

2026-12-29. A derived view of the three already registered June–August 2026
CC0 standard exports from [Lichess](https://database.lichess.org/).
No new sources, transfers or modifications to the original registries.
D003 is not an alias for the original 900 games. The admitted inputs
remain D001 and D002. The maintained guard verifies their source permissions,
archives and normalized histories before the view is derived. Use the
E281 panel entry point for this view. Do not feed D003 to the old registry.

Run `npm run research:preflight -- D001 D002 --purpose inspect` in the
original data snapshot. Run `node research/experiments/E281-paired-accuracy/panel.mjs`
from this checkout with E281_SOURCE pointing to that snapshot.
Recreate it if necessary by exporting the revision in manifest.json with
`git archive` for package.json, research, lib/chess.js and tools/calibration.
Extract the archive into an empty directory. No source patches are needed.
Use Node 24 or later with Zstandard support. The guarded reader compares
parser and policy files with their Git objects, reads only verified inputs,
reconstructs the games, and checks all frozen counts, hashes and locators.

All normalized records and per-game archive paths, offsets, lengths, checksums,
player identities, moves and split IDs are reconstructed in memory. Ordering,
selection salts and deterministic rejection rules are the original
selectCohort implementation, with both prior datasets excluded and 600
eligible games per month. The D001-overlap counter in that function now
includes both exclusion lists. Source record, URLs, ranges, acquisition
commands and prior exposures are in the D002 record. The raw frames were
previously processed for selection, not kept secret. New game IDs and players
are disjoint from both registered cohorts. Unknown external exposure,
provisional ratings and the convenience sample limit generalization.

The manifest binds the combined inputs and generated view. The admission
receipt covers the original approved-source checks. The observation inventory
separately binds all derived engine records to this manifest and any reused
queries. No direct file reads of real game content outside those guards.

## Exposure

- 2026-12-29 E281. D001/D002 IDs used for exclusions. All D003 records
  parsed for eligibility and assigned before analysis. No manual examples
  or outcome summaries. Reserve 600 games for one terminal assessment.
  No role permits subsequent confirmation after its assessment.
- 2026-12-29 E281 completed. Frozen selection 59651aa9 and raw evidence
  7abac537 preceded the only test assessment d52d9fcb. Refit on training
  only. Validation and reserved results opened together. Archive replay
  reproduced the result exactly. The 600 reserved games are consumed and
  cannot confirm any revised candidate. All earlier exclusions remain.
