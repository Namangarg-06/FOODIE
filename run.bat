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
    call "%PNPM_CMD%" install --store-dir "D:\BiteRouteCache\pnpm-store" --prefer-offline --child-concurrency 1
    if errorlevel 1 (
        echo [RETRY] Windows locked a file briefly - retrying once...
        timeout /t 3 /nobreak >nul
        call "%PNPM_CMD%" install --store-dir "D:\BiteRouteCache\pnpm-store" --prefer-offline --child-concurrency 1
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
    echo [NOTE] Prisma binary not installed yet - run option 4 to reinstall deps.
)

where docker >nul 2>nul
if errorlevel 1 (
    echo [NOTE] Docker is NOT installed yet.
    echo        Website (3001) and Admin UI (3000) can still run right now!
    echo        For Backend API + Database, install Docker Desktop OR use a cloud PostgreSQL URL in .env.
) else (
    docker compose -f "infra/docker-compose.yml" up -d
)

echo.
echo [READY] Starting BiteRoute Website right here!
echo Open in browser: http://localhost:3001
echo (Press Ctrl+C to stop)
echo.
call "%PNPM_CMD%" --filter @biteroute/web dev
pause
