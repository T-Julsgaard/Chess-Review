# From the repository root. Two sequential independent role-specific exports.
param(
  [Parameter(Mandatory=$true)][ValidatePattern('^[0-9a-f]{40}$')][string]$Revision
)
$ErrorActionPreference='Stop'
$study='research/experiments/E384-recent-comparison'
$root=Join-Path $PWD.Path ('research/runs/E384/'+[guid]::NewGuid().ToString('N'))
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
  $paths += @('research/experiments/E355-peer-transfer','research/experiments/E350-peer-tails')
  New-Item -ItemType Directory -Path $root | Out-Null
  $verified=@{main=@{};replay=@{}}
  foreach ($Task in 'transfer','legal') {
    $run=Join-Path $root $Task
    New-Item -ItemType Directory -Path $run | Out-Null
    $scope=@($paths)
    if ($Task -eq 'legal') {
      $scope+=@('research/experiments/E335-peer-confirmation','research/datasets/D026-fresh-confirmation')
    }
    $tree=git ls-tree -r --name-only $Revision -- $scope
    if ($LASTEXITCODE) { throw 'Cannot enumerate frozen inputs' }
    $files=@(foreach ($path in $tree) {
      if ($path -like "$study/*" -and $path -match '\.json') { continue }
      if ($Task -eq 'transfer' -and $path -match '/(E335|D026)-') { continue }
      if ($path -match '/E325-[^/]+/.*\.json' -and $path -notmatch '/features(-replay|-results)?\.json$') { continue }
      if ($path -match '/E(330|350)-[^/]+/.*\.json' -and $path -notmatch '/train(-replay|-results)?\.json$') { continue }
      if ($path -match '\.gz$') {
        $allow=$path -match '/D018-independent-ranks/test\.json\.gz$'
        if ($Task -eq 'transfer') {
          $allow=$allow -or $path -match '/D017-longer-history/development\.json\.gz$|/D018-independent-ranks/test-nodes1[89]\.json\.gz$'
        } else {
          $allow=$allow -or $path -match '/D025-population-histories/roster\.json\.gz$|/D026-fresh-confirmation/(roster|test|test-nodes19)\.json\.gz$'
        }
        if (!$allow) { continue }
      }
      $path
    })
    $expected=if($Task -eq 'transfer'){4}else{5}
    if (@($files -match '\.gz$').Count -ne $expected) { throw 'Unexpected archive set' }
    foreach ($Stage in 'main','replay') {
      npm.cmd --prefix $env:E281_SOURCE run research:preflight -- D001 D002 --purpose test | Select-String 'passed|purpose|artifactCount'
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
      $here="$export/research/runs/E384"
      if ($Task -eq 'transfer') {
        New-Item -ItemType Directory -Path "$export/research/runs/E297" -Force | Out-Null
        Copy-Item -LiteralPath 'research/runs/E297/prior.json.gz' -Destination "$export/research/runs/E297/prior.json.gz"
        $frames="$export/research/runs/E299/frames"
        New-Item -ItemType Directory -Path $frames -Force | Out-Null
        Get-ChildItem -LiteralPath 'research/runs/E299/frames' -Filter '*.zst' -File | Copy-Item -Destination $frames
      } else {
        foreach ($slot in 'main','replay') {
          $location="$here/transfer/$slot"
          New-Item -ItemType Directory -Path $location -Force | Out-Null
          foreach ($name in 'run.json','receipt.json','results.json') {
            Copy-Item -LiteralPath "$root/transfer/$slot/research/runs/E384/$slot/$name" -Destination "$location/$name"
            if ((Get-FileHash -LiteralPath "$location/$name").Hash -ne $verified[$slot][$name]) { throw 'D018 record changed' }
          }
        }
      }
      Write-Output $export
      Push-Location $export
      try {
        node --test --test-concurrency=1 "$study/study.test.mjs"
        if ($LASTEXITCODE) { throw 'Synthetic checks failed' }
        node --max-old-space-size=6144 "$study/study.mjs" $Task $Stage $Revision
        if ($LASTEXITCODE) { throw 'Recent comparison failed' }
      } finally { Pop-Location }
    }
    $a="$run/main/research/runs/E384/main"
    $b="$run/replay/research/runs/E384/replay"
    node "$run/main/$study/proof.mjs" $a $b $Revision $Task
    if ($LASTEXITCODE) { throw 'Replay mismatch' }
    if ($Task -eq 'transfer') {
      foreach ($slot in 'main','replay') {
        foreach ($name in 'run.json','receipt.json','results.json') {
          $verified[$slot][$name]=(Get-FileHash -LiteralPath "$run/$slot/research/runs/E384/$slot/$name").Hash
        }
      }
    }
    Write-Output $a
    Write-Output $b
    if ($Task -eq 'transfer') {
      $out=Get-Content -Raw -LiteralPath "$a/results.json" | ConvertFrom-Json
      if ($out.screen.pass -ne $true) {
        Write-Output 'D018 transfer did not pass. D026 remains closed.'
        break
      }
    }
  }
} finally {
  $env:E281_SOURCE=$oldSource
  $process.ProcessorAffinity=$oldAffinity
}
