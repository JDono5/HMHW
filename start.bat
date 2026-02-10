@echo off
REM HMHW Coach MVP - Quick Start (No Auto-Cleanup)
REM If you get "port in use" error, close all terminal windows first

echo ========================================
echo HMHW Coach MVP - Quick Start
echo ========================================
echo.

REM Check if we're in the right directory
if not exist "apps\backend" (
    echo ERROR: Must run from project root directory!
    echo Current directory: %CD%
    pause
    exit /b 1
)

echo [1/3] Starting Backend Server...
echo.

REM Start backend in new window
start "HMHW-Backend-Server" /D "%CD%\apps\backend" cmd /k ".\venv\Scripts\activate && python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8001"

timeout /t 3 /nobreak >nul

echo [2/3] Building Extension...
echo.

REM Build extension
call npm run build:extension

if %ERRORLEVEL% NEQ 0 (
    echo.
    echo ERROR: Extension build failed!
    echo Check the errors above.
    pause
    exit /b 1
)

echo.
echo [3/3] Opening Chrome Extensions Page...
echo.

REM Open Chrome extensions page
start chrome://extensions/

echo.
echo ========================================
echo Startup Complete!
echo ========================================
echo.
echo Backend: http://127.0.0.1:8000
echo Backend Logs: Check "HMHW-Backend-Server" window
echo API Docs: http://127.0.0.1:8000/docs
echo.
echo Extension: apps\extension\dist
echo.
echo NEXT STEPS:
echo 1. In Chrome extensions page, click RELOAD on HMHW Coach MVP
echo 2. Click extension icon to open side panel
echo 3. Navigate to a Zillow listing to test
echo.
echo [TIP] Run stop.bat to cleanly shut down the backend
echo [TIP] If you get "port in use", close all terminal windows first
echo.
echo Press any key to close this window...
pause >nul
