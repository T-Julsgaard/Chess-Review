# From the repository root. Build each replay in a fresh committed export.
param([ValidateSet('train','holdout','test')][string]$Task='train')
$ErrorActionPreference = 'Stop'
$study = 'research/experiments/E336-direction-risk'
$export = Join-Path $PWD.Path ('research/runs/E336/export-' + [guid]::NewGuid().ToString('N'))
$oldSource = $env:E281_SOURCE
$env:E281_SOURCE = if ($oldSource) { (Resolve-Path $oldSource).Path } else { (Resolve-Path 'scratch/verify-d001-qJi4j5').Path }
try {
  $purpose = if ($Task -eq 'train') { 'train' } else { 'test' }
  npm.cmd --prefix $env:E281_SOURCE run research:preflight -- D001 D002 --purpose $purpose | Select-String 'passed|purpose|artifactCount'
  if ($LASTEXITCODE) { throw 'Preflight failed' }
  $ref = git rev-parse HEAD
  if ($LASTEXITCODE) { throw 'Missing repository' }
  if ($Task -ne 'train') {
    # Fail before exporting any July files if the two June runs or coefficients disagree.
    node --input-type=module -e "import {lockedFit} from './$study/inputs.mjs'; import {permission} from './research/experiments/E284-high-ratings/source.mjs'; await lockedFit(await permission('test'))"
    if ($LASTEXITCODE) { throw 'Missing or invalid June fit' }
  }
  $paths = @('package.json','analysis.js','lib/chess.js','lib/variant.js','lib/public-scoring.js',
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
  if ($Task -ne 'train') {
    $paths += @('research/experiments/E335-peer-confirmation','research/datasets/D026-fresh-confirmation')
  }
  if ($Task -eq 'holdout') {
    $paths += @('engine/stockfish-19-lite-single.js','engine/stockfish-19-lite-single.wasm',
      'engine/stockfish-nnue.js','engine/stockfish-nnue.wasm')
  }

  # Include only the archives actually opened in each phase. In particular,
  # fitting reads June features, never July or August games or scores.
  $tree = git ls-tree -r --name-only $ref -- $paths
  if ($LASTEXITCODE) { throw 'Cannot enumerate committed inputs' }
  $files = @(foreach ($path in $tree) {
    if ($path -match '/E(325|335)-[^/]+/(holdout|test).*\.json') { continue }
    if ($path -like "$study/*" -and $path -match '\.json') {
      if ($Task -eq 'train' -or $path -match '/test' -or ($Task -eq 'holdout' -and $path -match '/holdout')) { continue }
    }
    if ($path -notmatch '\.gz$') { $path; continue }
    if ($Task -eq 'train' -and $path -match '/E325-[^/]+/features\.json\.gz$') { $path }
    if ($Task -ne 'holdout' -and $path -match '/E321-[^/]+/models\.json\.gz$') { $path }
    if ($Task -ne 'train' -and $path -eq "$study/models.json.gz") { $path }
    if ($Task -eq 'test' -and $path -eq "$study/holdout.json.gz") { $path }
    if ($Task -eq 'holdout' -and (
      $path -match '/E(283|284|315)-[^/]+/models\.json\.gz$' -or
      $path -match '/D017-[^/]+/development\.json\.gz$' -or
      $path -match '/D0(18|19|20|21)-[^/]+/test\.json\.gz$' -or
      $path -match '/D022-[^/]+/(train|calibration|test)\.json\.gz$' -or
      $path -match '/D023-[^/]+/(fit|cal|test)\.json\.gz$' -or
      $path -match '/D02[456]-[^/]+/roster\.json\.gz$' -or
      $path -match '/D026-[^/]+/test(-nodes19)?\.json\.gz$'
    )) { $path }
  })
  New-Item -ItemType Directory -Path $export | Out-Null
  $tar = "$export.tar"
  # Bound Windows command-line length and retain only the last scratch tar.
  for ($i=0; $i -lt $files.Count; $i+=120) {
    $batch = $files[$i..([Math]::Min($i+119,$files.Count-1))]
    git archive --format=tar -o $tar $ref -- $batch
    if ($LASTEXITCODE) { throw 'Archive failed' }
    tar.exe -xf $tar -C $export
    if ($LASTEXITCODE) { throw 'Extraction failed' }
  }
  if ($Task -eq 'holdout') {
    New-Item -ItemType Directory -Path "$export/research/runs/E297" -Force | Out-Null
    Copy-Item -LiteralPath 'research/runs/E297/prior.json.gz' -Destination "$export/research/runs/E297/prior.json.gz"
    $cache = "$export/research/runs/E335/frames"
    New-Item -ItemType Directory -Path $cache -Force | Out-Null
    # E335 re-verifies the independent copy of every registered frame.
    Get-ChildItem -LiteralPath 'research/runs/E335/frames' -File -Filter '2026-07-*.zst' |
      Copy-Item -Destination $cache
  }
  Write-Output $export
  Push-Location $export
  try {
    if ((git rev-parse HEAD) -ne $ref) { throw 'Revision changed' }
    node --test --test-concurrency=1 "$study/model.test.mjs"
    if ($LASTEXITCODE) { throw 'Tests failed' }
    $entry = if ($Task -eq 'holdout') { 'extract' } else { 'study' }
    node --max-old-space-size=6144 "$study/$entry.mjs" $Task replay
    if ($LASTEXITCODE) { throw 'Replay failed' }
  } finally { Pop-Location }
} finally { $env:E281_SOURCE = $oldSource }
