# Run from the repository root with a full freeze commit, never a moving branch.
param([Parameter(Mandatory=$true)][ValidatePattern('^[0-9a-f]{40}$')][string]$Revision)
$ErrorActionPreference = 'Stop'
$study = 'research/experiments/E320-terminal-draw'
$ledger = 'research/datasets/D018-independent-ranks'
$oldSource = $env:E281_SOURCE
$env:E281_SOURCE = if ($oldSource) { (Resolve-Path $oldSource).Path } else { (Resolve-Path 'scratch/verify-d001-qJi4j5').Path }
$run = Join-Path $PWD.Path ('research/runs/E320/' + [guid]::NewGuid().ToString('N'))
try {
  $ref = git rev-parse --verify "$($Revision)^{commit}"
  if ($LASTEXITCODE -or $ref -cne $Revision) { throw 'Expected a full committed revision' }
  $paths = @('package.json','lib/chess.js','lib/public-scoring.js','tools/calibration/core.mjs',
    'data/calibration.json','research/data-policy.mjs','research/d001-format.mjs','research/fresh-format.mjs',
    'engine/stockfish-19-lite-single.js','engine/stockfish-19-lite-single.wasm',
    'engine/stockfish-nnue.js','engine/stockfish-nnue.wasm',
    "$ledger/manifest.json","$ledger/registration-replay.json","$ledger/test-scores.json",
    "$ledger/test.json.gz","$ledger/test-nodes19.json.gz",$study)
  # Historical code bindings include other datasets' inventory files, never their game or score arrays.
  foreach ($name in 'manifest.json','test-scores.json') {
    $metadata = git show "$($ref):$ledger/$name" | Out-String | ConvertFrom-Json
    if ($LASTEXITCODE) { throw 'Missing registration metadata' }
    $code = if ($name -eq 'manifest.json') { $metadata.code } else { $metadata.binding.code }
    $paths += @($code.PSObject.Properties.Name)
  }
  $paths = @($paths | Sort-Object -Unique)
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
    Push-Location $export
    try {
      node --test --test-concurrency=1 "$study/model.test.mjs"
      if ($LASTEXITCODE) { throw 'Synthetic checks failed' }
      node "$study/study.mjs" $stage $Revision
      if ($LASTEXITCODE) { throw 'Study failed' }
      $out = @(Get-ChildItem -LiteralPath 'research/runs/E320' -Directory)
      if ($out.Count -ne 1) { throw 'Expected exactly one run' }
      $result = (Get-FileHash -LiteralPath (Join-Path $out[0].FullName 'results.json')).Hash
      if ($stage -eq 'main') { $expected = $result }
      elseif ($result -cne $expected) { throw 'Aggregate replay mismatch' }
      Write-Output $out[0].FullName
    } finally { Pop-Location }
  }
  Write-Output "Identical aggregate SHA-256 $expected"
} finally { $env:E281_SOURCE = $oldSource }
