# From the repository root. Read only committed code and evidence in a new
# export. Keep the existing guarded data snapshot and Git object database.
$ErrorActionPreference = 'Stop'
$study = 'research/experiments/E354-history-capacity'
$oldSource = $env:E281_SOURCE
$env:E281_SOURCE = if ($oldSource) { (Resolve-Path $oldSource).Path } else { (Resolve-Path 'scratch/verify-d001-qJi4j5').Path }
$export = Join-Path $PWD.Path ('research/runs/E354/export-' + [guid]::NewGuid().ToString('N'))
$paths = @('research/experiments/E322-weighted-histories','research/experiments/E324-peer-visibility','research/experiments/E321-sf19-histories','research/datasets/D025-population-histories','research/datasets/D016-protected-history','research/experiments/E295-recovery','research/datasets/D015-recovery','research/experiments/E294-decisive-mistakes','research/datasets/D014-beginner-triplets','research/experiments/E293-strength-performance','package.json','research/experiments/E292-peer-confirmation','research/datasets/D013-repeat-players','research/experiments/E290-beginner-peers','research/experiments/E291-error-direction','research/datasets/D012-peer-confirmation','research/experiments/E289-beginner-validation','research/datasets/D011-beginner-peers','research/experiments/E288-performance-tails','research/datasets/D009-beginner-validation','research/datasets/D008-performance-tails','research/experiments/E287-decision-evidence','research/datasets/D007-decision-evidence','research/experiments/E285-engine-performance','lib/variant.js','research/experiments/E284-high-ratings','lib/chess.js','lib/public-scoring.js','lib/calibrated-review.js',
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
  $paths += @('research/experiments/E325-population-histories','research/experiments/E335-peer-confirmation',
    'research/datasets/D026-fresh-confirmation')
  $paths += @('research/experiments/E304-under-800','research/experiments/E303-beginner-evidence','research/datasets/D020-under-800','research/experiments/E299-independent-ranks','research/experiments/E302-zero-opportunity','research/datasets/D019-beginner-evidence','research/experiments/E298-performance-loss','research/datasets/D018-independent-ranks','research/datasets/D010-beginner-training','research/datasets/D017-longer-history','research/experiments/E296-protect-strength','research/experiments/E297-longer-history')
  $paths += @('research/experiments/E315-moves-recognition','research/experiments/E314-fresh-800','research/experiments/E311-sf19-peers')
  $paths += @('research/experiments/E312-gradual-peers','research/experiments/E313-narrow-peers','analysis.js')
  $paths += @('research/datasets/D021-fresh-800','research/datasets/D022-beginner-intervals','research/experiments/E316-rating-spread')
  $paths += @('research/experiments/E317-beginner-intervals')
  $paths += @('research/experiments/E318-sf19-bands','research/datasets/D023-sf19-bands','research/datasets/D024-history-calibration')
  foreach ($purpose in 'train','collect') {
    npm.cmd --prefix $env:E281_SOURCE run research:preflight -- D001 D002 --purpose $purpose | Select-String 'passed|purpose|artifactCount'
    if ($LASTEXITCODE) { throw 'Preflight failed' }
  }
  $ref = git rev-parse HEAD
  if ($LASTEXITCODE) { throw 'Missing repository' }
  New-Item -ItemType Directory -Path $export | Out-Null
  $tar = "$export.tar"
  $tree = git ls-tree -r --name-only $ref -- $paths
  if ($LASTEXITCODE) { throw 'Tree failed' }
  $files = @(foreach ($path in $tree) {
    if ($path -match '/E(325|335)-[^/]+/' -and $path -notmatch '\.(mjs|md|ps1)$') { continue }
    if ($path -like "$study/*" -and $path -match '\.json') { continue }
    if ($path -match '/D025-[^/]+/' -and $path -notmatch '/(manifest|registration-replay|2026-0[68]-acquisition)\.json$|/(roster|fit|cal)\.json\.gz$') { continue }
    if ($path -match '/D026-[^/]+/' -and $path -notmatch '/(manifest|registration-replay|2026-07-acquisition)\.json$|/roster\.json\.gz$') { continue }
    $path
  })
  for ($i=0; $i -lt $files.Count; $i+=100) {
    $batch = $files[$i..([Math]::Min($i+99,$files.Count-1))]
    git archive --format=tar -o $tar $ref -- $batch
    if ($LASTEXITCODE) { throw 'Archive failed' }
    tar.exe -xf $tar -C $export
    if ($LASTEXITCODE) { throw 'Extraction failed' }
  }
  foreach ($id in 'E297','E299','E314') {
    New-Item -ItemType Directory -Path "$export/research/runs/$id" -Force | Out-Null
  }
  Copy-Item -LiteralPath 'research/runs/E297/prior.json.gz' -Destination "$export/research/runs/E297/prior.json.gz"
  $cache = "$export/research/runs/E325/frames"
  New-Item -ItemType Directory -Path $cache -Force | Out-Null
  Get-ChildItem -LiteralPath 'research/runs/E325/frames' -File -Filter '2026-06-*.zst' | Copy-Item -Destination $cache
  Write-Output $export
  Push-Location $export
  try {
    if ((git rev-parse HEAD) -ne $ref) { throw 'Revision changed' }
    node --test --test-concurrency=1 "$study/*.test.mjs"
    if ($LASTEXITCODE) { throw 'Tests failed' }
    node --max-old-space-size=6144 "$study/study.mjs" replay
    if ($LASTEXITCODE) { throw 'Replay failed' }
  } finally { Pop-Location }
} finally { $env:E281_SOURCE = $oldSource }
