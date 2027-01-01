# From the repository root. One disposable June-only export per stage.
param(
  [Parameter(Mandatory=$true)][ValidateSet('main','replay')][string]$Stage,
  [Parameter(Mandatory=$true)][ValidatePattern('^[0-9a-f]{40}$')][string]$Revision
)
$ErrorActionPreference='Stop'
$study='research/experiments/E374-inverted-ranges'
$export=Join-Path $PWD.Path ('research/runs/E374/'+$Stage+'-'+[guid]::NewGuid().ToString('N'))
$oldSource=$env:E281_SOURCE
$process=Get-Process -Id $PID
$oldAffinity=$process.ProcessorAffinity
try {
  $mask=$oldAffinity.ToInt64()
  $process.ProcessorAffinity=[IntPtr]($mask -band (-$mask))
  $env:E281_SOURCE=if($oldSource){(Resolve-Path $oldSource).Path}else{(Resolve-Path 'scratch/verify-d001-qJi4j5').Path}
  if ((git rev-parse HEAD) -ne $Revision) { throw 'Expected frozen HEAD' }
  npm.cmd --prefix $env:E281_SOURCE run research:preflight -- D001 D002 --purpose train | Select-String 'passed|purpose|artifactCount'
  if ($LASTEXITCODE) { throw 'Train preflight failed' }
  $paths = @('research/experiments/E344-persistent-errors','research/experiments/E336-direction-risk','package.json','analysis.js','lib/chess.js','lib/variant.js','lib/public-scoring.js',
    'lib/calibrated-review.js','data/calibration.json','tools/calibration/core.mjs','tools/calibration/io.mjs',
    'tools/calibration/engine.mjs','tools/calibration/engine-host.cjs','tools/calibration/fit-rating.mjs',
    'tools/calibration/fit-huber.mjs','research/data-policy.mjs','research/d001-format.mjs',
    'research/fresh-format.mjs','research/experiments/E008-human-quality-curves/code/queries.mjs','research/experiments/E357-strength-ranges',$study)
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
  # Earlier studies' recorded metadata are needed for historical code checks.
  $paths += @('research/datasets/D017-longer-history','research/datasets/D024-history-calibration',
    'research/datasets/D025-population-histories')
  $tree=git ls-tree -r --name-only $Revision -- $paths
  if ($LASTEXITCODE) { throw 'Cannot enumerate frozen inputs' }
  $files=@(foreach ($path in $tree) {
    if ($path -match '/E336-[^/]+/' -and $path -notmatch '/(model|inputs)\.mjs$') { continue }
    if ($path -match '\.(js|mjs|cjs|ps1)$|/(plan|rules|features|mistakes)\.md$') { $path; continue }
    if ($path -in 'package.json','data/calibration.json') { $path; continue }
    if ($path -match '/D017-[^/]+/(manifest|first3-scores)\.json$') { $path; continue }
    if ($path -match '/D(024|025)-[^/]+/(manifest|registration-replay|scores)\.json$') { $path; continue }
    if ($path -match '/E(283|284|313|315|322)-[^/]+/train\.json$') { $path; continue }
    if ($path -match '/E(321|325|344|357)-[^/]+/train(-replay|-results)?\.json$') { $path; continue }
    if ($path -match '/E325-[^/]+/features(-replay|-results)?\.json$') { $path; continue }
    if ($path -match '/E325-[^/]+/features\.json\.gz$|/E(321|325|344)-[^/]+/models\.json\.gz$') { $path }
  })
  if (@($files -match '/D026-|/E335-').Count -or @($files -match '\.gz$').Count -ne 4) { throw 'Unexpected input set' }
  New-Item -ItemType Directory -Path (Split-Path -Parent $export) -Force | Out-Null
  New-Item -ItemType Directory -Path $export | Out-Null
  $tar="$export.tar"
  for ($i=0; $i -lt $files.Count; $i+=100) {
    $batch=$files[$i..([Math]::Min($i+99,$files.Count-1))]
    git archive --format=tar -o $tar $Revision -- $batch
    if ($LASTEXITCODE) { throw 'Archive failed' }
    tar.exe -xf $tar -C $export
    if ($LASTEXITCODE) { throw 'Extraction failed' }
  }
  Write-Output $export
  Push-Location $export
  try {
    if ((git rev-parse HEAD) -ne $Revision) { throw 'Revision changed' }
    node --test --test-concurrency=1 "$study/*.test.mjs"
    if ($LASTEXITCODE) { throw 'Synthetic checks failed' }
    node --max-old-space-size=6144 "$study/study.mjs" $Stage $Revision
    if ($LASTEXITCODE) { throw 'Range audit failed' }
  } finally { Pop-Location }
} finally {
  $env:E281_SOURCE=$oldSource
  $process.ProcessorAffinity=$oldAffinity
}
