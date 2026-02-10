@echo off
REM HMHW Coach MVP - Emergency Port Cleanup
REM Use this if the backend won't start due to "port already in use"

echo ============================================================
echo HMHW Coach - Port 8000 Cleanup Utility
echo ============================================================
echo.
echo This script will terminate ALL processes using port 8000.
echo.
pause

echo.
echo Scanning for processes on port 8000...
echo.

set FOUND=0

REM Find and kill all processes on port 8000
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :8000 ^| findstr LISTENING') do (
    set FOUND=1
    echo [FOUND] Process PID: %%a
    echo         Terminating...
    taskkill /F /PID %%a >nul 2>&1
    
    if %ERRORLEVEL% EQU 0 (
        echo         [OK] Terminated successfully
    ) else (
        echo         [WARN] Could not terminate ^(may already be closed^)
    )
    echo.
    timeout /t 1 /nobreak >nul
)

if %FOUND% EQU 0 (
    echo [OK] No processes found on port 8000
    echo      Port is already available.
) else (
    echo.
    echo [OK] Cleanup complete!
    echo      Port 8000 is now available.
)

echo.
echo ============================================================
echo You can now run start.bat to start the backend.
echo ============================================================
echo.
pause
