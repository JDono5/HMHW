@echo off
REM HMHW Coach MVP - Rebuild Extension Only
REM Use this for quick rebuilds during development

echo ========================================
echo Rebuilding Extension...
echo ========================================
echo.

call npm run build:extension

if %ERRORLEVEL% NEQ 0 (
    echo.
    echo ERROR: Build failed!
    pause
    exit /b 1
)

echo.
echo ========================================
echo Build Complete!
echo ========================================
echo.
echo Extension built to: apps\extension\dist
echo.
echo NEXT STEPS:
echo 1. Go to chrome://extensions/
echo 2. Click RELOAD on HMHW Coach MVP
echo 3. Test your changes!
echo.
pause

