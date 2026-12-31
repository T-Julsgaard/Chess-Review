# Fresh source-only export. No fitted inputs or game artifacts in the archive.
param(
  [Parameter(Mandatory=$true)][ValidateSet('main','replay')][string]$Stage,
  [ValidatePattern('^(HEAD|[0-9a-f]{40})$')][string]$Revision='HEAD'
)
$ErrorActionPreference='Stop'
$study='research/experiments/E339-peer-parity'
$oldSource=$env:E281_SOURCE
$process=Get-Process -Id $PID
$oldAffinity=$process.ProcessorAffinity
$export=Join-Path $PWD.Path ('research/runs/E339/export-'+[guid]::NewGuid().ToString('N'))
$paths=@(
  'package.json'
  'lib/calibrated-review.js'
  'lib/chess.js'
  'lib/public-scoring.js'
  'lib/variant.js'
  'tools/calibration/core.mjs'
  'tools/calibration/fit-huber.mjs'
  'tools/calibration/fit-rating.mjs'
  'research/experiments/E281-paired-accuracy/panel.mjs'
  'research/experiments/E282-rating-models/compact.mjs'
  'research/experiments/E282-rating-models/features.mjs'
  'research/experiments/E282-rating-models/metrics.mjs'
  'research/experiments/E282-rating-models/moves.mjs'
  'research/experiments/E283-performance-review/candidate.mjs'
  'research/experiments/E284-high-ratings/source.mjs'
  'research/experiments/E285-engine-performance/performance.mjs'
  'research/experiments/E302-zero-opportunity/metrics.mjs'
  'research/experiments/E311-sf19-peers/model.mjs'
  'research/experiments/E312-gradual-peers/model.mjs'
  'research/experiments/E313-narrow-peers/model.mjs'
  'research/experiments/E330-peer-quality/quality.mjs'
  'research/experiments/E337-peer-runtime/runtime.mjs'
  'research/experiments/E337-peer-runtime/reference.mjs'
  'research/experiments/E337-peer-runtime/synthetic.mjs'
  'research/experiments/E337-peer-runtime/parity.test.mjs'
  'research/experiments/E337-peer-runtime/runtime.test.mjs'
  'research/experiments/E337-peer-runtime/plan.md'
  'research/experiments/E339-peer-parity/plan.md'
  'research/experiments/E339-peer-parity/binding.mjs'
  'research/experiments/E339-peer-parity/checks.mjs'
  'research/experiments/E339-peer-parity/cost.mjs'
  'research/experiments/E339-peer-parity/sources.mjs'
  'research/experiments/E339-peer-parity/study.mjs'
  'research/experiments/E339-peer-parity/study.test.mjs'
  'research/experiments/E339-peer-parity/replay.ps1'
)
try {
  $mask=$oldAffinity.ToInt64()
  $process.ProcessorAffinity=[IntPtr]($mask -band (-$mask))
  $env:E281_SOURCE=if($oldSource){(Resolve-Path $oldSource).Path}else{(Resolve-Path 'scratch/verify-d001-qJi4j5').Path}
  $ref=git rev-parse --verify $Revision
  if ($LASTEXITCODE -or $ref -notmatch '^[0-9a-f]{40}$') { throw 'Invalid source revision' }
  npm.cmd --prefix $env:E281_SOURCE run research:preflight -- D001 D002 --purpose train | Select-String 'passed|purpose|artifactCount'
  if ($LASTEXITCODE) { throw 'Training preflight failed' }
  New-Item -ItemType Directory -Path $export -Force | Out-Null
  $tar="$export.tar"
  git archive --format=tar -o $tar $ref -- $paths
  if ($LASTEXITCODE) { throw 'Export failed' }
  tar.exe -xf $tar -C $export
  if ($LASTEXITCODE) { throw 'Extraction failed' }
  Write-Output $export
  Push-Location $export
  try {
    node --test --test-concurrency=1 'research/experiments/E337-peer-runtime/*.test.mjs' "$study/*.test.mjs"
    if ($LASTEXITCODE) { throw 'Synthetic tests failed' }
    node --max-old-space-size=6144 "$study/study.mjs" $Stage $ref
    if ($LASTEXITCODE) { throw 'Guarded comparison failed' }
  } finally { Pop-Location }
} finally {
  $env:E281_SOURCE=$oldSource
  $process.ProcessorAffinity=$oldAffinity
}
