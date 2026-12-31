# Run from repository root with the E326 freeze hash and installed dev dependencies.
param([Parameter(Mandatory=$true)][ValidatePattern('^[0-9a-f]{40}$')][string]$Revision)
$ErrorActionPreference = 'Stop'
$study = 'research/experiments/E326-brilliant-verification'
$previous = $env:E281_SOURCE
$env:E281_SOURCE = if ($previous) { (Resolve-Path $previous).Path } else { (Resolve-Path 'scratch/verify-d001-qJi4j5').Path }
$run = Join-Path $PWD.Path ('research/runs/E326/' + [guid]::NewGuid().ToString('N'))
try {
  $ref = git rev-parse --verify "$($Revision)^{commit}"
  if ($LASTEXITCODE -or $ref -cne $Revision) { throw 'Expected a full committed revision' }
  $paths = @('package.json','package-lock.json','analysis.js','data/calibration.json',
    'tests/helpers/app.mjs','browser-compat.js','flags.js','chesscom.js','gamecache.js','lichess.js',
    'move-grades.js','lib/*.js','lib/*.mjs','engine/uci.js','engine/progress.js',
    'engine/stockfish-19-lite-single.js','engine/stockfish-19-lite-single.wasm',
    'tools/calibration/engine.mjs','tools/calibration/io.mjs','tools/calibration/engine-host.cjs',
    'research/experiments/E281-paired-accuracy/panel.mjs',
    'research/experiments/E282-rating-models/compact.mjs',
    'research/experiments/E284-high-ratings/source.mjs',
    'research/experiments/E323-brilliant-evasions/panel.mjs',
    'research/experiments/E323-brilliant-evasions/runtime.mjs',$study)
  $expected = @{}
  Write-Output $run
  foreach ($stage in 'main','replay') {
    npm.cmd --prefix $env:E281_SOURCE run research:preflight -- D001 --purpose inspect | Select-String 'passed|purpose|artifactCount'
    if ($LASTEXITCODE) { throw 'Historical procedural preflight failed' }
    $export = Join-Path $run $stage
    New-Item -ItemType Directory -Path $export -Force | Out-Null
    git archive --format=tar -o "$export.tar" $ref -- $paths
    if ($LASTEXITCODE) { throw 'Archive failed' }
    tar.exe -xf "$export.tar" -C $export
    if ($LASTEXITCODE) { throw 'Extraction failed' }
    Push-Location $export
    try {
      node --test --test-concurrency=1 "$study/controls.test.mjs"
      if ($LASTEXITCODE) { throw 'Synthetic checks failed' }
      node "$study/study.mjs" $stage $Revision
      if ($LASTEXITCODE) { throw 'E326 failed' }
      $out = Join-Path $export "research/runs/E326/$stage"
      foreach ($name in 'results.json','observations.json','code.json') {
        $digest = (Get-FileHash -LiteralPath (Join-Path $out $name)).Hash
        if ($stage -eq 'main') { $expected[$name] = $digest }
        elseif ($expected[$name] -cne $digest) { throw "Replay mismatch in $name" }
      }
      Write-Output $out
    } finally { Pop-Location }
  }
  Write-Output "Identical aggregate SHA-256 $($expected['results.json'])"
} finally { $env:E281_SOURCE = $previous }
