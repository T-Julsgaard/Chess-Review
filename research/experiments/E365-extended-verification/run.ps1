param(
  [Parameter(Mandatory=$true)][ValidatePattern('^[0-9a-f]{40}$')][string]$Revision,
  [Parameter(Mandatory=$true)][ValidatePattern('^[0-9a-f]{16}$')][string]$Pair,
  [ValidateSet('Run','Continue','Pause')][string]$Mode='Run',
  [ValidatePattern('^[0-9a-f]{16}$')][string]$RunId
)
$ErrorActionPreference='Stop'
$study='research/experiments/E365-extended-verification'
$base='c4c1b959b6c408bb34618f09d3e18a791677d013'
$expected='d343cc3b4b1549757ea0f787dfc7d70fe8180e304a751a94a4eb9da31ea3d062'
if (-not $RunId) {
  if ($Mode -ne 'Run') { throw 'Existing RunId required' }
  $RunId=[guid]::NewGuid().ToString('N').Substring(0,16)
}
Write-Output "E365 RunId $RunId"
$run=Join-Path $PWD.Path "research/runs/E365/$RunId"
$origin=Join-Path $PWD.Path "research/runs/E351/$Pair"
if ((Get-Content -LiteralPath "$origin/revision.txt") -cne $base) { throw 'Registration revision mismatch' }
$ref=git rev-parse --verify "$($Revision)^{commit}"
if ($LASTEXITCODE -or $ref -cne $Revision) { throw 'Amendment revision mismatch' }
git merge-base --is-ancestor $base $Revision
if ($LASTEXITCODE) { throw 'Missing registration revision' }
if ($Mode -eq 'Run') {
  New-Item -ItemType Directory -Path $run | Out-Null
  Set-Content -LiteralPath "$run/identity.txt" -Value "$Pair $Revision" -Encoding ascii
}
if ((Get-Content -LiteralPath "$run/identity.txt") -cne "$Pair $Revision") { throw 'Wrong study pair' }
if ($Mode -eq 'Pause') {
  Set-Content -LiteralPath "$run/state.txt" -Value 'pause' -Encoding ascii
  Write-Output 'Wait for exit before resuming.'
  return
}
$oldSource=$env:E281_SOURCE
$oldGit=$env:GIT_DIR
$lock=[IO.File]::Open((Join-Path $PWD.Path 'research/runs/E365/active.lock'),'OpenOrCreate','ReadWrite','None')
try {
  $env:E281_SOURCE=if ($oldSource) { (Resolve-Path $oldSource).Path } else { (Resolve-Path 'scratch/verify-d001-qJi4j5').Path }
  $gitDir=git rev-parse --absolute-git-dir
  if ($LASTEXITCODE) { throw 'Missing Git directory' }
  Set-Content -LiteralPath "$run/state.txt" -Value 'run' -Encoding ascii
  function Invoke-StudyAdmission {
    npm.cmd --prefix $env:E281_SOURCE run research:preflight -- D001 D002 --purpose test | Select-String 'passed|purpose|artifactCount'
    if ($LASTEXITCODE) { throw 'Preflight failed' }
  }
  Invoke-StudyAdmission
  $a="$run/main/research/runs/E365/main"
  $b="$run/replay/research/runs/E365/replay"
  $sourceA="$origin/main/research/runs/E351/main"
  $sourceB="$origin/replay/research/runs/E351/replay"
  node "$study/audit.mjs" register $base $expected $sourceA $sourceB $Revision
  if ($LASTEXITCODE) { throw 'Inherited registration audit failed' }
  if ($Mode -eq 'Run') {
    # Use the old exports as file lists only. All code comes from Git objects.
    $tree=git ls-tree -r --name-only $base
    if ($LASTEXITCODE) { throw 'Tree enumeration failed' }
    $files=@(foreach ($path in $tree) {
      if ([IO.File]::Exists("$origin/main/$path")) {
        if (-not [IO.File]::Exists("$origin/replay/$path")) { throw 'Unequal source file lists' }
        $path
      }
    })
    if ($files.Count -lt 234) { throw 'Incomplete source export' }
    foreach ($stage in 'main','replay') {
      $export="$run/$stage"
      New-Item -ItemType Directory -Path $export | Out-Null
      for ($i=0; $i -lt $files.Count; $i+=100) {
        $batch=$files[$i..([Math]::Min($i+99,$files.Count-1))]
        git archive --format=tar -o "$export.tar" $base -- $batch
        if ($LASTEXITCODE) { throw 'Archive failed' }
        tar.exe -xf "$export.tar" -C $export
        if ($LASTEXITCODE) { throw 'Extraction failed' }
      }
      git archive --format=tar -o "$export.tar" $Revision -- $study
      if ($LASTEXITCODE) { throw 'Amendment archive failed' }
      tar.exe -xf "$export.tar" -C $export
      if ($LASTEXITCODE) { throw 'Amendment extraction failed' }
      $src="$origin/$stage/research/runs/E351/$stage"
      $dst="$export/research/runs/E365/$stage"
      New-Item -ItemType Directory -Path $dst -Force | Out-Null
      foreach ($file in 'registration.json','registration-run.json','code.json','receipt.json','cases.json.gz') {
        Copy-Item -LiteralPath "$src/$file" -Destination $dst
      }
      foreach ($file in 'binding.json','deeper.json.gz','queries','app') {
        if (Test-Path -LiteralPath "$src/$file") { Copy-Item -LiteralPath "$src/$file" -Destination $dst -Recurse }
      }
    }
  }
  node "$run/main/$study/audit.mjs" register $base $expected $a $b $Revision
  if ($LASTEXITCODE) { throw 'Exported registration audit failed' }
  foreach ($stage in 'main','replay') {
    Invoke-StudyAdmission
    Push-Location "$run/$stage"
    try {
      $env:GIT_DIR=$gitDir
      node --test --test-concurrency=1 "$study/controls.test.mjs" 'research/experiments/E351-july-awards/controls.test.mjs'
      if ($LASTEXITCODE) { throw 'Synthetic checks failed' }
      if (-not (Test-Path -LiteralPath "research/runs/E365/$stage/run.json")) {
        node --max-old-space-size=6144 "$study/study.mjs" $stage $Revision
        if ($LASTEXITCODE) { throw 'Extended verification stopped' }
      }
    } finally { $env:GIT_DIR=$oldGit; Pop-Location }
  }
  foreach ($file in 'extension.json','code.json','receipt.json','registration.json','cases.json.gz','cost.json','results.json','deeper.json.gz','observations.json.gz') {
    $sha=(Get-FileHash -LiteralPath "$a/$file").Hash
    if ($sha -cne (Get-FileHash -LiteralPath "$b/$file").Hash) { throw "Replay mismatch in $file" }
    Write-Output "$file $sha"
  }
  node "$run/main/$study/audit.mjs" run $base $expected $a $b $Revision
  if ($LASTEXITCODE) { throw 'Replay integrity check failed' }
  Write-Output $a
  Write-Output $b
} finally {
  $lock.Dispose()
  $env:E281_SOURCE=$oldSource
  $env:GIT_DIR=$oldGit
}
