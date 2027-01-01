# From the repository root. Run the entire pair or stop after registration.
param(
  [Parameter(Mandatory=$true)][ValidatePattern('^[0-9a-f]{40}$')][string]$Revision,
  [ValidateSet('All','Register','Continue','Pause')][string]$Mode='All',
  [ValidatePattern('^[0-9a-f]{16}$')][string]$RunId
)
$ErrorActionPreference = 'Stop'
$study = 'research/experiments/E351-july-awards'
if (-not $RunId) {
  if ($Mode -in 'Continue','Pause') { throw 'Supply the existing RunId' }
  $RunId = [guid]::NewGuid().ToString('N').Substring(0,16)
}
$run = Join-Path $PWD.Path "research/runs/E351/$RunId"
Write-Output "E351 RunId $RunId"
$ref = git rev-parse --verify "$($Revision)^{commit}"
if ($LASTEXITCODE -or $ref -cne $Revision) { throw 'Expected a full committed revision' }
if ($Mode -in 'All','Register') {
  New-Item -ItemType Directory -Path $run | Out-Null
  Set-Content -LiteralPath "$run/revision.txt" -Value $ref -Encoding ascii
}
if ((Get-Content -LiteralPath "$run/revision.txt") -cne $ref) { throw 'Run revision mismatch' }
if ($Mode -eq 'Pause') {
  Set-Content -LiteralPath "$run/state.txt" -Value 'pause' -Encoding ascii
  Write-Output 'Pause requested. Wait for the worker process to exit before continuing.'
  return
}
$oldSource = $env:E281_SOURCE
$env:E281_SOURCE = if ($oldSource) { (Resolve-Path $oldSource).Path } else { (Resolve-Path 'scratch/verify-d001-qJi4j5').Path }
$lock = [IO.File]::Open((Join-Path $PWD.Path 'research/runs/E351/active.lock'),'OpenOrCreate','ReadWrite','None')
try {
  Set-Content -LiteralPath "$run/state.txt" -Value 'run' -Encoding ascii
  $paths = @('research/experiments/E335-peer-confirmation','research/datasets/D026-fresh-confirmation',
    'engine/stockfish-19-lite-single.js','engine/stockfish-19-lite-single.wasm',
    'engine/stockfish-nnue.js','engine/stockfish-nnue.wasm','package.json','analysis.js','lib/chess.js','lib/variant.js','lib/public-scoring.js',
    'lib/calibrated-review.js','data/calibration.json','tools/calibration/core.mjs','tools/calibration/io.mjs',
    'tools/calibration/engine.mjs','tools/calibration/engine-host.cjs','tools/calibration/fit-rating.mjs',
    'tools/calibration/fit-huber.mjs','research/data-policy.mjs','research/d001-format.mjs',
    'research/fresh-format.mjs','research/experiments/E008-human-quality-curves/code/queries.mjs',$study)
  $paths += @('research/experiments/E281-paired-accuracy','research/experiments/E282-rating-models',
    'research/experiments/E283-performance-review','research/experiments/E284-high-ratings',
    'research/experiments/E285-engine-performance','research/experiments/E287-decision-evidence',
    'research/experiments/E288-performance-tails','research/experiments/E289-beginner-validation',
    'research/experiments/E290-beginner-peers','research/experiments/E291-error-direction',
    'research/experiments/E292-peer-confirmation','research/experiments/E293-strength-performance',
    'research/experiments/E294-decisive-mistakes','research/experiments/E295-recovery',
    'research/experiments/E296-protect-strength','research/experiments/E297-longer-history',
    'research/experiments/E298-performance-loss','research/experiments/E299-independent-ranks',
    'research/experiments/E302-zero-opportunity','research/experiments/E303-beginner-evidence',
    'research/experiments/E304-under-800','research/experiments/E311-sf19-peers',
    'research/experiments/E312-gradual-peers','research/experiments/E313-narrow-peers',
    'research/experiments/E314-fresh-800','research/experiments/E315-moves-recognition',
    'research/experiments/E316-rating-spread','research/experiments/E317-beginner-intervals',
    'research/experiments/E318-sf19-bands','research/experiments/E321-sf19-histories',
    'research/experiments/E322-weighted-histories','research/experiments/E325-population-histories')
  $paths += @('research/datasets/D003-paired-prefix/manifest.json','research/datasets/D004-rating-prefix',
    'research/datasets/D005-performance-review','research/datasets/D006-high-ratings',
    'research/datasets/D007-decision-evidence','research/datasets/D008-performance-tails',
    'research/datasets/D009-beginner-validation','research/datasets/D010-beginner-training',
    'research/datasets/D011-beginner-peers','research/datasets/D012-peer-confirmation',
    'research/datasets/D013-repeat-players','research/datasets/D014-beginner-triplets',
    'research/datasets/D015-recovery','research/datasets/D016-protected-history',
    'research/datasets/D017-longer-history','research/datasets/D018-independent-ranks',
    'research/datasets/D019-beginner-evidence','research/datasets/D020-under-800',
    'research/datasets/D021-fresh-800','research/datasets/D022-beginner-intervals',
    'research/datasets/D023-sf19-bands','research/datasets/D024-history-calibration',
    'research/datasets/D025-population-histories')
  $paths += @('research/experiments/E323-brilliant-evasions','research/experiments/E326-brilliant-verification',
    'research/experiments/E327-brilliant-offers','research/experiments/E328-real-brilliant-labels',
    'research/experiments/E329-brilliant-depth','research/experiments/E331-verification-cost',
    'research/experiments/E332-fresh-brilliant-offers','research/experiments/E333-fresh-verification',
    'research/experiments/E334-fresh-brilliant-labels','research/experiments/E343-deeper-awards',
    'ATTRIBUTIONS.md','data/book.json','package-lock.json','tests/helpers/app.mjs','browser-compat.js',
    'flags.js','chesscom.js','gamecache.js','lichess.js','move-grades.js','lib','engine/uci.js','engine/progress.js')
  $tree = git ls-tree -r --name-only $ref -- $paths
  if ($LASTEXITCODE) { throw 'Cannot enumerate committed inputs' }
  $files = @(foreach ($path in $tree) {
    if ($path -match '/E335-[^/]+/(test|results|report|RESULT)') { continue }
    if ($path -like "$study/*" -and $path -match '\.json') { continue }
    if ($path -notmatch '\.gz$' -or
      $path -match '/D017-[^/]+/development\.json\.gz$' -or
      $path -match '/D0(18|19|20|21)-[^/]+/test\.json\.gz$' -or
      $path -match '/D022-[^/]+/(train|calibration|test)\.json\.gz$' -or
      $path -match '/D023-[^/]+/(fit|cal|test)\.json\.gz$' -or
      $path -match '/D02[456]-[^/]+/roster\.json\.gz$' -or
      $path -match '/D026-[^/]+/test(-nodes19)?\.json\.gz$' -or
      $path -match '/E(329|333)-[^/]+/deeper\.json\.gz$' -or
      $path -match '/E331-[^/]+/million\.json\.gz$' -or
      $path -match '/E343-[^/]+/observations\.json\.gz$') { $path }
  })
  if ($Mode -ne 'Continue') {
    foreach ($stage in 'main','replay') {
      npm.cmd --prefix $env:E281_SOURCE run research:preflight -- D001 D002 --purpose test | Select-String 'passed|purpose|artifactCount'
      if ($LASTEXITCODE) { throw 'Preflight failed' }
      $export = Join-Path $run $stage
      New-Item -ItemType Directory -Path $export | Out-Null
      for ($i=0; $i -lt $files.Count; $i+=120) {
        $batch = $files[$i..([Math]::Min($i+119,$files.Count-1))]
        git archive --format=tar -o "$export.tar" $ref -- $batch
        if ($LASTEXITCODE) { throw 'Archive failed' }
        tar.exe -xf "$export.tar" -C $export
        if ($LASTEXITCODE) { throw 'Extraction failed' }
      }
      New-Item -ItemType Directory -Path "$export/research/runs/E297" -Force | Out-Null
      Copy-Item -LiteralPath 'research/runs/E297/prior.json.gz' -Destination "$export/research/runs/E297/prior.json.gz"
      $cache = "$export/research/runs/E335/frames"
      New-Item -ItemType Directory -Path $cache -Force | Out-Null
      Get-ChildItem -LiteralPath 'research/runs/E335/frames' -File -Filter '2026-07-*.zst' |
        Copy-Item -Destination $cache
      Push-Location $export
      try {
        node --test --test-concurrency=1 "$study/controls.test.mjs"
        if ($LASTEXITCODE) { throw 'Synthetic tests failed' }
        node --max-old-space-size=6144 "$study/study.mjs" register $stage $ref
        if ($LASTEXITCODE) { throw 'Registration failed' }
      } finally { Pop-Location }
    }
  }
  $a = "$run/main/research/runs/E351/main"
  $b = "$run/replay/research/runs/E351/replay"
  foreach ($file in 'code.json','registration.json','receipt.json','cases.json.gz') {
    if ((Get-FileHash -LiteralPath "$a/$file").Hash -ne (Get-FileHash -LiteralPath "$b/$file").Hash) {
      throw "Registration mismatch in $file"
    }
  }
  $expected = (Get-FileHash -LiteralPath "$a/registration.json").Hash.ToLowerInvariant()
  node "$run/main/$study/audit.mjs" register $ref $expected $a $b
  if ($LASTEXITCODE) { throw 'Registration integrity check failed' }
  Write-Output "Registration matched $expected"
  if ($Mode -eq 'Register') { return }
  foreach ($stage in 'main','replay') {
    npm.cmd --prefix $env:E281_SOURCE run research:preflight -- D001 D002 --purpose test | Select-String 'passed|purpose|artifactCount'
    if ($LASTEXITCODE) { throw 'Preflight failed' }
    Push-Location (Join-Path $run $stage)
    try {
      if (-not (Test-Path -LiteralPath "research/runs/E351/$stage/run.json")) {
        node --max-old-space-size=6144 "$study/study.mjs" run $stage $ref $expected
        if ($LASTEXITCODE) { throw 'Study paused or failed. Check output before continuing.' }
      }
    } finally { Pop-Location }
  }
  foreach ($file in 'cost.json','results.json','deeper.json.gz','observations.json.gz') {
    $sha = (Get-FileHash -LiteralPath "$a/$file").Hash
    if ($sha -ne (Get-FileHash -LiteralPath "$b/$file").Hash) { throw "Replay mismatch in $file" }
    Write-Output "$file $sha"
  }
  node "$run/main/$study/audit.mjs" run $ref $expected $a $b
  if ($LASTEXITCODE) { throw 'Replay integrity check failed' }
  Write-Output $a
  Write-Output $b
} finally {
  $lock.Dispose()
  $env:E281_SOURCE = $oldSource
}
