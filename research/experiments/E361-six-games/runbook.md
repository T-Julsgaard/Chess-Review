# E361 collection, recovery and replay

Run from the repository root in PowerShell. No internet access or downloads are required. Keep all uncommitted outputs local and never overwrite a failed or previously frozen inventory. This uses the approved historical source, the existing E297 exclusion roster and frame cache, E285's older verified source caches and the exact protocol-matched observation archives available through D026. If anything is missing or fails a hash check, stop. Do not silently drop sources or change settings.

## 1. Freeze

Commit the E361 protocol, collector, admission, analysis code and tests in this folder before any new searches. Preserve D017 unchanged. Use only a single E361 controller and allow it up to eight workers when other heavy jobs are idle. Leave 4 GiB free disk space. Keep the same Node installation, bundled engine files, study code and approved inputs across starts.

```powershell
$study = 'research/experiments/E361-six-games'
$env:E281_SOURCE = (Resolve-Path 'scratch/verify-d001-qJi4j5').Path
node --test --test-concurrency=1 "$study/*.test.mjs"
if ($LASTEXITCODE) { throw 'Synthetic tests failed' }
npm.cmd --prefix $env:E281_SOURCE run research:preflight -- D001 D002 --purpose collect
if ($LASTEXITCODE) { throw 'Collection preflight failed' }
node --max-old-space-size=6144 "$study/collect.mjs" run
if ($LASTEXITCODE) { throw 'Collector stopped' }
```

The run command verifies D017 and the earlier search inventories and runs the 24-game pilot before scaling. Use `pilot` instead of `run` to stop after the pilot. The next `resume` call reuses it. The initial source admission and archive scan can take minutes before worker launch. Status estimates cover remaining search only, excluding final proof and replay time. Each launch leaves a session with the receipt, dependency binding, command, machine and revision under `research/runs/E361/search`. Session times describe the current process. The cumulative counters include completed games from earlier processes.

## 2. Interrupt safely

In a second PowerShell session from the repository root:

```powershell
$study = 'research/experiments/E361-six-games'
node "$study/collect.mjs" status
node "$study/collect.mjs" pause
node "$study/collect.mjs" status
```

Wait until `active` is false before shutdown. Pausing creates a durable flag, stops dispatch and lets current games finish. Earlier admission operations finish at their next checkpoint. Status probes the local controller lock, independently of saved status. A sudden shutdown can lose unfinished games. Completed game archives are reused after validation. If a final verification is interrupted, rerun `verify` instead of starting new jobs. Pause and status do not open game data.

```powershell
$study = 'research/experiments/E361-six-games'
$env:E281_SOURCE = (Resolve-Path 'scratch/verify-d001-qJi4j5').Path
npm.cmd --prefix $env:E281_SOURCE run research:preflight -- D001 D002 --purpose collect
if ($LASTEXITCODE) { throw 'Collection preflight failed' }
node --max-old-space-size=6144 "$study/collect.mjs" resume
if ($LASTEXITCODE) { throw 'Resume failed' }
```

A matching `binding.json` is required. Each checkpoint binds protocol, collector, ordered game and full evidence ancestry. A checksum, identity, raw UCI, legal move, mask, signature, elapsed-counter or restriction mismatch stops collection. A valid paused game may contain a shared search started by another worker. Hits are counted by the cache, not by whether the checkpoint also holds raw output. Incomplete writes cannot replace a completed checkpoint. Do not remove the search folder or launch another controller to bypass a failure.

## 3. Verify and seal observations

Only proceed after status shows a sealed inventory. Repeat collection admission, all cache and checkpoint checks, full legality and exact score validation, pilot projection and byte-identical compact reconstruction in a separate process. This action never launches Stockfish.

```powershell
npm.cmd --prefix $env:E281_SOURCE run research:preflight -- D001 D002 --purpose collect
if ($LASTEXITCODE) { throw 'Verification preflight failed' }
node --max-old-space-size=6144 "$study/collect.mjs" verify
if ($LASTEXITCODE) { throw 'Verification failed' }
node "$study/collect.mjs" status
```

Require phase `verified`, 6,645 completed and verified games, no active workers and matching binding, inventory, checksum inventory and compact-file hashes. Commit only the three new evidence files `last3-scores.json`, `last3-nodes19.json.gz` and `last3-verification.json` from E361. Preserve the ignored raw checkpoints, pilot, receipt-bearing sessions, `binding.json` and `checks.json` for local verification. Do not edit the earlier D017 score files. No fresh search in a clean export is needed.

## 4. Analyze from that committed revision

```powershell
$revision = git rev-parse HEAD
& "./$study/replay.ps1" -Revision $revision
```

The launcher runs D001 D002 train preflight, synthetic tests and two sequential one-CPU analyses in separate clean source exports. It verifies the source inputs, the two ordered score arrays and the local verification attestation. The clean analyses trust the committed compact observations and attestation, and recheck all legal choices, signatures, masks, repeated-query consistency, splits and folds. The previous step is the only one that requires all raw proof files from the collection. A compact archive alone cannot independently regenerate the UCI logs or establish that a score was objectively best. Check result and run hashes before retaining aggregate evidence. Do not publish player-level observations.
