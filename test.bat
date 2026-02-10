@echo off
REM HMHW Coach MVP - Full Test Cycle
REM Stop old processes, rebuild, restart everything

echo ========================================
echo HMHW Coach - Full Test Cycle
echo ========================================
echo.

echo [1/4] Stopping old backend processes...
taskkill /FI "WINDOWTITLE eq HMHW Backend*" /T /F 2>nul
timeout /t 1 /nobreak >nul

echo [2/4] Building extension...
call npm run build:extension

if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Build failed!
    pause
    exit /b 1
)

echo [3/4] Starting backend...
start "HMHW Backend" /D "%CD%\apps\backend" cmd /k ".\venv\Scripts\activate && python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000"

timeout /t 2 /nobreak >nul

echo [4/4] Opening Chrome...
start chrome://extensions/

echo.
echo ========================================
echo Test Cycle Ready!
echo ========================================
echo.
echo Backend: http://127.0.0.1:8000
echo.
echo RELOAD the extension in Chrome and test!
echo.
pause

