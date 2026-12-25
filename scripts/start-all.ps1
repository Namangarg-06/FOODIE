$ErrorActionPreference = "Continue"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

# Clear VS Code Node debugger hooks so pnpm child processes do not hit spawn EPERM
Remove-Item Env:\NODE_OPTIONS -ErrorAction SilentlyContinue
Remove-Item Env:\VSCODE_INSPECTOR_OPTIONS -ErrorAction SilentlyContinue

Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "   BiteRoute - All-in-One Setup & Launcher" -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Cyan

# 1. Check Node.js
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "[ERROR] Node.js not found! Install Node.js LTS from https://nodejs.org" -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}

# 2. Check / auto-install pnpm (call pnpm.cmd directly on Windows to avoid sh/spawn issues)
$pnpmBin = $null
if (Get-Command pnpm.cmd -ErrorAction SilentlyContinue) {
    $pnpmBin = (Get-Command pnpm.cmd -ErrorAction SilentlyContinue).Source
} elseif (Get-Command pnpm -ErrorAction SilentlyContinue) {
    $pnpmBin = (Get-Command pnpm -ErrorAction SilentlyContinue).Source
} else {
    Write-Host "[Setup] pnpm missing - installing pnpm@9.15.0 automatically..." -ForegroundColor Yellow
    & npm.cmd install -g pnpm@9.15.0
    $npmPrefix = (& npm.cmd config get prefix).Trim()
    if ($npmPrefix -and (Test-Path "$npmPrefix\pnpm.cmd")) {
        $env:Path = "$npmPrefix;$env:Path"
        $pnpmBin = "$npmPrefix\pnpm.cmd"
        Write-Host "[Setup] pnpm installed successfully!" -ForegroundColor Green
    } else {
        Write-Host "[ERROR] Could not locate pnpm.cmd after install." -ForegroundColor Red
        Read-Host "Press Enter to exit"
        exit 1
    }
}

# 3. Create .env if missing
if (-not (Test-Path ".env")) {
    Copy-Item ".env.example" ".env"
    Write-Host "[1/5] Created .env from .env.example" -ForegroundColor Green
} else {
    Write-Host "[1/5] .env already exists" -ForegroundColor Green
}

# 4. Start Docker infrastructure directly (no pnpm lifecycle spawn needed!)
if (Get-Command docker -ErrorAction SilentlyContinue) {
    Write-Host "[2/5] Starting Docker services (Postgres, Redis, MinIO, Mailpit)..." -ForegroundColor Yellow
    & docker compose -f "infra/docker-compose.yml" up -d
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[WARNING] Docker did not start. Open Docker Desktop if you need local Postgres/Redis/MinIO/Mailpit." -ForegroundColor Yellow
    }
} else {
    Write-Host "[WARNING] Docker not installed - skipping local containers." -ForegroundColor Yellow
}

# 5. Install dependencies (only if node_modules missing)
if (-not (Test-Path "node_modules")) {
    Write-Host "[3/5] Installing project dependencies (first time may take a few minutes)..." -ForegroundColor Yellow
    & $pnpmBin install
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[ERROR] pnpm install failed. Check the error above (or pause antivirus temporarily)." -ForegroundColor Red
        Read-Host "Press Enter to exit"
        exit 1
    }
} else {
    Write-Host "[3/5] node_modules already present" -ForegroundColor Green
}

# 6. Prisma generate + migrate (avoid unnecessary pnpm lifecycle wrapping where possible)
Write-Host "[4/5] Preparing Prisma Client & Database..." -ForegroundColor Yellow
Push-Location "$root\packages\db"
& $pnpmBin exec prisma generate
if (-not (Test-Path "prisma\migrations")) {
    & $pnpmBin exec prisma migrate dev --name init_biteroute
} else {
    & $pnpmBin exec prisma migrate deploy
}
Pop-Location

# 7. Launch API + Admin + Website cleanly in separate windows (no VS Code debugger hooks!)
Write-Host "[5/5] Launching API (4000), Admin (3000) & Website (3001)..." -ForegroundColor Green
Start-Process powershell.exe -ArgumentList "-NoExit", "-NoProfile", "-Command", "Remove-Item Env:\NODE_OPTIONS -ErrorAction SilentlyContinue; Remove-Item Env:\VSCODE_INSPECTOR_OPTIONS -ErrorAction SilentlyContinue; Set-Location '$root'; `$Host.UI.RawUI.WindowTitle='BiteRoute API (4000)'; & '$pnpmBin' dev:api"
Start-Process powershell.exe -ArgumentList "-NoExit", "-NoProfile", "-Command", "Remove-Item Env:\NODE_OPTIONS -ErrorAction SilentlyContinue; Remove-Item Env:\VSCODE_INSPECTOR_OPTIONS -ErrorAction SilentlyContinue; Set-Location '$root'; `$Host.UI.RawUI.WindowTitle='BiteRoute Admin (3000)'; & '$pnpmBin' dev:admin"
Start-Process powershell.exe -ArgumentList "-NoExit", "-NoProfile", "-Command", "Remove-Item Env:\NODE_OPTIONS -ErrorAction SilentlyContinue; Remove-Item Env:\VSCODE_INSPECTOR_OPTIONS -ErrorAction SilentlyContinue; Set-Location '$root'; `$Host.UI.RawUI.WindowTitle='BiteRoute Website (3001)'; & '$pnpmBin' --filter @biteroute/web dev"

Write-Host ""
Write-Host "==================================================" -ForegroundColor Green
Write-Host "  ALL SERVICES STARTED!" -ForegroundColor Green
Write-Host "  API Health  : http://localhost:4000/v1/health"
Write-Host "  API Docs    : http://localhost:4000/docs"
Write-Host "  Admin Panel : http://localhost:3000"
Write-Host "  Website     : http://localhost:3001"
Write-Host "  Mailpit UI  : http://localhost:8025"
Write-Host "  MinIO UI    : http://localhost:9001"
Write-Host "==================================================" -ForegroundColor Green
Write-Host "First-time Admin account: pnpm --filter @biteroute/db create-admin" -ForegroundColor Cyan
Read-Host "Press Enter to close this launcher window (servers keep running)"
