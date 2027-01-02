# From the repository root. Two sequential independent D025 June exports.
param(
  [ValidateSet('train','test')][string]$Task='train',
  [Parameter(Mandatory=$true)][ValidatePattern('^[0-9a-f]{40}$')][string]$Revision
)
$ErrorActionPreference='Stop'
$study='research/experiments/E419-july-switch'
$run=Join-Path $PWD.Path ('research/runs/E419/'+[guid]::NewGuid().ToString('N'))
$oldSource=$env:E281_SOURCE
$oldStore=$env:E419_STORE
$oldCache=$env:E419_CACHE
$oldJuly=$env:E419_JULY
$entry=if ($Task -eq 'train') { 'study.mjs' } else { 'confirm.mjs' }
$process=Get-Process -Id $PID
$oldAffinity=$process.ProcessorAffinity
try {
  $mask=$oldAffinity.ToInt64()
  $process.ProcessorAffinity=[IntPtr]($mask -band (-$mask))
  $env:E281_SOURCE=if($oldSource){(Resolve-Path $oldSource).Path}else{(Resolve-Path 'scratch/verify-d001-qJi4j5').Path}
  $env:E419_STORE=$PWD.Path
  if ($Task -eq 'train') {
    $env:E419_CACHE=if($oldCache){(Resolve-Path $oldCache).Path}else{(Resolve-Path 'research/runs/E410/d1f457192790479b9dba2c0feef20193/main/research/runs/E410/main/pace.json.gz').Path}
  }
  $ref = git rev-parse --verify "$($Revision)^{commit}"
  if ($LASTEXITCODE -or $ref -cne $Revision) { throw 'Expected full source revision' }
  $paths = @('research/experiments/E344-persistent-errors','research/experiments/E336-direction-risk','package.json','analysis.js','lib/chess.js','lib/variant.js','lib/public-scoring.js',
    'lib/calibrated-review.js','data/calibration.json','tools/calibration/core.mjs','tools/calibration/io.mjs',
    'tools/calibration/engine.mjs','tools/calibration/engine-host.cjs','tools/calibration/fit-rating.mjs',
    'tools/calibration/fit-huber.mjs','research/data-policy.mjs','research/d001-format.mjs',
    'research/fresh-format.mjs','research/experiments/E008-human-quality-curves/code/queries.mjs','research/experiments/E357-strength-ranges','research/experiments/E374-inverted-ranges','research/experiments/E376-grid-coverage','research/experiments/E378-grid-bound/study.mjs',
    'research/experiments/E380-tail-information/tails.mjs','research/experiments/E380-tail-information/quantile.mjs',$study)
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
    'research/datasets/D025-population-histories','research/datasets/D022-beginner-intervals/manifest.json',
    'research/datasets/D023-sf19-bands/manifest.json')
  $paths += @('research/experiments/E383-repeat-training','research/experiments/E381-peer-tails')
  $paths += @('research/experiments/E346-choice-habits','research/experiments/E349-time-evidence/timing.mjs',
    'research/experiments/E373-expected-choices/expected.mjs','research/experiments/E389-visible-reliability/capacity.mjs',
    'research/experiments/E325-population-histories/terms.md')
  $paths+=@('research/experiments/E396-history-cap','research/experiments/E398-protected-ranks','research/experiments/E399-score-response','research/experiments/E400-rating-drift')
  $paths+=@('research/experiments/E404-pace-risk','research/experiments/E410-pace-ranges','research/experiments/E413-rank-pace','research/experiments/E386-order-scale/order.mjs','research/experiments/E401-history-order/order.mjs')
  $paths+=@('research/experiments/E414-single-player-rank','research/experiments/E415-direction-costs','research/experiments/E416-four-forecasts','research/experiments/E417-beginner-routing','research/experiments/E418-switch-benefit')
  if ($Task -eq 'test') {
    $env:E419_JULY=if($oldJuly){(Resolve-Path $oldJuly).Path}else{(Resolve-Path 'research/runs/E414/f8001c5e0a2540f99651e8443d7a55ff/main/research/runs/E414/main/pace.json.gz').Path}
    npm.cmd --prefix $env:E281_SOURCE run research:preflight -- D001 D002 --purpose test | Select-String 'passed|purpose|artifactCount'
    if ($LASTEXITCODE) { throw 'Test preflight failed' }
    node --input-type=module -e "import {lockedJune} from './$study/lock.mjs'; await lockedJune()"
    if ($LASTEXITCODE) { throw 'Unverified June fit' }
    $paths+=@('research/experiments/E335-peer-confirmation','research/datasets/D026-fresh-confirmation','research/experiments/E405-july-pace/test.json','research/experiments/E405-july-pace/test-replay.json','research/experiments/E405-july-pace/test-results.json')
  }
  $tree=git ls-tree -r --name-only $Revision -- $paths
  if ($LASTEXITCODE) { throw 'Cannot enumerate frozen inputs' }
  $files=@(foreach ($path in $tree) {
    if ($Task -eq 'test') {
      if ($path -match '/E(405|414)-[^/]+/test(-replay|-results)?\.json$') { $path; continue }
      if ($path -match '/E(419|414|336)-[^/]+/(train|holdout)(-replay|-results)?\.json$|/E(419|414|336)-[^/]+/(models|holdout)\.json\.gz$') { $path; continue }
      if ($path -match '/D026-[^/]+/(manifest|registration-replay|scores|2026-07-acquisition)\.json$|/D026-[^/]+/(roster|test)\.json\.gz$') { $path; continue }
      if ($path -match '/E33[56]-[^/]+/.*\.(ps1|mjs|md)$') { $path; continue }
      if ($path -match '/D025-[^/]+/fit\.json\.gz$|/E325-[^/]+/features\.json\.gz$') { continue }
    }
    if ($path -match '/E(346|381|383|396|398|399|400|404|410|413|414|415|416|417|418)-[^/]+/train(-replay|-results)?\.json$|/D025-[^/]+/fit\.json\.gz$') { $path; continue }
    if ($path -in 'research/experiments/E325-population-histories/terms.md','research/experiments/E346-choice-habits/choices.md') { $path; continue }
    if ($path -match '/E336-[^/]+/' -and $path -notmatch '/(model|inputs)\.mjs$') { continue }
    if ($path -match '\.(js|mjs|cjs|ps1)$|/(plan|rules|features|mistakes|admission)\.md$') { $path; continue }
    if ($path -in 'package.json','data/calibration.json') { $path; continue }
    if ($path -match '/D017-[^/]+/(prior|acquisition|manifest|first3-scores)\.json$') { $path; continue }
    if ($path -match '/D(024|025)-[^/]+/(manifest|registration-replay|scores|acquisition|2026-06-acquisition|2026-08-acquisition)\.json$') { $path; continue }
    if ($path -match '/D02(2|3)-[^/]+/manifest\.json$') { $path; continue }
    if ($path -match '/E(283|284|313|322)-[^/]+/train\.json$') { $path; continue }
    if ($path -match '/E(315|321|325|344|357|374|376)-[^/]+/train(-replay|-results)?\.json$') { $path; continue }
    if ($path -match '/E325-[^/]+/features(-replay|-results)?\.json$') { $path; continue }
    if ($path -match '/D025-[^/]+/roster\.json\.gz$') { $path; continue }
    if ($path -match '/E325-[^/]+/features\.json\.gz$|/E(315|321)-[^/]+/models\.json\.gz$') { $path }
  })
  if ($Task -eq 'train' -and (@($files -match '/D026-|/E335-').Count -or @($files -match '\.gz$').Count -ne 5)) { throw 'Unexpected training inputs' }
  if ($Task -eq 'test' -and @($files -match '\.gz$').Count -ne 9) { throw 'Unexpected test inputs' }
  New-Item -ItemType Directory -Path $run | Out-Null
  foreach ($Stage in 'main','replay') {
    npm.cmd --prefix $env:E281_SOURCE run research:preflight -- D001 D002 --purpose $Task | Select-String 'passed|purpose|artifactCount'
    if ($LASTEXITCODE) { throw 'Stage preflight failed' }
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
    Write-Output $export
    Push-Location $export
    try {
      node --test --test-concurrency=1 "$study/study.test.mjs"
      if ($LASTEXITCODE) { throw 'Synthetic checks failed' }
      node --max-old-space-size=6144 "$study/$entry" $Stage $Revision
      if ($LASTEXITCODE) { throw 'Timing comparison failed' }
    } finally { Pop-Location }
  }
  $a = "$run/main/research/runs/E419/main"
  $b = "$run/replay/research/runs/E419/replay"
  foreach ($file in 'receipt.json','results.json') {
    $sha = (Get-FileHash -LiteralPath "$a/$file").Hash
    if ($sha -ne (Get-FileHash -LiteralPath "$b/$file").Hash) { throw "Replay mismatch in $file" }
    Write-Output "$file $sha"
  }
  @'
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const [ref,a,b,task,entry]=process.argv.slice(2);
function verify(dir,stage) {
  const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(dir+'/'+f)).digest('hex');
  const r=JSON.parse(fs.readFileSync(dir+'/run.json','utf8'));
  assert.equal(r.revision,ref);
  assert.equal(r.stage,stage);
  assert.equal(r.command,'node --max-old-space-size=6144 research/experiments/E419-july-switch/'+entry+' '+stage+' '+ref);
  assert.equal(r.result,sha('results.json'));
  assert.equal(r.task,task);
  if(task==='test')assert.match(r.decisionProof,/^[a-f0-9]{64}$/);
  if(task==='train')assert.equal(r.model.sha256,sha('models.json.gz'));
  if(task==='train')for(const key of ['base','training','enrollment','outputs','policy']){
    assert.match(r.priorProof[key],/^[a-f0-9]{64}$/);
  }
  delete r.durationMs;
  assert.equal(r.receipt,sha('receipt.json'));
  delete r.stage;
  delete r.command;
  return r;
}
assert.deepEqual(verify(a,'main'),verify(b,'replay'));
'@ | node - $Revision $a $b $Task $entry
  if ($LASTEXITCODE) { throw 'Run record mismatch' }
  Write-Output $a
  Write-Output $b
} finally {
  $env:E419_JULY=$oldJuly
  $env:E419_CACHE=$oldCache
  $env:E419_STORE=$oldStore
  $env:E281_SOURCE=$oldSource
  $process.ProcessorAffinity=$oldAffinity
}
