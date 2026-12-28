@echo off
title DINE FAST - One-Click Launcher
color 0E
cd /d "%~dp0"

echo ============================================================
echo   DINE FAST - Food at Your Doorstep (Indore, INR)
echo ============================================================
echo.

if not exist "backend\.env" if exist ".env.example" copy ".env.example" "backend\.env" >nul

where docker >nul 2>&1
if %ERRORLEVEL%==0 goto USE_DOCKER
goto USE_LOCAL

:USE_DOCKER
echo [MODE] Docker detected - starting Postgres, Redis, Backend & Web Panels...
docker compose up --build -d
if %ERRORLEVEL% NEQ 0 goto USE_LOCAL
echo Waiting 10s for PostgreSQL to become healthy...
ping -n 11 127.0.0.1 >nul
docker compose exec -T backend npx prisma db push
docker compose exec -T backend npm run seed
start "" "http://localhost:5000/api-docs"
start "" "http://localhost:5173"
start "" "http://localhost:5174"
echo.
echo [READY] DINE FAST is running via Docker!
echo   API & Swagger:    http://localhost:5000/api-docs
echo   Restaurant Panel: http://localhost:5173
echo   Super Admin:      http://localhost:5174
echo.
pause
exit /b 0

:USE_LOCAL
echo [MODE] Starting DINE FAST locally (requires PostgreSQL running on DATABASE_URL)...
if not exist "backend\node_modules" pushd backend && call npm install && popd
if not exist "restaurant-web\node_modules" pushd restaurant-web && call npm install && popd
if not exist "admin-web\node_modules" pushd admin-web && call npm install && popd

pushd backend
call npx prisma generate
call npx prisma db push
call npm run seed
popd

start "DINE FAST API (5000)" /D "%~dp0backend" cmd /c "npm run dev"
start "DINE FAST Restaurant (5173)" /D "%~dp0restaurant-web" cmd /c "npm run dev"
start "DINE FAST Admin (5174)" /D "%~dp0admin-web" cmd /c "npm run dev"

ping -n 6 127.0.0.1 >nul
start "" "http://localhost:5000/api-docs"
start "" "http://localhost:5173"
start "" "http://localhost:5174"

echo.
echo [READY] DINE FAST launched in 3 server windows!
echo   API & Swagger:    http://localhost:5000/api-docs
echo   Restaurant Panel: http://localhost:5173
echo   Super Admin:      http://localhost:5174
echo.
pause
