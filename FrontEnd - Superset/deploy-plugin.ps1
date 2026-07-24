# Deploy custom-assets (da build boi build-plugin.ps1) vao image superset-lakehouse.
# Idempotent: patch Dockerfile COPY layer 1 lan, compose build + up, poll health.
$ErrorActionPreference = "Continue"
$dir = "D:\59.DE01-BTL\FrontEnd - Superset"
$log = "$dir\build-plugin.log"
function Log($m) { "$(Get-Date -Format 'HH:mm:ss') $m" | Tee-Object -FilePath $log -Append }

if (-not (Test-Path "$dir\custom-assets")) { Log "FAIL: chua co custom-assets (chay build-plugin.ps1 truoc)"; exit 1 }

$df = Get-Content "$dir\Dockerfile" -Raw
if ($df -notmatch "custom-assets") {
    Add-Content "$dir\Dockerfile" "`n# Overlay frontend assets build tu source 6.1.0 + plugin Newtecons BarBreaks"
    Add-Content "$dir\Dockerfile" "COPY custom-assets/ /app/superset/static/assets/"
    Log "Dockerfile: COPY layer added"
} else { Log "Dockerfile: da co COPY layer" }

Set-Location $dir
# 'build: .' nam o service init, KHONG phai service superset -> build tat ca
docker compose build 2>&1 | Select-Object -Last 4
if ($LASTEXITCODE -ne 0) { Log "compose build FAIL"; exit 1 }
docker compose up -d 2>&1 | Select-Object -Last 4
foreach ($i in 1..36) {
    Start-Sleep -Seconds 5
    try {
        $h = Invoke-WebRequest "http://localhost:8088/health" -UseBasicParsing -TimeoutSec 5
        if ($h.StatusCode -eq 200) { Log "superset healthy sau $($i*5)s"; break }
    } catch {}
}
Log "=== deploy done - tao chart bang create_barbreaks_chart.py ==="
