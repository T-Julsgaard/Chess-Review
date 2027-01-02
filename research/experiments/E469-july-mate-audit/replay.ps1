# From the repository root. Two sequential independent D026 July exports.
param(
  [Parameter(Mandatory=$true)][ValidatePattern('^[0-9a-f]{40}$')][string]$Revision
)
$ErrorActionPreference='Stop'
$study='research/experiments/E469-july-mate-audit'
$run=Join-Path $PWD.Path ('research/runs/E469/'+[guid]::NewGuid().ToString('N'))
$oldSource=$env:E281_SOURCE
$process=Get-Process -Id $PID
$oldAffinity=$process.ProcessorAffinity
try {
  $mask=$oldAffinity.ToInt64()
  $process.ProcessorAffinity=[IntPtr]($mask -band (-$mask))
  $env:E281_SOURCE=if($oldSource){(Resolve-Path $oldSource).Path}else{(Resolve-Path 'scratch/verify-d001-qJi4j5').Path}
  $ref = git rev-parse --verify "$($Revision)^{commit}"
  if ($LASTEXITCODE -or $ref -cne $Revision) { throw 'Expected full source revision' }
  $paths = @('research/experiments/E325-population-histories','research/experiments/E330-peer-quality','research/experiments/E322-weighted-histories','research/experiments/E324-peer-visibility','research/experiments/E321-sf19-histories','research/datasets/D025-population-histories','research/datasets/D016-protected-history','research/experiments/E295-recovery','research/datasets/D015-recovery','research/experiments/E294-decisive-mistakes','research/datasets/D014-beginner-triplets','research/experiments/E293-strength-performance','package.json','research/experiments/E292-peer-confirmation','research/datasets/D013-repeat-players','research/experiments/E290-beginner-peers','research/experiments/E291-error-direction','research/datasets/D012-peer-confirmation','research/experiments/E289-beginner-validation','research/datasets/D011-beginner-peers','research/experiments/E288-performance-tails','research/datasets/D009-beginner-validation','research/datasets/D008-performance-tails','research/experiments/E287-decision-evidence','research/datasets/D007-decision-evidence','research/experiments/E285-engine-performance','lib/variant.js','research/experiments/E284-high-ratings','lib/chess.js','lib/public-scoring.js','lib/calibrated-review.js',
  'data/calibration.json','engine/stockfish-19-lite-single.js','engine/stockfish-19-lite-single.wasm',
  'engine/stockfish-nnue.js','engine/stockfish-nnue.wasm','tools/calibration/core.mjs',
  'tools/calibration/io.mjs','tools/calibration/engine.mjs','tools/calibration/engine-host.cjs',
  'tools/calibration/fit-rating.mjs','tools/calibration/fit-huber.mjs','research/data-policy.mjs',
  'research/d001-format.mjs','research/fresh-format.mjs','research/datasets/D003-paired-prefix/manifest.json',
  'research/datasets/D004-rating-prefix','research/datasets/D005-performance-review',
  'research/experiments/E283-performance-review','research/datasets/D006-high-ratings',
  'research/experiments/E282-rating-models','research/experiments/E008-human-quality-curves/code/queries.mjs',
  'research/experiments/E281-paired-accuracy/panel.mjs','research/experiments/E281-paired-accuracy/collect.mjs','research/experiments/E335-peer-confirmation','research/datasets/D026-fresh-confirmation',
    'research/experiments/E371-comparable-loss/loss.mjs','research/experiments/E452-rating-contrasts/ratings.mjs',
    'research/experiments/E454-paired-loss/fit.mjs','research/experiments/E460-combined-scores/blend.mjs',
    'research/experiments/E467-mating-decision/link.mjs','research/experiments/E467-mating-decision/mate.mjs',$study)
  $paths += @('research/experiments/E304-under-800','research/experiments/E303-beginner-evidence','research/datasets/D020-under-800','research/experiments/E299-independent-ranks','research/experiments/E302-zero-opportunity','research/datasets/D019-beginner-evidence','research/experiments/E298-performance-loss','research/datasets/D018-independent-ranks','research/datasets/D010-beginner-training','research/datasets/D017-longer-history','research/experiments/E296-protect-strength','research/experiments/E297-longer-history')
  $paths += @('research/experiments/E315-moves-recognition','research/experiments/E314-fresh-800','research/experiments/E311-sf19-peers')
  $paths += @('research/experiments/E312-gradual-peers','research/experiments/E313-narrow-peers','analysis.js')
  $paths += @('research/datasets/D021-fresh-800','research/datasets/D022-beginner-intervals','research/experiments/E316-rating-spread')
  $paths += @('research/experiments/E317-beginner-intervals')
  $paths += @('research/experiments/E318-sf19-bands','research/datasets/D023-sf19-bands','research/datasets/D024-history-calibration')
  $tree=git ls-tree -r --name-only $Revision -- $paths
  if ($LASTEXITCODE) { throw 'Cannot enumerate frozen inputs' }
  $files=@(foreach ($path in $tree) {
    if ($path -like "$study/*" -and $path -match '\.json') { continue }
    if ($path -match '\.gz$' -and $path -notmatch '/E(313|330)-[^/]+/models\.json\.gz$|/D02(4|5)-[^/]+/roster\.json\.gz$|/D026-[^/]+/(roster|test|test-nodes19)\.json\.gz$|/D017-[^/]+/development\.json\.gz$|/D0(1[89]|2[01])-[^/]+/test\.json\.gz$|/D02[23]-[^/]+/(calibration|cal|fit|test|train)\.json\.gz$') { continue }
    if ($path -match '\.html$') { continue }
    $path
  })
  if (@($files -match '\.gz$').Count -ne 18) { throw 'Unexpected archive set' }
  New-Item -ItemType Directory -Path $run | Out-Null
  foreach ($Stage in 'main','replay') {
    npm.cmd --prefix $env:E281_SOURCE run research:preflight -- D001 D002 --purpose test | Select-String 'passed|purpose|artifactCount'
    if ($LASTEXITCODE) { throw 'Test preflight failed' }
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
    # Each export revalidates the immutable frame contents. Avoid duplicating 1.8 GB.
    $frames = "$export/research/runs/E335/frames"
    New-Item -ItemType Directory -Path $frames -Force | Out-Null
    foreach ($frame in Get-ChildItem -LiteralPath 'research/runs/E335/frames' -File -Filter '*.zst') {
      $dest=Join-Path $frames $frame.Name
      New-Item -ItemType HardLink -Path $dest -Target $frame.FullName | Out-Null
    }
    New-Item -ItemType Directory -Path "$export/research/runs/E297" -Force | Out-Null
    Copy-Item -LiteralPath 'research/runs/E297/prior.json.gz' -Destination "$export/research/runs/E297/prior.json.gz"
    Write-Output $export
    Push-Location $export
    try {
      node --test --test-concurrency=1 "$study/study.test.mjs"
      if ($LASTEXITCODE) { throw 'Synthetic checks failed' }
      node --max-old-space-size=6144 "$study/study.mjs" $Stage $Revision
      if ($LASTEXITCODE) { throw 'Reference comparison failed' }
    } finally { Pop-Location }
  }
  $a = "$run/main/research/runs/E469/main"
  $b = "$run/replay/research/runs/E469/replay"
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
  assert.equal(r.command,'node --max-old-space-size=6144 research/experiments/E469-july-mate-audit/study.mjs '+stage+' '+ref);
  assert.equal(r.result,sha('results.json'));
  assert.equal(r.task,'test');
  assert.match(r.original,/^[0-9a-f]{64}$/);
  delete r.durationMs;
  assert.equal(r.receipt,sha('receipt.json'));
  delete r.stage;
  delete r.command;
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
