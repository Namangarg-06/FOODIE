@echo off
title DINE FAST - Setup PostgreSQL Tables and Seed Indore Data
color 0E
cd /d "%~dp0backend"

echo ============================================================
echo   DINE FAST - PostgreSQL Schema Push and Seed
echo ============================================================
echo.

if not exist ".env" goto NO_ENV

echo [1/3] Generating Prisma Client...
node "node_modules\prisma\build\index.js" generate
if %ERRORLEVEL% NEQ 0 goto GEN_FAIL

echo [2/3] Connecting to Neon PostgreSQL and pushing schema...
echo       (If Prisma shows a unique constraint warning on the new column razorpay_transfer_id,
echo        type y and press Enter - no existing data is deleted.)
node "node_modules\prisma\build\index.js" db push
if %ERRORLEVEL% NEQ 0 goto DB_FAIL

:SEED_STEP
echo [3/3] Seeding Indore restaurants, cafes, hotels, tiffin, mess, cloud kitchen...
node "node_modules\tsx\dist\cli.mjs" prisma/seed.ts
if %ERRORLEVEL% NEQ 0 goto SEED_FAIL

echo.
echo [DONE] PostgreSQL connected, tables updated and Indore data seeded!
echo.
exit /b 0

:NO_ENV
echo [ERROR] backend\.env not found! Copy .env.example to backend\.env first.
pause
exit /b 1

:GEN_FAIL
echo [ERROR] Prisma generate failed. Close any running DINE FAST API window and retry.
pause
exit /b 1

:DB_FAIL
echo.
echo [ERROR] Could not reach Neon PostgreSQL on port 5432.
echo Quick checks:
echo   1. Check your internet connection or try switching to mobile hotspot.
echo   2. Some college/office Wi-Fi networks block outbound port 5432.
echo   3. Open Neon Console to confirm the dinefast project is active.
echo.
pause
exit /b 1

:SEED_FAIL
echo [ERROR] Seed failed. Check error output above.
pause
exit /b 1
