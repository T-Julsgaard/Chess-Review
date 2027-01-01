# From the repository root. Two sequential independent role-specific exports.
param(
  [Parameter(Mandatory=$true)][ValidatePattern('^[0-9a-f]{32}$')][string]$ReferenceRun,
  [Parameter(Mandatory=$true)][ValidatePattern('^[0-9a-f]{40}$')][string]$Revision
)
$ErrorActionPreference='Stop'
$study='research/experiments/E381-peer-tails'
$root=Join-Path $PWD.Path ('research/runs/E381/'+[guid]::NewGuid().ToString('N'))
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
  'research/experiments/E281-paired-accuracy/panel.mjs','research/experiments/E281-paired-accuracy/collect.mjs',$study)
  $paths += @('research/experiments/E304-under-800','research/experiments/E303-beginner-evidence','research/datasets/D020-under-800','research/experiments/E299-independent-ranks','research/experiments/E302-zero-opportunity','research/datasets/D019-beginner-evidence','research/experiments/E298-performance-loss','research/datasets/D018-independent-ranks','research/datasets/D010-beginner-training','research/datasets/D017-longer-history','research/experiments/E296-protect-strength','research/experiments/E297-longer-history')
  $paths += @('research/experiments/E315-moves-recognition','research/experiments/E314-fresh-800','research/experiments/E311-sf19-peers')
  $paths += @('research/experiments/E312-gradual-peers','research/experiments/E313-narrow-peers','analysis.js')
  $paths += @('research/datasets/D021-fresh-800','research/datasets/D022-beginner-intervals','research/experiments/E316-rating-spread')
  $paths += @('research/experiments/E317-beginner-intervals')
  $paths += @('research/experiments/E318-sf19-bands','research/datasets/D023-sf19-bands','research/datasets/D024-history-calibration')
  $paths += @('research/experiments/E377-broad-tails','research/experiments/E371-comparable-loss','research/experiments/E369-choice-evidence',
    'research/experiments/E355-peer-transfer','research/experiments/E350-peer-tails',
    'research/experiments/E348-response-attribution','research/experiments/E341-move-response/metrics.mjs')
  $refs=@{}
  foreach ($Stage in 'main','replay') {
    $file="research/runs/E371/$ReferenceRun/train/$Stage/research/runs/E371/$Stage/reference.json.gz"
    $refs[$Stage]=(Resolve-Path -LiteralPath $file).Path
  }
  $refHash=(Get-FileHash -LiteralPath $refs.main).Hash
  if ($refHash -ne (Get-FileHash -LiteralPath $refs.replay).Hash) { throw 'E371 reference mismatch' }
  New-Item -ItemType Directory -Path $root | Out-Null
  $verified=@{main=@{};replay=@{}}
  foreach ($Task in 'train','test') {
    $run=Join-Path $root $Task
    New-Item -ItemType Directory -Path $run | Out-Null
    $scope=@($paths)
    if ($Task -eq 'test') {
      $scope+=@('research/experiments/E335-peer-confirmation','research/datasets/D026-fresh-confirmation',
        'research/experiments/E340-peer-perfect')
    }
    $tree=git ls-tree -r --name-only $Revision -- $scope
    if ($LASTEXITCODE) { throw 'Cannot enumerate frozen inputs' }
    $files=@(foreach ($path in $tree) {
      if ($path -like "$study/*" -and $path -match '\.json') { continue }
      if ($Task -eq 'train' -and $path -match '/(E335|D026)-') { continue }
      if ($Task -eq 'train' -and $path -match '/E(369|371)-[^/]+/(human|control).*\.json$') { continue }
      if ($Task -eq 'train' -and $path -match '/E377-broad-tails/test.*\.json$') { continue }
      if ($path -match '/E325-[^/]+/.*\.json' -and $path -notmatch '/features(-replay|-results)?\.json$') { continue }
      if ($path -match '/E330-[^/]+/.*\.json' -and $path -notmatch '/train(-replay|-results)?\.json$') { continue }
      if ($path -match '\.gz$') {
        $allow=$path -match '/D017-longer-history/development\.json\.gz$|/D025-population-histories/roster\.json\.gz$'
        if ($Task -eq 'train') {
          $allow=$allow -or $path -match '/D025-population-histories/(cal|fit)(-nodes19)?\.json\.gz$'
        } else {
          $allow=$allow -or $path -match '/D026-fresh-confirmation/(roster|test|test-nodes19)\.json\.gz$'
        }
        if (!$allow) { continue }
      }
      $path
    })
    $expected=if($Task -eq 'train'){6}else{5}
    if (@($files -match '\.gz$').Count -ne $expected) { throw 'Unexpected archive set' }
    foreach ($Stage in 'main','replay') {
      npm.cmd --prefix $env:E281_SOURCE run research:preflight -- D001 D002 --purpose $Task | Select-String 'passed|purpose|artifactCount'
      if ($LASTEXITCODE) { throw 'Role preflight failed' }
      $export=Join-Path $run $Stage
      New-Item -ItemType Directory -Path $export | Out-Null
      $tar="$export.tar"
      for ($i=0; $i -lt $files.Count; $i+=100) {
        $batch=$files[$i..([Math]::Min($i+99,$files.Count-1))]
        git archive --format=tar -o $tar $Revision -- $batch
        if ($LASTEXITCODE) { throw 'Archive failed' }
        tar.exe -xf $tar -C $export
        if ($LASTEXITCODE) { throw 'Extraction failed' }
      }
      $here="$export/research/runs/E381"
      New-Item -ItemType Directory -Path "$here/reference" -Force | Out-Null
      foreach ($slot in 'main','replay') {
        $dest="$here/reference/$slot.json.gz"
        Copy-Item -LiteralPath $refs[$slot] -Destination $dest
        if ((Get-FileHash -LiteralPath $dest).Hash -ne $refHash) { throw 'Changed reference' }
        if ($Task -eq 'test') {
          $location="$here/june/$slot"
          New-Item -ItemType Directory -Path $location -Force | Out-Null
          foreach ($name in 'run.json','receipt.json','results.json','peers.json.gz') {
            Copy-Item -LiteralPath "$root/train/$slot/research/runs/E381/$slot/$name" -Destination "$location/$name"
            if ((Get-FileHash -LiteralPath "$location/$name").Hash -ne $verified[$slot][$name]) { throw 'June record changed' }
          }
        }
      }
      Write-Output $export
      Push-Location $export
      try {
        node --test --test-concurrency=1 "$study/study.test.mjs"
        if ($LASTEXITCODE) { throw 'Synthetic checks failed' }
        node --max-old-space-size=6144 "$study/study.mjs" $Task $Stage $Revision
        if ($LASTEXITCODE) { throw 'Peers tail study failed' }
      } finally { Pop-Location }
    }
    $a="$run/main/research/runs/E381/main"
    $b="$run/replay/research/runs/E381/replay"
    node "$run/main/$study/proof.mjs" $a $b $Revision $Task
    if ($LASTEXITCODE) { throw 'Replay mismatch' }
    if ($Task -eq 'train') {
      foreach ($slot in 'main','replay') {
        foreach ($name in 'run.json','receipt.json','results.json','peers.json.gz') {
          $verified[$slot][$name]=(Get-FileHash -LiteralPath "$run/$slot/research/runs/E381/$slot/$name").Hash
        }
      }
    }
    Write-Output $a
    Write-Output $b
    if ($Task -eq 'train') {
      $june=Get-Content -Raw -LiteralPath "$a/results.json" | ConvertFrom-Json
      if ($june.screen.pass -ne $true) {
        Write-Output 'June did not clear feasibility. July remains closed.'
        break
      }
    }
  }
} finally {
  $env:E281_SOURCE=$oldSource
  $process.ProcessorAffinity=$oldAffinity
}
