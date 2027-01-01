# E372 · Reopening a review with unfinished or mismatched verification

2027-01-01. Synthetic research only. Follow [E368](../E368-browser-identity/RESULT.md). Its isolated Chrome harness demonstrated live verification crossing builds. Here the question is what happens on two subsequent opens, especially when an archived extra bypasses the worker entirely. No game inputs, fitted data, engines, network, UI or real storage. No production changes.

## Existing protections and boundary

- [Restore](../../../analysis.js#L8835) checks the position count, scores, rating protocol, PGN and settings. The [root check](../../../lib/calibrated-review.js) requires consistent primary builds. The [assignment](../../../analysis.js#L9884) nevertheless takes an active build from a separate header. Nested annotation searches are restored with the roots.
- [Classification](../../../analysis.js#L1328) selects extra lines by context key. [The scheduler](../../../analysis.js#L6510) can skip a matching key/count before creating a worker. An untrustworthy extra that suppresses the initial request cannot be fixed by better worker startup alone. A legal pair with a different winner or a winning alternative can legitimately produce no award.
- [Saving](../../../analysis.js#L8951) records a plain list of awards and the full roots. [The primary batch](../../../analysis.js#L9742) can finish before optional verification. [The library helper](../../../lib/brilliant-moves.js) treats even an empty array as recorded. [Older missing arrays](../../../analysis.js#L9279) are classified with the current workspace's settings. Test the direct backfill helper separately.

## Isolation and controls

Bind application and prior research sources to 8516dcda4d1a80cb2741f0ae787b0abc15a24319. The [assembler](source.mjs) uses E366's code extracts and E367's pinned worker and virtual event loop. Reuse E367's invented eight-ply setup position, synthetic calibration tags and generated scores. Four separate white rook offers trigger automatic requests at roots 0, 2, 4 and 6. The supplied valid primary evaluations are artificial. Numerical outputs including nulls are invariants, not a test of chess ability or model quality.

Use the actual saveToLibrary snapshot constructor, application restore checks and assignments, classifier, numerical derivation, UCI parser, targeted scheduler, annotation receiver, savedBrilliants helper and summary functions. Stub rendering, game identifiers, ancillary metadata and I/O. Capture the save boundary in memory before physical persistence, JSON round-trip the fixture, and remove all observer-only pending metadata. Simulate worker replies with legal two-line depth-16 evidence from the original history. Verify Hash 16, Threads 1, Skill 20 and MultiPV2 in the scripted worker path. No real search occurs. Use one fresh VM for each pass. No random seed.

Run every case in [the frozen order](run.mjs) across three arms.

1. Stock restore and worker.
2. Same restore with E367's pinned worker only.
3. [Validated reuse](policy.mjs) plus E367's pinned worker. After the stock admission gate accepts the primary, derive the active build from consistent root tags. At both the main one-line classifier and scheduler cache check, require the exact context key, count, matching verification build and declared major, a legal distinct top and alternative, agreeing exact ranks and depth, valid scores and coherent top result. Treat an untagged legacy extra as unresolved. Keep eligible completed negative results.

The third arm creates a detached in-memory record of validated annotation updates and a pending list bound to the exact original serialized snapshot. Reopen from a fresh clone with only matching updates, recompute pending status and awards independently, and leave historical scores, historical annotations and the original library record untouched. The projected catalog distinguishes outstanding work from a completed empty list. Capture all attempted saves for audit. This tests a proposed boundary at the save callback. It does not implement a production database migration, conflict handling or new UI.

## Cases and gates

Use 20 scripted snapshots. Controls include honest 19, honest 18, all negative via winning alternatives, and a valid different winner on root 0. Require zero starts on both validated opens. Test legacy missing provenance, wrong build under an otherwise matching key, wrong reported major, an opposite-build header with opposite-build lines, a contradictory header alone, and a missing header. Separately test a missing response inside a matching wrapper, a one-line response, mixed depths and a stale key. Distinguish no checks yet from only two completed checks. In three further interrupted snapshots, stop during recovery, report the wrong worker name or fail to start the preferred worker. Use a final mixed-primary negative control that must fail restoration in all arms. Do not start automatic rescoring on a rejected archive.

The first open uses the specified transport. The second uses a healthy one. The validated arm must request only affected roots on their original scoring build, with no request for a sufficient negative. On cancellation after the first recovered root, require only root 6 on reopen. A wrong or unavailable worker must leave both outstanding roots pending until the next open. Assert exact initial and final award sets, exact request order, recovery status, no numerical changes, untouched historical input, no worker leaks, no contradictory verification publication and no extra starts on settled records. Report discrepancies in stock and pinned-only arms rather than presupposing those traces.

Separately remove the award list from a copy of the honest 19 record. Ask the original savedBrilliants helper to read that record under an active 18 workspace set to depth 20, and check how needsBrilliants interprets the returned array. This models the classifier and the array test only, without invoking storage writes or the full asynchronous backfill loop.

## Reproduction

Pre-freeze tests compile source, serialize one empty-queue-input fixture, and test the pure policy and snapshot binding only. The decisive comparison requires an explicit full frozen HEAD and a single logical CPU. No files are written by the runner. Run twice for deterministic replay and compare the complete digest and compact output. Optional --trace returns all synthetic request and save evidence. Expect a few seconds per run.

~~~powershell
(Get-Process -Id $PID).ProcessorAffinity = 4
$dir = 'research/experiments/E372-saved-verification'
$rev = git rev-parse HEAD
node --test --test-timeout=15000 --test-concurrency=1 "$dir/*.test.mjs"
$a = node "$dir/run.mjs" $rev
if ($LASTEXITCODE) { throw 'E372 failed' }
$b = node "$dir/run.mjs" $rev
if ($LASTEXITCODE -or (Compare-Object $a $b -SyncWindow 0)) { throw 'E372 replay mismatch' }
$a | ConvertFrom-Json | Select-Object digest,backfill,archived
$a | ConvertFrom-Json | Select-Object -ExpandProperty rows | Format-Table
~~~

The policy checks only the first move of each exact line for legality. It does not replay later principal variation moves or independently verify that the scores respect rank order. Build tags and reported major names cannot authenticate engine binaries or networks. The overlay binds content for replay without claiming authenticity, and untagged records can require more work. This does not measure frequency, tactical quality, hardware delay, browser persistence, changes to other game tabs, import throughput, real UI presentation or general multiline panel behavior.
