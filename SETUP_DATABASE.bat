@echo off
title DINE FAST - Setup PostgreSQL Tables & Seed Indore Data
color 0E
cd /d "%~dp0backend"

echo ============================================================
echo   DINE FAST - PostgreSQL Schema Push & Seed
echo ============================================================
echo.

if not exist ".env" (
  echo [ERROR] backend\.env not found! Copy .env.example to backend\.env first.
  pause
  exit /b 1
)

echo [1/3] Generating Prisma Client...
node "node_modules\prisma\build\index.js" generate
if %ERRORLEVEL% NEQ 0 (
  echo [ERROR] Prisma generate failed.
  pause
  exit /b 1
)

echo [2/3] Creating all tables in PostgreSQL (db push)...
node "node_modules\prisma\build\index.js" db push
if %ERRORLEVEL% NEQ 0 (
  echo.
  echo [ERROR] Could not connect to PostgreSQL!
  echo Open backend\.env and paste your real DATABASE_URL (from Neon.tech or Supabase).
  echo.
  pause
  exit /b 1
)

echo [3/3] Seeding Indore restaurants, categories, coupons & test accounts...
node "node_modules\tsx\dist\cli.mjs" prisma/seed.ts

echo.
echo [DONE] PostgreSQL connected, tables created & Indore data seeded!
echo Now refresh http://localhost:5173 and http://localhost:5174 (or restart START_DINEFAST.bat).
echo.
pause
