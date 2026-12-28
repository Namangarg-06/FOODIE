@echo off
title DINE FAST - Delete Old Files & Push Live to GitHub
color 0E
cd /d "%~dp0"

echo ================================================================
echo   DINE FAST - Remove Old BiteRoute & Push Live to GitHub
echo ================================================================
echo.
echo   Remote: https://github.com/Namangarg-06/FOODIE.git
echo.
echo This script will:
echo   1. Save safety git tag "archive-biteroute-before-dinefast"
echo   2. Delete ALL old BiteRoute files/folders (apps, packages, docs, infra, scripts, run*.bat, logs)
echo   3. Move clean DINE FAST files from "dine-fast" into root
echo   4. Commit AND push straight to GitHub (origin main)
echo.
set /p CONFIRM="Type YES to confirm cleanup & GitHub push: "
if /I not "%CONFIRM%"=="YES" (
  echo Cancelled. Nothing was changed.
  pause
  exit /b 0
)

if not exist "dine-fast\backend\package.json" (
  echo [ERROR] dine-fast folder not found or incomplete. Aborting safely!
  pause
  exit /b 1
)

echo.
echo [1/5] Saving safety git tag...
git tag -f archive-biteroute-before-dinefast >nul 2>&1

echo [2/5] Removing old BiteRoute folders and extra files...
if exist "apps" rmdir /S /Q "apps"
if exist "packages" rmdir /S /Q "packages"
if exist "docs" rmdir /S /Q "docs"
if exist "infra" rmdir /S /Q "infra"
if exist "scripts" rmdir /S /Q "scripts"
if exist "run.bat" del /Q "run.bat"
if exist "run_all.js" del /Q "run_all.js"
if exist "run_all_browser.bat" del /Q "run_all_browser.bat"
if exist "next_error.txt" del /Q "next_error.txt"
if exist "web_run.log" del /Q "web_run.log"
if exist "package.json" del /Q "package.json"
if exist "pnpm-workspace.yaml" del /Q "pnpm-workspace.yaml"
if exist "pnpm-lock.yaml" del /Q "pnpm-lock.yaml"
if exist "turbo.json" del /Q "turbo.json"
if exist "tsconfig.json" del /Q "tsconfig.json"
if exist "DEVELOPMENT_PROGRESS.md" del /Q "DEVELOPMENT_PROGRESS.md"
if exist "DEVELOPMENT_ROADMAP.md" del /Q "DEVELOPMENT_ROADMAP.md"
if exist "README.md" del /Q "README.md"
if exist ".env.example" del /Q ".env.example"
if exist ".env.staging.example" del /Q ".env.staging.example"
if exist ".env.production.example" del /Q ".env.production.example"
if exist ".gitignore" del /Q ".gitignore"
if exist ".github" rmdir /S /Q ".github"
if exist ".vscode" rmdir /S /Q ".vscode"

echo [3/5] Moving clean DINE FAST files to root...
xcopy /E /I /Y /H "dine-fast\*" "." >nul
rmdir /S /Q "dine-fast"

echo [4/5] Staging and committing DINE FAST...
git add -A
git commit -m "feat: clean-room DINE FAST platform (remove legacy BiteRoute)"

echo [5/5] Pushing live to GitHub (origin main)...
git push origin main
if %ERRORLEVEL% NEQ 0 (
  echo.
  echo [WARNING] git push failed. Check Git login / internet and run:
  echo   git push origin main
  echo.
  pause
  exit /b 1
)

echo.
echo [DONE] DINE FAST is now LIVE on https://github.com/Namangarg-06/FOODIE !
echo Start the app anytime with: START_DINEFAST.bat
echo.
pause
