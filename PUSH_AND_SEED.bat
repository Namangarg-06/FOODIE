@echo off
title DINE FAST - Seed Database and Push to GitHub
color 0E
cd /d "%~dp0"

set NODE_OPTIONS=
set VSCODE_INSPECTOR_OPTIONS=

echo ============================================================
echo   DINE FAST - Sync Neon DB, Seed 15 Cities and Push Git
echo ============================================================
echo.

echo [1/3] Pushing Prisma schema to Neon PostgreSQL...
cd /d "%~dp0backend"
if not exist "node_modules\prisma\build\index.js" goto SKIP_DB
node "node_modules\prisma\build\index.js" db push --accept-data-loss
if %ERRORLEVEL% NEQ 0 echo [WARN] db push returned an error - check Neon connection above.

echo.
echo [2/3] Seeding Pan-India cities, zones and starter menus...
if exist "node_modules\tsx\dist\cli.mjs" node "node_modules\tsx\dist\cli.mjs" prisma/seed.ts
if %ERRORLEVEL% NEQ 0 echo [WARN] Seed returned an error - check message above.
goto GIT_STEP

:SKIP_DB
echo [WARN] Prisma binary missing - run START_DINEFAST.bat once first.

:GIT_STEP
cd /d "%~dp0"
echo.
echo [3/3] Pushing latest DINE FAST code to GitHub...
git add -A
git commit -m "DINE FAST: pan-india cities, daily thalis, swagger fix, mobile pwa, deploy configs"
git push origin main

echo.
echo ============================================================
echo   DONE! Now open render.com and vercel.com to go LIVE.
echo   See DEPLOY steps in chat.
echo ============================================================
pause
