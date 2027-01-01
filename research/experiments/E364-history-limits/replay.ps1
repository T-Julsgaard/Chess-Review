# From the repository root. Two sequential independent D017 exports.
param(
  [Parameter(Mandatory=$true)][string]$Pair,
  [Parameter(Mandatory=$true)][ValidatePattern('^[0-9a-f]{40}$')][string]$Revision
)
$ErrorActionPreference='Stop'
$study='research/experiments/E364-history-limits'
$run=Join-Path $PWD.Path ('research/runs/E364/'+[guid]::NewGuid().ToString('N'))
$oldSource=$env:E281_SOURCE
$process=Get-Process -Id $PID
$oldAffinity=$process.ProcessorAffinity
try {
  $mask=$oldAffinity.ToInt64()
  $process.ProcessorAffinity=[IntPtr]($mask -band (-$mask))
  $env:E281_SOURCE=if($oldSource){(Resolve-Path $oldSource).Path}else{(Resolve-Path 'scratch/verify-d001-qJi4j5').Path}
  $ref = git rev-parse --verify "$($Revision)^{commit}"
  if ($LASTEXITCODE -or $ref -cne $Revision) { throw 'Expected full source revision' }
  $source = (Resolve-Path -LiteralPath $Pair).Path
  $base = (Resolve-Path -LiteralPath 'research/runs/E361').Path
  if ((Split-Path -Parent $source) -ne $base -or (Split-Path -Leaf $source) -notmatch '^[0-9a-f]{32}$') { throw 'Expected E361 export root' }
  $paths = @('research/experiments/E361-six-games','research/datasets/D016-protected-history','research/experiments/E295-recovery','research/datasets/D015-recovery','research/experiments/E294-decisive-mistakes','research/datasets/D014-beginner-triplets','research/experiments/E293-strength-performance','package.json','research/experiments/E292-peer-confirmation','research/datasets/D013-repeat-players','research/experiments/E290-beginner-peers','research/experiments/E291-error-direction','research/datasets/D012-peer-confirmation','research/experiments/E289-beginner-validation','research/datasets/D011-beginner-peers','research/experiments/E288-performance-tails','research/datasets/D009-beginner-validation','research/datasets/D008-performance-tails','research/experiments/E287-decision-evidence','research/datasets/D007-decision-evidence','research/experiments/E285-engine-performance','lib/variant.js','research/experiments/E284-high-ratings','lib/chess.js','lib/public-scoring.js','lib/calibrated-review.js',
    'data/calibration.json','tools/calibration/core.mjs',
    'tools/calibration/io.mjs','tools/calibration/engine.mjs','tools/calibration/engine-host.cjs',
    'tools/calibration/fit-rating.mjs','tools/calibration/fit-huber.mjs','research/data-policy.mjs',
    'research/d001-format.mjs','research/fresh-format.mjs','research/datasets/D003-paired-prefix/manifest.json',
    'research/datasets/D004-rating-prefix','research/datasets/D005-performance-review',
    'research/experiments/E283-performance-review','research/datasets/D006-high-ratings',
    'research/experiments/E282-rating-models','research/experiments/E008-human-quality-curves/code/queries.mjs',
    'research/experiments/E281-paired-accuracy/panel.mjs','research/experiments/E281-paired-accuracy/collect.mjs',$study)
  $paths += @('research/experiments/E315-moves-recognition','research/experiments/E314-fresh-800','research/experiments/E311-sf19-peers')
  $paths += @(
    'research/experiments/E298-performance-loss','research/datasets/D010-beginner-training',
    'research/datasets/D017-longer-history','research/experiments/E296-protect-strength','research/experiments/E297-longer-history',
    'research/experiments/E302-zero-opportunity')
  $tree=git ls-tree -r --name-only $Revision -- $paths
  if ($LASTEXITCODE) { throw 'Cannot enumerate frozen inputs' }
  # No game, score or model archives. Only the matching E361 prediction
  # cache is copied from its ignored local stage after training preflight.
  $files=@(foreach ($path in $tree) {
    if ($path -match '\.gz$') { continue }
    if ($path -like "$study/*" -and $path -match '\.json') { continue }
    $path
  })
  New-Item -ItemType Directory -Path $run | Out-Null
  foreach ($Stage in 'main','replay') {
    npm.cmd --prefix $env:E281_SOURCE run research:preflight -- D001 D002 --purpose train | Select-String 'passed|purpose|artifactCount'
    if ($LASTEXITCODE) { throw 'Training preflight failed' }
    $export = Join-Path $run $Stage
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
    $inputs="$export/research/runs/E361/$Stage"
    New-Item -ItemType Directory -Path $inputs -Force | Out-Null
    $previous="$source/$Stage/research/runs/E361/$Stage"
    foreach ($name in 'run.json','timing.json','results.json','receipt.json','scores.json.gz') {
      Copy-Item -LiteralPath "$previous/$name" -Destination "$inputs/$name"
    }
    Write-Output $export
    Push-Location $export
    try {
      node --test --test-concurrency=1 "$study/study.test.mjs"
      if ($LASTEXITCODE) { throw 'Synthetic checks failed' }
      node --max-old-space-size=4096 "$study/study.mjs" $Stage $Revision
      if ($LASTEXITCODE) { throw 'History bounds study failed' }
    } finally { Pop-Location }
  }
  $a = "$run/main/research/runs/E364/main"
  $b = "$run/replay/research/runs/E364/replay"
  foreach ($file in 'receipt.json','results.json') {
    $sha = (Get-FileHash -LiteralPath "$a/$file").Hash
    if ($sha -ne (Get-FileHash -LiteralPath "$b/$file").Hash) { throw "Replay mismatch in $file" }
    Write-Output "$file $sha"
  }
  @'
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const [ref,a,b]=process.argv.slice(2);
function verify(dir,stage) {
  const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(dir+'/'+f)).digest('hex');
  const r=JSON.parse(fs.readFileSync(dir+'/run.json','utf8'));
  assert.equal(r.revision,ref);
  assert.equal(r.stage,stage);
  assert.equal(r.command,'node --max-old-space-size=4096 research/experiments/E364-history-limits/study.mjs '+stage+' '+ref);
  assert.equal(r.result,sha('results.json'));
  assert.equal(r.receipt,sha('receipt.json'));
  delete r.stage;
  delete r.command;
  delete r.durationMs;
  return r;
}
assert.deepEqual(verify(a,'main'),verify(b,'replay'));
'@ | node - $Revision $a $b
  if ($LASTEXITCODE) { throw 'Run record mismatch' }
  Write-Output $a
  Write-Output $b
} finally {
  $env:E281_SOURCE=$oldSource
  $process.ProcessorAffinity=$oldAffinity
}
