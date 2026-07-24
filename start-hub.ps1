# HUB auto-start + auto-heal (BIM02) — chạy bởi Scheduled Task "HUB-AutoStart" (RunLevel Highest) khi logon.
# Thứ tự quan trọng: restart vmcompute + WslService TRƯỚC khi Docker Desktop import distro
# (heal lỗi WSL 0x80070569 "logon type not granted" — docker/for-win#14550),
# rồi engine + containers Superset, FastAPI :8000, Next.js :3000.

$log = "D:\59.DE01-BTL\start-hub.log"
function Log($m) { "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')  $m" | Add-Content $log }

Log "=== start-hub ==="

try {
  Restart-Service vmcompute -Force -ErrorAction Stop
  Restart-Service WslService -Force -ErrorAction Stop
  Log "vmcompute + WslService restarted (heal 0x80070569)"
} catch {
  Log "service restart FAIL (can quyen admin?): $_"
}

if (-not (Get-Process "Docker Desktop" -ErrorAction SilentlyContinue)) {
  Start-Process "C:\Program Files\Docker\Docker\Docker Desktop.exe"
  Log "Docker Desktop launched"
}

$engineUp = $false
foreach ($i in 1..36) {
  Start-Sleep -Seconds 5
  $v = docker version --format "{{.Server.Version}}" 2>$null
  if ($v) { Log "engine up sau $($i*5)s (server $v)"; $engineUp = $true; break }
}
if (-not $engineUp) { Log "engine KHONG len sau 180s" }

if ($engineUp) {
  docker start superset-db 2>$null | Out-Null
  Start-Sleep -Seconds 5
  docker start superset superset-mcp 2>$null | Out-Null
  Log "superset containers started (policy unless-stopped tu keo lan sau)"
}

if (-not (Get-NetTCPConnection -State Listen -LocalPort 8000 -ErrorAction SilentlyContinue)) {
  Start-Process python -ArgumentList "-m","uvicorn","app.main:app","--host","0.0.0.0","--port","8000" `
    -WorkingDirectory "D:\59.DE01-BTL\backend" -WindowStyle Hidden
  Log "FastAPI :8000 started"
} else { Log "FastAPI :8000 da chay" }

if (-not (Get-NetTCPConnection -State Listen -LocalPort 3000 -ErrorAction SilentlyContinue)) {
  Start-Process cmd -ArgumentList "/c","npm","run","dev" `
    -WorkingDirectory "D:\59.DE01-BTL\frontend" -WindowStyle Hidden
  Log "Next.js :3000 started"
} else { Log "Next.js :3000 da chay" }

Log "=== done ==="
