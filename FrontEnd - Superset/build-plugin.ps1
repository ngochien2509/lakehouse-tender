# Build superset-frontend 6.1.0 + plugin Newtecons BarBreaks trong docker node:22.
# Copy source VAO container (fs linux) de ne IO cham cua bind-mount Windows.
# Output: FrontEnd - Superset\custom-assets\ (overlay /app/superset/static/assets).
$ErrorActionPreference = "Continue"
$root = Split-Path $PSScriptRoot -Parent
$fe = "$root\.superset-src\superset-frontend"
$plugin = "$root\FrontEnd - Superset\plugin-chart-newtecons-barbreaks"
$log = "$root\FrontEnd - Superset\build-plugin.log"
function Log($m) { "$(Get-Date -Format 'HH:mm:ss') $m" | Tee-Object -FilePath $log -Append }

Log "=== build-plugin start ==="
robocopy $plugin "$fe\plugins\plugin-chart-newtecons-barbreaks" /MIR /NFL /NDL /NJH /NJS | Out-Null
python "$root\FrontEnd - Superset\patch_superset_src.py"
if ($LASTEXITCODE -ne 0) { Log "patch FAIL"; exit 1 }
Log "source patched"

docker rm -f ss-build 2>$null | Out-Null
docker run -d --name ss-build -e NODE_OPTIONS=--max-old-space-size=12288 node:22 sleep infinity | Out-Null
# webpack config Superset require simple-zstd -> can binary zstd trong OS
docker exec ss-build bash -lc 'apt-get update -qq > /dev/null && apt-get install -y -qq zstd > /dev/null; zstd --version'
if ($LASTEXITCODE -ne 0) { Log "apt zstd FAIL"; exit 1 }
Log "copy source -> container (vai phut)..."
docker cp "$root\.superset-src\." ss-build:/app
if ($LASTEXITCODE -ne 0) { Log "docker cp FAIL"; exit 1 }

# npm install (KHONG dung npm ci - lock file chua co plugin moi -> ci fail EUSAGE).
# 'rc=$?; ...; exit $rc' de exit code that cua npm khong bi tail che mat.
Log "npm install (10-20p)..."
docker exec ss-build bash -lc 'cd /app/superset-frontend && npm install --no-audit --no-fund > /tmp/ci.log 2>&1; rc=$?; tail -12 /tmp/ci.log; exit $rc'
if ($LASTEXITCODE -ne 0) { Log "npm install FAIL - xem: docker exec ss-build cat /tmp/ci.log"; exit 1 }
Log "npm install OK"

Log "npm run build (webpack production, 15-40p)..."
docker exec ss-build bash -lc 'cd /app/superset-frontend && npm run build > /tmp/build.log 2>&1; rc=$?; tail -25 /tmp/build.log; exit $rc'
if ($LASTEXITCODE -ne 0) { Log "webpack FAIL - xem: docker exec ss-build cat /tmp/build.log"; exit 1 }
Log "webpack OK"

Remove-Item "$root\FrontEnd - Superset\custom-assets" -Recurse -Force -ErrorAction SilentlyContinue
docker cp ss-build:/app/superset/static/assets "$root\FrontEnd - Superset\custom-assets"
$n = (Get-ChildItem "$root\FrontEnd - Superset\custom-assets" -Recurse -File -ErrorAction SilentlyContinue | Measure-Object).Count
Log "assets extracted: $n files"
if ($n -lt 50) { Log "FAIL: qua it assets ($n) - giu container ss-build de debug"; exit 1 }
docker rm -f ss-build | Out-Null
Log "=== build-plugin done ==="
