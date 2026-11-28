param(
  [string]$AppPath = "",
  [switch]$NoStart
)
$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$marker = '// ==== DeepAI Code ZH-CN patch ===='

function Write-Step($msg) { Write-Host "[汉化] $msg" }

# 1. 定位安装目录
if (-not $AppPath) {
  $candidates = @(
    (Join-Path $env:LOCALAPPDATA 'Programs\deepai-code-desktop'),
    (Join-Path $env:PROGRAMFILES 'deepai-code-desktop'),
    (Join-Path ${env:ProgramFiles(x86)} 'deepai-code-desktop')
  )
  foreach ($c in $candidates) {
    if ($c -and (Test-Path (Join-Path $c 'resources\app.asar'))) { $AppPath = $c; break }
    if ($c -and (Test-Path (Join-Path $c 'resources\app.asar.bak'))) { $AppPath = $c; break }
  }
}
if (-not $AppPath -or -not (Test-Path $AppPath)) {
  throw "未找到 DeepAI Code 安装目录，请用 -AppPath 指定（例如 -AppPath 'C:\Users\你\AppData\Local\Programs\deepai-code-desktop'）"
}
$res = Join-Path $AppPath 'resources'
$exe = Join-Path $AppPath 'DeepAI Code.exe'
if (-not (Test-Path $exe)) { throw "安装目录里没有 'DeepAI Code.exe'：$AppPath" }
Write-Step "安装目录：$AppPath"

# 2. 关闭正在运行的客户端
$procs = Get-Process -Name 'DeepAI Code' -ErrorAction SilentlyContinue
if ($procs) { Write-Step '正在关闭 DeepAI Code...'; $procs | Stop-Process -Force; Start-Sleep -Seconds 2 }

$asar = Join-Path $res 'app.asar'
$bak  = Join-Path $res 'app.asar.bak'
$unpacked = Join-Path $res 'app.asar.unpacked'
$appDir = Join-Path $res 'app'

# 3. 备份原始包（只备份一次，保证备份始终是原版）
if (Test-Path $asar) {
  if (-not (Test-Path $bak)) { Copy-Item -LiteralPath $asar -Destination $bak; Write-Step '已备份 app.asar -> app.asar.bak' }
}
if (-not (Test-Path $bak)) { throw "找不到 app.asar 或其备份，安装目录可能不对：$res" }

# 4. 清理旧的解包目录（含自动更新后残留的旧目录）
if (Test-Path $appDir) { Remove-Item -LiteralPath $appDir -Recurse -Force; Write-Step '已清理旧的 resources\app' }

# 5. 用应用自带 Electron 作为 Node 解包（无需另装 Node.js）
Write-Step '正在解包 app.asar（约 2500 个文件，需十几秒）...'
$env:ELECTRON_RUN_AS_NODE = '1'
$src = $bak
$unp = if (Test-Path $unpacked) { $unpacked } else { $null }
& $exe (Join-Path $here 'extract-asar.js') $src $appDir '' $unp 2>&1 | ForEach-Object { if ($_ -match '^done:') { Write-Step $_ } }
Remove-Item Env:\ELECTRON_RUN_AS_NODE -ErrorAction SilentlyContinue
if (-not (Test-Path (Join-Path $appDir 'apps\desktop\dist-electron\preload.cjs'))) {
  throw '解包失败：没有生成 preload.cjs，请检查安装目录或反馈问题'
}
Write-Step '解包完成'

# 6. 注入中文翻译层
$preload = Join-Path $appDir 'apps\desktop\dist-electron\preload.cjs'
$preloadOrig = "$preload.orig"
if (-not (Test-Path $preloadOrig)) { Copy-Item -LiteralPath $preload -Destination $preloadOrig }
$content = Get-Content -LiteralPath $preloadOrig -Raw
if ($content.Contains($marker)) { throw '原始 preload 已被污染，请先执行 uninstall.ps1 恢复后再安装' }
$zh = Get-Content -LiteralPath (Join-Path $here 'zh-cn.js') -Raw
$patched = $content + "`n" + $marker + "`n;(function(){try{" + $zh + "}catch(e){}})();`n"
[System.IO.File]::WriteAllText($preload, $patched, (New-Object System.Text.UTF8Encoding($false)))
Write-Step '已注入中文翻译层（preload.cjs）'

# 7. 收尾
if (-not $NoStart) {
  Write-Step '正在启动 DeepAI Code...'
  Start-Process -FilePath $exe
}
Write-Host ''
Write-Host '安装完成：界面已切换为中文。卸载请运行 uninstall.ps1。' -ForegroundColor Green
Write-Host '提示：应用自动更新后需要重新运行本脚本。'
