# From the repository root. Build each replay in a fresh committed export.
param([Parameter(Mandatory=$true)][ValidatePattern('^[0-9a-f]{40}$')][string]$Revision)
$ErrorActionPreference = 'Stop'
$study = 'research/experiments/E353-monotone-loss'
$run = Join-Path $PWD.Path ('research/runs/E353/export-' + [guid]::NewGuid().ToString('N'))
$oldSource = $env:E281_SOURCE
$env:E281_SOURCE = if ($oldSource) { (Resolve-Path $oldSource).Path } else { (Resolve-Path 'scratch/verify-d001-qJi4j5').Path }
try {
  $ref = git rev-parse --verify "$($Revision)^{commit}"
  if ($LASTEXITCODE -or $ref -cne $Revision) { throw 'Expected a full committed revision' }
  $paths = @('research/experiments/E341-move-response/metrics.mjs',
    'research/experiments/E324-peer-visibility/metrics.mjs',
    'engine/stockfish-19-lite-single.js','engine/stockfish-19-lite-single.wasm',
    'engine/stockfish-nnue.js','engine/stockfish-nnue.wasm','package.json','analysis.js','lib/chess.js','lib/variant.js','lib/public-scoring.js',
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
  # Reuse only June fit and calibration games and scores, the E325 feature
  # partition and three frozen model artifacts. No source frames.
  $tree = git ls-tree -r --name-only $ref -- $paths
  if ($LASTEXITCODE) { throw 'Cannot enumerate committed inputs' }
  $files = @(foreach ($path in $tree) {
    if ($path -match '/E325-[^/]+/(holdout|test|train|report|RESULT)') { continue }
    if ($path -like "$study/*" -and $path -match '\.json') { continue }
    if ($path -notmatch '\.gz$' -or
      $path -match '/E325-[^/]+/features\.json\.gz$' -or
      $path -match '/D025-[^/]+/(fit|cal)(-nodes19)?\.json\.gz$' -or
      $path -match '/E(283|284|315)-[^/]+/models\.json\.gz$') { $path }
  })
  New-Item -ItemType Directory -Path $run | Out-Null
  foreach ($stage in 'main','replay') {
    npm.cmd --prefix $env:E281_SOURCE run research:preflight -- D001 D002 --purpose train | Select-String 'passed|purpose|artifactCount'
    if ($LASTEXITCODE) { throw 'Preflight failed' }
    $export = Join-Path $run $stage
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
    Write-Output $export
    Push-Location $export
    try {
      node --test --test-concurrency=1 "$study/controls.test.mjs"
      if ($LASTEXITCODE) { throw 'Tests failed' }
      node --max-old-space-size=6144 "$study/study.mjs" train $stage $ref
      if ($LASTEXITCODE) { throw 'Replay failed' }
    } finally { Pop-Location }
  }
  $a = "$run/main/research/runs/E353/main"
  $b = "$run/replay/research/runs/E353/replay"
  foreach ($file in 'receipt.json','model.json.gz','results.json') {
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
  assert.equal(r.command,'node --max-old-space-size=6144 research/experiments/E353-monotone-loss/study.mjs train '+stage+' '+ref);
  assert.equal(r.model.sha256,sha('model.json.gz'));
  assert.equal(r.result,sha('results.json'));
  assert.equal(r.receipt,sha('receipt.json'));
  delete r.stage;
  delete r.command;
  return r;
}
assert.deepEqual(verify(a,'main'),verify(b,'replay'));
'@ | node - $ref $a $b
  if ($LASTEXITCODE) { throw 'Run record mismatch' }
  Write-Output $a
  Write-Output $b
} finally { $env:E281_SOURCE = $oldSource }
