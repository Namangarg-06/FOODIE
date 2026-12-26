@echo off
title BiteRoute Launcher (D: Drive Cache)
color 0A
cd /d "%~dp0"

set NODE_OPTIONS=
set VSCODE_INSPECTOR_OPTIONS=
if not exist "D:\BiteRouteCache\tmp" mkdir "D:\BiteRouteCache\tmp"
if not exist "D:\BiteRouteCache\pnpm-store" mkdir "D:\BiteRouteCache\pnpm-store"
if not exist "D:\BiteRouteCache\npm-cache" mkdir "D:\BiteRouteCache\npm-cache"
if not exist "D:\BiteRouteCache\cache" mkdir "D:\BiteRouteCache\cache"
set TEMP=D:\BiteRouteCache\tmp
set TMP=D:\BiteRouteCache\tmp
set NPM_CONFIG_CACHE=D:\BiteRouteCache\npm-cache
set PNPM_STORE_DIR=D:\BiteRouteCache\pnpm-store
set XDG_CACHE_HOME=D:\BiteRouteCache\cache
if exist "%APPDATA%\npm" set "PATH=%APPDATA%\npm;%PATH%"

echo ==================================================
echo      BiteRoute Launcher (D:\BiteRouteCache)
echo ==================================================
echo.

set "PNPM_CMD="
where pnpm.cmd >nul 2>nul && set "PNPM_CMD=pnpm.cmd"
if not defined PNPM_CMD if exist "%APPDATA%\npm\pnpm.cmd" set "PNPM_CMD=%APPDATA%\npm\pnpm.cmd"
if not defined PNPM_CMD (
    echo [ERROR] pnpm not found. Check %APPDATA%\npm\pnpm.cmd
    pause
    exit /b 1
)
echo [OK] pnpm: %PNPM_CMD%

if not exist ".env" if exist ".env.example" copy ".env.example" ".env" >nul

rem Verify REAL dependencies exist (not just an empty/partial node_modules folder)
if not exist "apps\web\node_modules\next" (
    echo [1/2] Dependencies incomplete - finishing pnpm install on D: drive...
    call "%PNPM_CMD%" install --store-dir "D:\BiteRouteCache\pnpm-store" --prefer-offline --child-concurrency 1 --ignore-scripts
    if errorlevel 1 (
        echo [RETRY] Retrying once...
        timeout /t 2 /nobreak >nul
        call "%PNPM_CMD%" install --store-dir "D:\BiteRouteCache\pnpm-store" --prefer-offline --child-concurrency 1 --ignore-scripts
    )
    if errorlevel 1 (
        echo.
        echo [ERROR] pnpm install failed. Please copy the error above and share it.
        pause
        exit /b 1
    )
) else (
    echo [1/2] Dependencies verified!
)

if exist "packages\db\node_modules\.bin\prisma.cmd" (
    echo [2/2] Generating Prisma client...
    pushd "packages\db"
    call "node_modules\.bin\prisma.cmd" generate
    popd
) else (
    echo [NOTE] Prisma binary not installed yet - continuing to Website startup.
)

where docker >nul 2>nul
if errorlevel 1 (
    echo [NOTE] Docker is NOT installed yet.
    echo        Website port 3001 and Admin UI port 3000 can still run right now!
    echo        For Backend API and Database, install Docker Desktop OR use a cloud PostgreSQL URL in .env.
) else (
    docker compose -f "infra/docker-compose.yml" up -d
)

echo.
echo [READY] Starting BiteRoute Website right here on port 3001...
echo Opening in browser automatically in 5 seconds: http://localhost:3001
echo Wait for "Ready in ..." message if browser loads early, then refresh. Press Ctrl+C to stop.
echo.
start "" /b cmd /c "timeout /t 5 /nobreak >nul & start http://localhost:3001"
if exist "apps\web\node_modules\next\dist\bin\next" (
    pushd "apps\web"
    node "node_modules\next\dist\bin\next" dev -p 3001
    popd
) else (
    echo [ERROR] Next.js binary missing at apps\web\node_modules\next\dist\bin\next
    echo Trying pnpm dev fallback...
    call "%PNPM_CMD%" --filter @biteroute/web dev
)
pause
