param(
  [string]$AppPath = ""
)
$ErrorActionPreference = 'Stop'

if (-not $AppPath) {
  $candidates = @(
    (Join-Path $env:LOCALAPPDATA 'Programs\deepai-code-desktop'),
    (Join-Path $env:PROGRAMFILES 'deepai-code-desktop'),
    (Join-Path ${env:ProgramFiles(x86)} 'deepai-code-desktop')
  )
  foreach ($c in $candidates) {
    if ($c -and (Test-Path (Join-Path $c 'resources'))) { $AppPath = $c; break }
  }
}
if (-not $AppPath -or -not (Test-Path $AppPath)) { throw '未找到安装目录，请用 -AppPath 指定' }

$res = Join-Path $AppPath 'resources'
$asar = Join-Path $res 'app.asar'
$bak = Join-Path $res 'app.asar.bak'
$appDir = Join-Path $res 'app'

$procs = Get-Process -Name 'DeepAI Code' -ErrorAction SilentlyContinue
if ($procs) { Write-Host '[汉化] 正在关闭 DeepAI Code...'; $procs | Stop-Process -Force; Start-Sleep -Seconds 2 }

if (Test-Path $appDir) { Remove-Item -LiteralPath $appDir -Recurse -Force; Write-Host '[汉化] 已删除 resources\app' }

if (-not (Test-Path $asar) -and (Test-Path $bak)) {
  Copy-Item -LiteralPath $bak -Destination $asar
  Write-Host '[汉化] 已从 app.asar.bak 还原 app.asar'
}

if (Test-Path $bak) { Write-Host '[汉化] 备份仍保留在 resources\app.asar.bak（不需要可自行删除）' }
Write-Host '卸载完成：已恢复原版英文界面。' -ForegroundColor Green
