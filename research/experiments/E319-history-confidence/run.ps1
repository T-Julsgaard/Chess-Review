# Run from the repository root. Each pass uses an independent clean export
# of one committed revision. No engine worker, data acquisition or ref changes.
param([Parameter(Mandatory=$true)][ValidatePattern('^[0-9a-f]{40}$')][string]$Revision)
$ErrorActionPreference = 'Stop'
$study = 'research/experiments/E319-history-confidence'
$prior = 'research/experiments/E297-longer-history'
$oldSource = $env:E281_SOURCE
$env:E281_SOURCE = if ($oldSource) { (Resolve-Path $oldSource).Path } else { (Resolve-Path 'scratch/verify-d001-qJi4j5').Path }
$run = Join-Path $PWD.Path ('research/runs/E319/' + [guid]::NewGuid().ToString('N'))
try {
  $ref = git rev-parse --verify "$($Revision)^{commit}"
  if ($LASTEXITCODE -or $ref -cne $Revision) { throw 'Expected a full committed revision' }
  $paths = @('package.json','lib','tools/calibration/core.mjs','tools/calibration/io.mjs',
    'tools/calibration/engine.mjs','tools/calibration/engine-host.cjs','tools/calibration/fit-rating.mjs',
    'tools/calibration/fit-huber.mjs','data/calibration.json','research/data-policy.mjs',
    'research/d001-format.mjs','research/fresh-format.mjs','research/datasets/D017-longer-history/manifest.json',
    "$prior/features.json","$prior/features.json.gz",$study)
  $sources = git ls-tree -r --name-only $ref -- research/experiments
  if ($LASTEXITCODE) { throw 'Source list failed' }
  $paths += @($sources | Where-Object { $_ -match '^research/experiments/E(008|28[1-9]|29[0-7])-[^/]+/(.*\.mjs|train\.json)$' })
  Write-Output $run
  foreach ($stage in 'main','replay') {
    npm.cmd --prefix $env:E281_SOURCE run research:preflight -- D001 D002 --purpose train | Select-String 'passed|purpose|artifactCount'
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
      if ($LASTEXITCODE) { throw 'Synthetic tests failed' }
      node "$study/study.mjs" $stage $Revision
      if ($LASTEXITCODE) { throw 'Study failed' }
      $out = @(Get-ChildItem -LiteralPath 'research/runs/E319' -Directory)
      if ($out.Count -ne 1) { throw 'Expected exactly one run' }
      $sha = (Get-FileHash -LiteralPath (Join-Path $out[0].FullName 'results.json')).Hash
      if ($stage -eq 'main') { $expected = $sha }
      elseif ($sha -ne $expected) { throw 'Aggregate replay mismatch' }
      Write-Output $out[0].FullName
    } finally { Pop-Location }
  }
  Write-Output "Identical aggregate SHA-256 $expected"
} finally { $env:E281_SOURCE = $oldSource }
