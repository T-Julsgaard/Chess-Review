# From the repository root. Two sequential independent D025 June exports.
param(
  [Parameter(Mandatory=$true)][ValidatePattern('^[0-9a-f]{40}$')][string]$Revision,
  [ValidatePattern('^[0-9a-f]{32}$')][string]$RunId=[guid]::NewGuid().ToString('N'),
  [switch]$Pause,
  [switch]$Resume
)
$ErrorActionPreference='Stop'
$study='research/experiments/E488-before-collapse'
$run=Join-Path $PWD.Path ('research/runs/E488/'+$RunId)
if ($Pause) {
  if (-not (Test-Path -LiteralPath "$run/active")) { throw 'Unknown run' }
  [System.IO.File]::WriteAllText("$run/pause",'pause')
  return
}
if ((Test-Path -LiteralPath $run) -ne [bool]$Resume) { throw 'Use -Resume for an existing run, or choose a fresh run ID' }
New-Item -ItemType Directory -Path $run -Force | Out-Null
$handle=[IO.File]::Open("$run/active",[IO.FileMode]::OpenOrCreate,[IO.FileAccess]::Write,[IO.FileShare]::None)
$oldRoot=$env:E488_RUN
$env:E488_RUN=$run
$attempt=[guid]::NewGuid().ToString('N')
Write-Output "E488 run $RunId attempt $attempt"
$oldSource=$env:E281_SOURCE
$process=Get-Process -Id $PID
$oldAffinity=$process.ProcessorAffinity
try {
  if ($Resume -and (Test-Path -LiteralPath "$run/pause")) { Remove-Item -LiteralPath "$run/pause" }
  $mask=$oldAffinity.ToInt64()
  $process.ProcessorAffinity=[IntPtr]($mask -band 85)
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
  'research/experiments/E281-paired-accuracy/panel.mjs','research/experiments/E281-paired-accuracy/collect.mjs','research/experiments/E381-peer-tails','research/experiments/E439-peer-transition','research/experiments/E440-peer-widths','research/experiments/E441-severe-recovery','research/experiments/E442-loss-patterns','research/experiments/E443-peer-crossfit','research/experiments/E444-judged-volume','research/experiments/E445-contested-order','research/experiments/E446-within-player-order','research/experiments/E447-missing-comparisons','research/experiments/E448-early-feedback','research/experiments/E452-rating-contrasts','research/experiments/E453-early-influence','research/experiments/E454-paired-loss','research/experiments/E460-combined-scores','research/experiments/E462-pooled-ranks','research/experiments/E466-tactical-sensitivity','research/experiments/E467-mating-decision',$study)
  $paths += @('research/experiments/E304-under-800','research/experiments/E303-beginner-evidence','research/datasets/D020-under-800','research/experiments/E299-independent-ranks','research/experiments/E302-zero-opportunity','research/datasets/D019-beginner-evidence','research/experiments/E298-performance-loss','research/datasets/D018-independent-ranks','research/datasets/D010-beginner-training','research/datasets/D017-longer-history','research/experiments/E296-protect-strength','research/experiments/E297-longer-history')
  $paths += @('research/experiments/E315-moves-recognition','research/experiments/E314-fresh-800','research/experiments/E311-sf19-peers')
  $paths += @('research/experiments/E312-gradual-peers','research/experiments/E313-narrow-peers','analysis.js')
  $paths += @('research/datasets/D021-fresh-800','research/datasets/D022-beginner-intervals','research/experiments/E316-rating-spread')
  $paths += @('research/experiments/E317-beginner-intervals')
  $paths += @('research/experiments/E318-sf19-bands','research/datasets/D023-sf19-bands','research/datasets/D024-history-calibration')
  $paths += @('research/experiments/E377-broad-tails','research/experiments/E371-comparable-loss','research/experiments/E369-choice-evidence',
    'research/experiments/E355-peer-transfer','research/experiments/E350-peer-tails',
    'research/experiments/E348-response-attribution','research/experiments/E341-move-response/metrics.mjs')
  $source=@{}
  foreach ($s in 'main','replay') {
    $source["deep-$s"]=(Resolve-Path -LiteralPath "research/runs/E483/ebe14d6a4a7042daa662e845b25e3005/7ca91445fbee44b88bcafc5c66f3efb9/$s/research/runs/E483/$s/proof.json.gz").Path
    $source["exposures-$s"]=(Resolve-Path -LiteralPath "research/runs/E484/85d7a190ce0947dfacab6daf3b9a858a/$s/research/runs/E484/$s/evidence.json.gz").Path
    $source["paired-$s"]=(Resolve-Path -LiteralPath "research/runs/E485/df2b714f00c34232ac00c9ff4f160176/095c037a7520483d953a39a759f05bef/$s/research/runs/E485/$s/proof.json.gz").Path
    $source["whole-$s"]=(Resolve-Path -LiteralPath "research/runs/E486/e8abc1d15df84120bc066190713fd580/8710005b4233409ea617e7d76883b03f/$s/research/runs/E486/$s/proof.json.gz").Path
    $source["offers-$s"]=(Resolve-Path -LiteralPath "research/runs/E487/78652d0eb69848a5848ca67ff8c161e8/9b40ad90b3e140ec841045000007730a/$s/research/runs/E487/$s/proof.json.gz").Path
    $source["warnings-$s"]=(Resolve-Path -LiteralPath "research/runs/E480/c6ee525bffa24bdbbbcbb486b91cb113/$s/research/runs/E480/$s/evidence.json.gz").Path
    $source["masks-$s"]=(Resolve-Path -LiteralPath "research/runs/E481/75161bdd035f4b8daf52787bf1ebcb51/$s/research/runs/E481/$s/evidence.json.gz").Path
    $source["games-$s"]=(Resolve-Path -LiteralPath "research/runs/E473/f555ce5b4f3f476e82dba6789f741523/$s/research/runs/E473/$s/evidence.json.gz").Path
    $source["proofs-$s"]=(Resolve-Path -LiteralPath "research/runs/E474/ac50139092d3490ba3948721c356e9bd/$s/research/runs/E474/$s/evidence.json.gz").Path
  }
  $paths += @('research/experiments/E471-prior-performance')
  $paths += @('research/experiments/E472-additional-highs')
  $paths += @('research/experiments/E473-mate-consequences')
  $paths += @('research/experiments/E474-alternative-mates')
  $paths += @('research/experiments/E475-king-safety')
  $paths += @('research/experiments/E476-single-game-consensus')
  $paths += @('research/experiments/E477-high-eligibility')
  $paths += @('research/experiments/E478-sustained-play')
  $paths += @('research/experiments/E479-supported-switch')
  $paths += @('research/experiments/E480-search-warnings')
  $paths += @('research/experiments/E481-cost-of-material')
  $paths += @('research/experiments/E482-longer-mates')
  $paths += @('research/experiments/E483-deeper-material','research/experiments/E484-material-warning')
  $paths += @('research/experiments/E485-exposure-audit')
  $paths += @('research/experiments/E486-whole-pair-audit')
  $paths += @('research/experiments/E487-before-mate')
  $tree=git ls-tree -r --name-only $Revision -- $paths
  if ($LASTEXITCODE) { throw 'Cannot enumerate frozen inputs' }
  $files=@(foreach ($path in $tree) {
    if ($path -like "$study/*" -and $path -match '\.json') { continue }
    if ($path -match '/(E335|D026)-|/E(377|381)-[^/]+/test[^/]*\.json$|/E(369|371)-[^/]+/(human|control).*\.json$') { continue }
    if ($path -match '/E325-[^/]+/.*\.json' -and $path -notmatch '/features(-replay|-results)?\.json$') { continue }
    if ($path -match '/E330-[^/]+/.*\.json' -and $path -notmatch '/train(-replay|-results)?\.json$') { continue }
    if ($path -match '\.gz$' -and $path -notmatch '/D025-population-histories/(fit|cal)(-nodes19)?\.json\.gz$') { continue }
    $path
  })
  if (@($files -match '\.gz$').Count -ne 4) { throw 'Unexpected archive set' }
  $work=Join-Path $run $attempt
  foreach ($Stage in 'main','replay') {
    npm.cmd --prefix $env:E281_SOURCE run research:preflight -- D001 D002 --purpose train | Select-String 'passed|purpose|artifactCount'
    if ($LASTEXITCODE) { throw 'Training preflight failed' }
    $export = Join-Path $work $Stage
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
    $dest="$export/research/runs/E488/held"
    New-Item -ItemType Directory -Path $dest -Force | Out-Null
    foreach ($slot in $source.Keys) {
      Copy-Item -LiteralPath $source[$slot] -Destination "$dest/$slot.json.gz"
    }
    Write-Output $export
    Push-Location $export
    try {
      node --test --test-concurrency=1 "$study/study.test.mjs"
      if ($LASTEXITCODE) { throw 'Synthetic checks failed' }
      node --max-old-space-size=6144 "$study/study.mjs" $Stage $Revision
      if ($LASTEXITCODE -eq 75) { Write-Output 'Paused after completed searches'; return }
      if ($LASTEXITCODE) { throw 'Deeper comparison failed' }
    } finally { Pop-Location }
  }
  $a = "$work/main/research/runs/E488/main"
  $b = "$work/replay/research/runs/E488/replay"
  foreach ($file in 'receipt.json','results.json','proof.json.gz') {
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
  assert.equal(r.command,'node --max-old-space-size=6144 research/experiments/E488-before-collapse/study.mjs '+stage+' '+ref);
  assert.equal(r.result,sha('results.json'));
  assert.equal(r.proof.sha256,sha('proof.json.gz'));
  assert.equal(r.task,'train');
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
  $handle.Dispose()
  $env:E488_RUN=$oldRoot
  $env:E281_SOURCE=$oldSource
  $process.ProcessorAffinity=$oldAffinity
}
