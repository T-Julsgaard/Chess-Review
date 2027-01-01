# From the repository root. Read only the D025 test partition and its
# registration metadata. Keep the verified E281 snapshot and Git object DB.
param([Parameter(Mandatory=$true)][ValidatePattern('^[0-9a-f]{40}$')][string]$Revision)
$ErrorActionPreference = 'Stop'
$study = 'research/experiments/E343-deeper-awards'
$oldSource = $env:E281_SOURCE
$env:E281_SOURCE = if ($oldSource) { (Resolve-Path $oldSource).Path } else { (Resolve-Path 'scratch/verify-d001-qJi4j5').Path }
$run = Join-Path $PWD.Path ('research/runs/E343/' + [guid]::NewGuid().ToString('N'))
$paths = @('lib/game-statistics.js','research/experiments/E323-brilliant-evasions','research/experiments/E327-brilliant-offers','research/experiments/E330-peer-quality','research/experiments/E325-population-histories','research/experiments/E322-weighted-histories','research/experiments/E324-peer-visibility','research/experiments/E321-sf19-histories','research/datasets/D025-population-histories','research/datasets/D016-protected-history','research/experiments/E295-recovery','research/datasets/D015-recovery','research/experiments/E294-decisive-mistakes','research/datasets/D014-beginner-triplets','research/experiments/E293-strength-performance','package.json','research/experiments/E292-peer-confirmation','research/datasets/D013-repeat-players','research/experiments/E290-beginner-peers','research/experiments/E291-error-direction','research/datasets/D012-peer-confirmation','research/experiments/E289-beginner-validation','research/datasets/D011-beginner-peers','research/experiments/E288-performance-tails','research/datasets/D009-beginner-validation','research/datasets/D008-performance-tails','research/experiments/E287-decision-evidence','research/datasets/D007-decision-evidence','research/experiments/E285-engine-performance','lib/variant.js','research/experiments/E284-high-ratings','lib/chess.js','lib/public-scoring.js','lib/calibrated-review.js',
  'data/calibration.json','engine/stockfish-19-lite-single.js','engine/stockfish-19-lite-single.wasm',
  'engine/stockfish-nnue.js','engine/stockfish-nnue.wasm','tools/calibration/core.mjs',
  'tools/calibration/io.mjs','tools/calibration/engine.mjs','tools/calibration/engine-host.cjs',
  'tools/calibration/fit-rating.mjs','tools/calibration/fit-huber.mjs','research/data-policy.mjs',
  'research/d001-format.mjs','research/fresh-format.mjs','research/datasets/D003-paired-prefix/manifest.json',
  'research/datasets/D004-rating-prefix','research/datasets/D005-performance-review',
  'research/experiments/E283-performance-review','research/datasets/D006-high-ratings',
  'research/experiments/E282-rating-models','research/experiments/E008-human-quality-curves/code/queries.mjs',
  'research/experiments/E281-paired-accuracy/panel.mjs','research/experiments/E281-paired-accuracy/collect.mjs',$study)
