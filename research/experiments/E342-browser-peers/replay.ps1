# From the repository root. One disposable source export and one profile.
param(
  [Parameter(Mandatory=$true)][ValidateSet('main','replay')][string]$Stage,
  [Parameter(Mandatory=$true)][ValidateSet('chrome','firefox')][string]$Browser,
  [Parameter(Mandatory=$true)][ValidatePattern('^[0-9a-f]{40}$')][string]$Revision
)
$ErrorActionPreference='Stop'
$study='research/experiments/E342-browser-peers'
$process=Get-Process -Id $PID
$oldAffinity=$process.ProcessorAffinity
$oldSource=$env:E281_SOURCE
$root=Join-Path $PWD.Path ('research/runs/E342/'+$Stage+'-'+$Browser+'-'+[guid]::NewGuid().ToString('N'))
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
  'package-lock.json'
  'scripts/load-unpacked.mjs'
  'research/experiments/E342-browser-peers/plan.md'
  'research/experiments/E342-browser-peers/binding.mjs'
  'research/experiments/E342-browser-peers/bundle.mjs'
  'research/experiments/E342-browser-peers/checks.mjs'
  'research/experiments/E342-browser-peers/client.mjs'
  'research/experiments/E342-browser-peers/flow.mjs'
  'research/experiments/E342-browser-peers/launch.mjs'
  'research/experiments/E342-browser-peers/sources.mjs'
  'research/experiments/E342-browser-peers/run.mjs'
  'research/experiments/E342-browser-peers/controls.test.mjs'
  'research/experiments/E342-browser-peers/replay.ps1'
)
try {
  $mask=$oldAffinity.ToInt64()
  $process.ProcessorAffinity=[IntPtr]($mask -band (-$mask))
  $env:E281_SOURCE=if($oldSource){(Resolve-Path $oldSource).Path}else{(Resolve-Path 'scratch/verify-d001-qJi4j5').Path}
  $ref=git rev-parse --verify $Revision
  if ($LASTEXITCODE -or $ref -ne $Revision) { throw 'Invalid source revision' }
  npm.cmd --prefix $env:E281_SOURCE run research:preflight -- D001 D002 --purpose train | Select-String 'passed|purpose|artifactCount'
  if ($LASTEXITCODE) { throw 'Training preflight failed' }
  New-Item -ItemType Directory -Path (Split-Path -Parent $root) -Force | Out-Null
  New-Item -ItemType Directory -Path $root | Out-Null
  $tar="$root.tar"
  git archive --format=tar -o $tar $ref -- $paths
  if ($LASTEXITCODE) { throw 'Source export failed' }
  tar.exe -xf $tar -C $root
  if ($LASTEXITCODE) { throw 'Extraction failed' }
  Write-Output $root
  Push-Location $root
  try {
    node --test --test-concurrency=1 'research/experiments/E337-peer-runtime/*.test.mjs' 'research/experiments/E339-peer-parity/*.test.mjs' "$study/*.test.mjs"
    if ($LASTEXITCODE) { throw 'Synthetic tests failed' }
    node --max-old-space-size=6144 "$study/run.mjs" $Stage $Browser $ref
    if ($LASTEXITCODE) { throw 'Browser trial failed' }
  } finally { Pop-Location }
} finally {
  $env:E281_SOURCE=$oldSource
  $process.ProcessorAffinity=$oldAffinity
}
