@echo off
title BiteRoute Launcher - All 4 Tabs (D: Drive Cache)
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

echo ========================================================
echo    BiteRoute - Opening ALL 4 Apps in Separate Tabs
echo ========================================================
echo.

set "PNPM_CMD="
where pnpm.cmd >nul 2>nul && set "PNPM_CMD=pnpm.cmd"
if not defined PNPM_CMD if exist "%APPDATA%\npm\pnpm.cmd" set "PNPM_CMD=%APPDATA%\npm\pnpm.cmd"

if not exist ".env" if exist ".env.example" copy ".env.example" ".env" >nul

if not exist "apps\web\node_modules\next" (
    if defined PNPM_CMD (
        echo [1/4] Finishing pnpm install on D: drive...
        call "%PNPM_CMD%" install --store-dir "D:\BiteRouteCache\pnpm-store" --prefer-offline --child-concurrency 1 --ignore-scripts
    ) else (
        echo [ERROR] pnpm not found at %APPDATA%\npm\pnpm.cmd
        pause
        exit /b 1
    )
)

rem Stop any old stuck Next.js dev servers on ports 3000/3001 before clearing .next cache
for /f "tokens=5" %%a in ('netstat -aon 2^>nul ^| findstr ":3001" ^| findstr "LISTENING"') do taskkill /F /PID %%a >nul 2>nul
for /f "tokens=5" %%a in ('netstat -aon 2^>nul ^| findstr ":3000" ^| findstr "LISTENING"') do taskkill /F /PID %%a >nul 2>nul
timeout /t 1 /nobreak >nul

rem Clear stale .next dev caches so Internal Server Error / OuterLayoutRouter never happen
if exist "apps\web\.next" rmdir /s /q "apps\web\.next"
if exist "apps\admin_web\.next" rmdir /s /q "apps\admin_web\.next"

rem Start Backend API (4000) directly if dist/main.js exists (NO nested cmd /c)
if exist "apps\api\dist\main.js" (
    echo [2/4] Starting Backend API on port 4000...
    start "BiteRoute API (4000)" /D "%~dp0apps\api" node "dist\main.js"
) else (
    echo [2/4] Backend API build not ready yet - web portals use Sample Preview Mode.
)

rem Start Admin Dashboard (3000) directly if installed (NO nested cmd /c)
if exist "apps\admin_web\node_modules\next\dist\bin\next" (
    echo [3/4] Starting Admin Dashboard on port 3000...
    start "BiteRoute Admin (3000)" /D "%~dp0apps\admin_web" node "node_modules\next\dist\bin\next" dev -p 3000
) else (
    echo [3/4] Admin Dashboard Next.js binary not installed yet - skipping port 3000.
)

rem Open all 4 BiteRoute apps in separate browser tabs
echo [4/4] Opening all 4 BiteRoute tabs in your browser...
start "" "http://localhost:3001/"
start "" "http://localhost:3001/partner"
start "" "http://localhost:3001/rider"
if exist "apps\admin_web\node_modules\next\dist\bin\next" (
    start "" "http://localhost:3000"
)

echo.
echo   Tab 1 - Customer App:        http://localhost:3001
echo   Tab 2 - Restaurant Partner:  http://localhost:3001/partner
echo   Tab 3 - Delivery Partner:    http://localhost:3001/rider
echo   Tab 4 - Admin Dashboard:     http://localhost:3000
echo.
echo [READY] Starting main web server on port 3001 right here.
echo Once you see "Ready in ...", refresh any tab that loaded early. Ctrl+C to stop.
echo.
if exist "apps\web\node_modules\next\dist\bin\next" (
    pushd "apps\web"
    node "node_modules\next\dist\bin\next" dev -p 3001
    popd
) else (
    echo [ERROR] Next.js binary missing at apps\web\node_modules\next\dist\bin\next
    pause
)
pause