try {
  $paths += @('research/experiments/E304-under-800','research/experiments/E303-beginner-evidence','research/datasets/D020-under-800','research/experiments/E299-independent-ranks','research/experiments/E302-zero-opportunity','research/datasets/D019-beginner-evidence','research/experiments/E298-performance-loss','research/datasets/D018-independent-ranks','research/datasets/D010-beginner-training','research/datasets/D017-longer-history','research/experiments/E296-protect-strength','research/experiments/E297-longer-history')
  $paths += @('research/experiments/E315-moves-recognition','research/experiments/E314-fresh-800','research/experiments/E311-sf19-peers')
  $paths += @('research/experiments/E312-gradual-peers','research/experiments/E313-narrow-peers','analysis.js')
  $paths += @('research/datasets/D021-fresh-800','research/datasets/D022-beginner-intervals','research/experiments/E316-rating-spread')
  $paths += @('research/experiments/E317-beginner-intervals')
  $paths += @('research/experiments/E318-sf19-bands','research/datasets/D023-sf19-bands','research/datasets/D024-history-calibration')
  $paths += @('research/experiments/E332-fresh-brilliant-offers',
    'research/experiments/E333-fresh-verification',
    'research/experiments/E334-fresh-brilliant-labels',
    'research/experiments/E329-brilliant-depth/metrics.mjs',
    'research/experiments/E331-verification-cost/metrics.mjs',
    'research/experiments/E328-real-brilliant-labels/local.mjs',
    'research/experiments/E328-real-brilliant-labels/summary.mjs',
    'research/experiments/E328-real-brilliant-labels/review.mjs',
    'research/experiments/E328-real-brilliant-labels/controls.test.mjs',
    'research/experiments/E326-brilliant-verification/engine.mjs',
    'research/experiments/E326-brilliant-verification/cases.mjs',
    'research/experiments/E326-brilliant-verification/review.mjs',
    'ATTRIBUTIONS.md','data/book.json','package-lock.json','tests/helpers/app.mjs',
    'browser-compat.js','flags.js','chesscom.js','gamecache.js','lichess.js','move-grades.js',
    'lib/*.js','lib/*.mjs','engine/uci.js','engine/progress.js')
  $ref = git rev-parse --verify "$($Revision)^{commit}"
  if ($LASTEXITCODE -or $ref -cne $Revision) { throw 'Expected a full committed revision' }
  Write-Output $run
  foreach ($stage in 'main','replay') {
    npm.cmd --prefix $env:E281_SOURCE run research:preflight -- D001 D002 --purpose test | Select-String 'passed|purpose|artifactCount'
    if ($LASTEXITCODE) { throw 'Preflight failed' }
    $export = Join-Path $run $stage
    New-Item -ItemType Directory -Path $export -Force | Out-Null
    git archive --format=tar -o "$export.tar" $ref -- $paths
    if ($LASTEXITCODE) { throw 'Archive failed' }
    tar.exe -xf "$export.tar" -C $export
    if ($LASTEXITCODE) { throw 'Extraction failed' }
    New-Item -ItemType Directory -Path "$export/research/runs/E297" -Force | Out-Null
    Copy-Item -LiteralPath 'research/runs/E297/prior.json.gz' -Destination "$export/research/runs/E297/prior.json.gz"
    New-Item -ItemType Directory -Path "$export/research/runs/E325" -Force | Out-Null
    Copy-Item -LiteralPath 'research/runs/E325/frames' -Destination "$export/research/runs/E325/frames" -Recurse
    Push-Location $export
    try {
      node --test --test-concurrency=1 "research/experiments/E333-fresh-verification/metrics.test.mjs" "research/experiments/E334-fresh-brilliant-labels/controls.test.mjs" "$study/controls.test.mjs"
      if ($LASTEXITCODE) { throw 'Synthetic tests failed' }
      node --max-old-space-size=6144 "$study/study.mjs" $stage $Revision
      if ($LASTEXITCODE) { throw 'Study failed' }
      $out = @(Get-ChildItem -LiteralPath 'research/runs/E343' -Directory)
      if ($out.Count -ne 1) { throw 'Expected exactly one run' }
      $sha = (Get-FileHash -LiteralPath (Join-Path $out[0].FullName 'results.json')).Hash
      $sha += (Get-FileHash -LiteralPath (Join-Path $out[0].FullName 'observations.json.gz')).Hash
      $sha += (Get-FileHash -LiteralPath (Join-Path $out[0].FullName 'code.json')).Hash
      $sha += (Get-FileHash -LiteralPath (Join-Path $out[0].FullName 'receipt.json')).Hash
      if ($stage -eq 'main') { $expected = $sha }
      elseif ($sha -ne $expected) { throw 'Aggregate replay mismatch' }
      Write-Output $out[0].FullName
    } finally { Pop-Location }
  }
  Write-Output "Aggregate, observation and dependency hashes match"
} finally { $env:E281_SOURCE = $oldSource }
