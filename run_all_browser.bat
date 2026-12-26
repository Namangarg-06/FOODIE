@echo off
title BiteRoute All-In-One Browser Launcher
color 0B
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

echo ========================================================
echo    BiteRoute - One-Click Run All + Open in Browser
echo ========================================================
echo.

if not exist ".env" if exist ".env.example" copy ".env.example" ".env" >nul

set "PNPM_CMD="
where pnpm.cmd >nul 2>nul && set "PNPM_CMD=pnpm.cmd"
if not defined PNPM_CMD if exist "%APPDATA%\npm\pnpm.cmd" set "PNPM_CMD=%APPDATA%\npm\pnpm.cmd"

if not exist "apps\web\node_modules\next\dist\bin\next" (
    if defined PNPM_CMD (
        echo [1/4] Installing missing dependencies on D: drive...
        call "%PNPM_CMD%" install --store-dir "D:\BiteRouteCache\pnpm-store" --prefer-offline --child-concurrency 1 --ignore-scripts
    ) else (
        echo [ERROR] Dependencies missing and pnpm.cmd not found.
        pause
        exit /b 1
    )
)

rem Start Website (port 3001) in its own window
if exist "apps\web\node_modules\next\dist\bin\next" (
    echo [2/4] Starting BiteRoute Website on http://localhost:3001 ...
    start "BiteRoute Website (3001)" /D "%~dp0apps\web" cmd /k "node node_modules\next\dist\bin\next dev -p 3001"
) else (
    echo [WARN] Website Next.js binary not found - skipping port 3001.
)

rem Start Admin Dashboard (port 3000) in its own window
if exist "apps\admin_web\node_modules\next\dist\bin\next" (
    echo [3/4] Starting Admin Dashboard on http://localhost:3000 ...
    start "BiteRoute Admin (3000)" /D "%~dp0apps\admin_web" cmd /k "node node_modules\next\dist\bin\next dev -p 3000"
) else (
    echo [NOTE] Admin Dashboard binary not found - skipping port 3000.
)

rem Start Backend API (port 4000) only if NestJS dist/main.js exists
if exist "apps\api\dist\main.js" (
    echo [4/4] Starting Backend API on http://localhost:4000/v1 ...
    start "BiteRoute API (4000)" /D "%~dp0apps\api" cmd /k "node dist\main.js"
) else (
    echo [NOTE] Backend API build not found yet - Website opens in Sample Preview Mode.
    echo        Install Node.js 22 LTS + PostgreSQL to run live API on port 4000.
)

echo.
echo Waiting 5 seconds for servers to warm up, then opening browser...
timeout /t 5 /nobreak >nul
start "" "http://localhost:3001"
if exist "apps\admin_web\node_modules\next\dist\bin\next" (
    start "" "http://localhost:3000"
)

echo.
echo ========================================================
echo   DONE! BiteRoute is opening in your browser:
echo     - Food App (Website): http://localhost:3001
echo     - Admin Dashboard:    http://localhost:3000
echo     - Backend API:        http://localhost:4000/v1
echo.
echo   Close the individual popup windows to stop servers.
echo ========================================================
timeout /t 4 /nobreak >nul
