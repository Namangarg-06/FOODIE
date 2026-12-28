@echo off
title DINE FAST - One-Click Launcher (All 4 Web Products)
color 0E
cd /d "%~dp0"

set NODE_OPTIONS=
set VSCODE_INSPECTOR_OPTIONS=
if not exist "D:\DineFastCache\tmp" mkdir "D:\DineFastCache\tmp"
if not exist "D:\DineFastCache\npm" mkdir "D:\DineFastCache\npm"
set TEMP=D:\DineFastCache\tmp
set TMP=D:\DineFastCache\tmp
set NPM_CONFIG_CACHE=D:\DineFastCache\npm

echo ============================================================
echo   DINE FAST - Food at Your Doorstep (India, INR)
echo ============================================================
echo.

if not exist "backend\.env" if exist ".env.example" copy ".env.example" "backend\.env" >nul

where docker >nul 2>&1
if %ERRORLEVEL%==0 goto USE_DOCKER
goto USE_LOCAL

:USE_DOCKER
echo [MODE] Docker detected - starting Postgres, Redis, Backend and Web Apps...
docker compose up --build -d
if %ERRORLEVEL% NEQ 0 goto USE_LOCAL
echo Waiting 10s for PostgreSQL...
ping -n 11 127.0.0.1 >nul
docker compose exec -T backend npx prisma db push
docker compose exec -T backend npm run seed
goto OPEN_URLS

:USE_LOCAL
echo [MODE] Local Node setup (using --ignore-scripts for Node v24 compatibility)
echo.

if exist "backend\node_modules\express\package.json" goto CHECK_CUST_WEB
echo [1/5] Installing Backend dependencies...
cd /d "%~dp0backend"
call npm install --ignore-scripts --no-audit --no-fund
cd /d "%~dp0"

:CHECK_CUST_WEB
if exist "customer-web\node_modules\vite\package.json" goto CHECK_REST_WEB
echo [2/5] Installing Customer Web dependencies...
cd /d "%~dp0customer-web"
call npm install --ignore-scripts --no-audit --no-fund
cd /d "%~dp0"

:CHECK_REST_WEB
if exist "restaurant-web\node_modules\vite\package.json" goto CHECK_ADMIN_WEB
echo [3/5] Installing Restaurant Panel dependencies...
cd /d "%~dp0restaurant-web"
call npm install --ignore-scripts --no-audit --no-fund
cd /d "%~dp0"

:CHECK_ADMIN_WEB
if exist "admin-web\node_modules\vite\package.json" goto CHECK_DELIVERY_WEB
echo [4/6] Installing Admin Panel dependencies...
cd /d "%~dp0admin-web"
call npm install --ignore-scripts --no-audit --no-fund
cd /d "%~dp0"

:CHECK_DELIVERY_WEB
if exist "delivery-web\node_modules\vite\package.json" goto PRISMA_STEP
echo [5/6] Installing Delivery Rider Web dependencies...
cd /d "%~dp0delivery-web"
call npm install --ignore-scripts --no-audit --no-fund
cd /d "%~dp0"

:PRISMA_STEP
echo [5/5] Checking Prisma client and starting servers...
if exist "backend\node_modules\.prisma\client\index.js" goto START_SERVERS
if not exist "backend\node_modules\prisma\build\index.js" goto START_SERVERS
cd /d "%~dp0backend"
node "node_modules\prisma\build\index.js" generate
cd /d "%~dp0"

:START_SERVERS
if not exist "backend\node_modules\tsx\dist\cli.mjs" goto MISSING_TSX
start "DINE FAST API (5000)" /D "%~dp0backend" cmd /k node "node_modules\tsx\dist\cli.mjs" src/index.ts
goto START_WEB_APPS

:MISSING_TSX
echo [ERROR] backend\node_modules\tsx is missing! Running npm install in backend...
cd /d "%~dp0backend"
call npm install --ignore-scripts --no-audit --no-fund
cd /d "%~dp0"
if exist "backend\node_modules\tsx\dist\cli.mjs" start "DINE FAST API (5000)" /D "%~dp0backend" cmd /k node "node_modules\tsx\dist\cli.mjs" src/index.ts

:START_WEB_APPS
if exist "customer-web\node_modules\vite\bin\vite.js" start "DINE FAST Customer (5175)" /D "%~dp0customer-web" node "node_modules\vite\bin\vite.js" --port 5175
if exist "restaurant-web\node_modules\vite\bin\vite.js" start "DINE FAST Restaurant (5173)" /D "%~dp0restaurant-web" node "node_modules\vite\bin\vite.js" --port 5173
if exist "admin-web\node_modules\vite\bin\vite.js" start "DINE FAST Admin (5174)" /D "%~dp0admin-web" node "node_modules\vite\bin\vite.js" --port 5174
if exist "delivery-web\node_modules\vite\bin\vite.js" start "DINE FAST Rider (5176)" /D "%~dp0delivery-web" node "node_modules\vite\bin\vite.js" --port 5176

:OPEN_URLS
echo Waiting 8s for Backend API to start on port 5000...
ping -n 9 127.0.0.1 >nul
start "" "http://localhost:5175"
start "" "http://localhost:5173"
start "" "http://localhost:5174"
start "" "http://localhost:5176"
start "" "http://localhost:5000/api-docs/"

echo.
echo ============================================================
echo   DONE! Open tabs:
echo     Customer App:     http://localhost:5175
echo     Restaurant Panel: http://localhost:5173
echo     Super Admin:      http://localhost:5174
echo     Delivery Rider:   http://localhost:5176
echo     API / Swagger:    http://localhost:5000/api-docs/
echo ============================================================
echo.
pause
