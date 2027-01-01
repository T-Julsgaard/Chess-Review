# From the repository root. Two sequential independent role-specific exports.
param(
  [Parameter(Mandatory=$true)][ValidatePattern('^[0-9a-f]{40}$')][string]$Revision
)
$ErrorActionPreference='Stop'
$study='research/experiments/E371-comparable-loss'
$root=Join-Path $PWD.Path ('research/runs/E371/'+[guid]::NewGuid().ToString('N'))
$oldSource=$env:E281_SOURCE
$process=Get-Process -Id $PID
$oldAffinity=$process.ProcessorAffinity
try {
  $mask=$oldAffinity.ToInt64()
  $process.ProcessorAffinity=[IntPtr]($mask -band (-$mask))
  $env:E281_SOURCE=if($oldSource){(Resolve-Path $oldSource).Path}else{(Resolve-Path 'scratch/verify-d001-qJi4j5').Path}
  $ref = git rev-parse --verify "$($Revision)^{commit}"
  if ($LASTEXITCODE -or $ref -cne $Revision) { throw 'Expected full source revision' }
  $paths = @('research/experiments/E369-choice-evidence','research/experiments/E355-peer-transfer','research/experiments/E325-population-histories','research/experiments/E322-weighted-histories','research/experiments/E324-peer-visibility','research/experiments/E321-sf19-histories','research/datasets/D025-population-histories','research/datasets/D016-protected-history','research/experiments/E295-recovery','research/datasets/D015-recovery','research/experiments/E294-decisive-mistakes','research/datasets/D014-beginner-triplets','research/experiments/E293-strength-performance','package.json','research/experiments/E292-peer-confirmation','research/datasets/D013-repeat-players','research/experiments/E290-beginner-peers','research/experiments/E291-error-direction','research/datasets/D012-peer-confirmation','research/experiments/E289-beginner-validation','research/datasets/D011-beginner-peers','research/experiments/E288-performance-tails','research/datasets/D009-beginner-validation','research/datasets/D008-performance-tails','research/experiments/E287-decision-evidence','research/datasets/D007-decision-evidence','research/experiments/E285-engine-performance','lib/variant.js','research/experiments/E284-high-ratings','lib/chess.js','lib/public-scoring.js','lib/calibrated-review.js',
    'data/calibration.json','engine/stockfish-19-lite-single.js','engine/stockfish-19-lite-single.wasm',
    'engine/stockfish-nnue.js','engine/stockfish-nnue.wasm','tools/calibration/core.mjs',
    'tools/calibration/io.mjs','tools/calibration/engine.mjs','tools/calibration/engine-host.cjs',
    'tools/calibration/fit-rating.mjs','tools/calibration/fit-huber.mjs','research/data-policy.mjs',
    'research/d001-format.mjs','research/fresh-format.mjs','research/datasets/D003-paired-prefix/manifest.json',
    'research/datasets/D004-rating-prefix','research/datasets/D005-performance-review',
    'research/experiments/E283-performance-review','research/datasets/D006-high-ratings',
    'research/experiments/E282-rating-models','research/experiments/E008-human-quality-curves/code/queries.mjs',
    'research/experiments/E281-paired-accuracy/panel.mjs','research/experiments/E281-paired-accuracy/collect.mjs',$study)
  $paths += @('research/experiments/E315-moves-recognition','research/experiments/E314-fresh-800','research/experiments/E311-sf19-peers')
  $paths += @('research/experiments/E312-gradual-peers','research/experiments/E313-narrow-peers','analysis.js')
  $paths += @('research/experiments/E299-independent-ranks','research/datasets/D018-independent-ranks',
    'research/experiments/E298-performance-loss','research/datasets/D010-beginner-training',
    'research/datasets/D017-longer-history','research/experiments/E296-protect-strength','research/experiments/E297-longer-history',
    'research/experiments/E302-zero-opportunity','research/experiments/E330-peer-quality','research/experiments/E350-peer-tails')
  New-Item -ItemType Directory -Path $root | Out-Null
  foreach ($Task in 'train','control','human') {
    $run=Join-Path $root $Task
    $purpose=if($Task -eq 'human'){'test'}else{'train'}
    $scope=@($paths)
    if ($Task -eq 'control') { $scope += @('research/experiments/E340-peer-perfect') }
    $tree=git ls-tree -r --name-only $Revision -- $scope
    if ($LASTEXITCODE) { throw 'Cannot enumerate frozen inputs' }
    # Limit compressed archives to the role. Never restore engine model archives.
    $files=@(foreach ($path in $tree) {
      if ($path -like "$study/*" -and $path -match '\.json') { continue }
      if ($path -match '/D025-[^/]+/' -and ($Task -ne 'human' -or $path -notmatch '/(manifest|registration-replay|scores)\.json$')) { continue }
      if ($path -match '/E(325|330|350)-[^/]+/' -and $path -notmatch '\.(mjs|ps1)$|/(plan|rules|terms)\.md$|/E(330|350)-[^/]+/train(-replay|-results)?\.json$') { continue }
      if ($path -match '/E369-choice-evidence/.*\.json$' -and $path -notmatch "/$Task(-replay|-results)?\.json$") { continue }
      if ($Task -ne 'human' -and $path -match '/(D018|E299|E355)-[^/]+/' -and $path -notmatch '/E355-peer-transfer/guards\.mjs$') { continue }
      if ($Task -eq 'train') {
        if ($path -match '\.gz$' -and $path -notmatch '/D017-longer-history/(development|first3-nodes1[89])\.json\.gz$') { continue }
      } elseif ($Task -eq 'control') {
        if ($path -match '\.gz$' -and $path -notmatch '/E285-engine-performance/lines\.json\.gz$') { continue }
      } elseif ($path -match '\.gz$' -and $path -notmatch '/D017-[^/]+/development\.json\.gz$|/D018-[^/]+/test(-nodes1[89])?\.json\.gz$') { continue }
      $path
    })
    $expected=if($Task -eq 'control'){1}elseif($Task -eq 'train'){3}else{4}
    if (@($files -match '/D026-|/E335-').Count -or @($files -match '\.gz$').Count -ne $expected) { throw 'Unexpected input set' }
    New-Item -ItemType Directory -Path $run | Out-Null
    foreach ($Stage in 'main','replay') {
      npm.cmd --prefix $env:E281_SOURCE run research:preflight -- D001 D002 --purpose $purpose | Select-String 'passed|purpose|artifactCount'
      if ($LASTEXITCODE) { throw 'Role preflight failed' }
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
      if ($Task -ne 'control') {
        New-Item -ItemType Directory -Path "$export/research/runs/E297" -Force | Out-Null
        Copy-Item -LiteralPath 'research/runs/E297/prior.json.gz' -Destination "$export/research/runs/E297/prior.json.gz"
        $id=if($Task -eq 'human'){'E299'}else{'E297'}
        $frames="$export/research/runs/$id/frames"
        New-Item -ItemType Directory -Path $frames -Force | Out-Null
        Get-ChildItem -LiteralPath "research/runs/$id/frames" -Filter '*.zst' -File | Copy-Item -Destination $frames
      }
      if ($Task -ne 'train') {
        $dest="$export/research/runs/E371/train"
        New-Item -ItemType Directory -Path $dest -Force | Out-Null
        foreach ($filename in 'reference.json.gz','run.json','receipt.json','results.json') {
          $src="$root/train/$Stage/research/runs/E371/$Stage/$filename"
          Copy-Item -LiteralPath $src -Destination "$dest/$filename"
          if ((Get-FileHash -LiteralPath "$dest/$filename").Hash -ne $trainChecks[$Stage][$filename]) { throw "Train binding mismatch $filename" }
        }
      }
      Write-Output $export
      Push-Location $export
      try {
        node --test --test-concurrency=1 "$study/study.test.mjs"
        if ($LASTEXITCODE) { throw 'Synthetic checks failed' }
        node --max-old-space-size=6144 "$study/study.mjs" $Task $Stage $Revision
        if ($LASTEXITCODE) { throw 'Comparable loss study failed' }
      } finally { Pop-Location }
    }
    $a = "$run/main/research/runs/E371/main"
    $b = "$run/replay/research/runs/E371/replay"
    $check=@('receipt.json','results.json')
    if ($Task -eq 'train') { $check += 'reference.json.gz' }
    foreach ($file in $check) {
      $sha = (Get-FileHash -LiteralPath "$a/$file").Hash
      if ($sha -ne (Get-FileHash -LiteralPath "$b/$file").Hash) { throw "Replay mismatch in $file" }
      Write-Output "$file $sha"
    }
    @'
  const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
  const [ref,task,a,b]=process.argv.slice(2);
  function verify(dir,stage) {
    const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(dir+'/'+f)).digest('hex');
    const r=JSON.parse(fs.readFileSync(dir+'/run.json','utf8'));
    assert.equal(r.revision,ref);
    assert.equal(r.stage,stage);
    assert.equal(r.task,task);
    assert.equal(r.command,'node --max-old-space-size=6144 research/experiments/E371-comparable-loss/study.mjs '+task+' '+stage+' '+ref);
    assert.equal(r.result,sha('results.json'));
    assert.equal(r.receipt,sha('receipt.json'));
    if(task==='train'){
      const raw=require('node:zlib').gunzipSync(fs.readFileSync(dir+'/reference.json.gz'));
      assert.equal(r.reference.sha256,sha('reference.json.gz'));
      assert.equal(r.reference.uncompressedSha256,crypto.createHash('sha256').update(raw).digest('hex'));
    }
    delete r.stage;
    delete r.command;
    delete r.durationMs;
    return r;
  }
  assert.deepEqual(verify(a,'main'),verify(b,'replay'));
'@ | node - $Revision $Task $a $b
    if ($LASTEXITCODE) { throw 'Run record mismatch' }
    if ($Task -eq 'train') {
      $trainChecks=@{main=@{};replay=@{}}
      foreach ($Stage in 'main','replay') {
        foreach ($filename in ($check + 'run.json')) {
          $trainChecks[$Stage][$filename]=(Get-FileHash -LiteralPath "$run/$Stage/research/runs/E371/$Stage/$filename").Hash
        }
      }
    }
    Write-Output $a
    Write-Output $b
  }
  $control=Get-Content -Raw -LiteralPath "$root/control/main/research/runs/E371/main/results.json" | ConvertFrom-Json
  $human=Get-Content -Raw -LiteralPath "$root/human/main/research/runs/E371/main/results.json" | ConvertFrom-Json
  Write-Output ("All screens passed: "+($control.controlScreen.pass -and $human.humanScreen.pass))
} finally {
  $env:E281_SOURCE=$oldSource
  $process.ProcessorAffinity=$oldAffinity
}
