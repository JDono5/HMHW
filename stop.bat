@echo off
REM HMHW Coach MVP - Stop Backend Server (Robust Version)

echo ============================================================
echo HMHW Coach Backend - Stopping...
echo ============================================================
echo.

REM Method 1: Kill by window title
echo [1/3] Checking for HMHW Backend window...
taskkill /FI "WINDOWTITLE eq HMHW-Backend-Server*" /T /F >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    echo      Found and terminated.
) else (
    echo      No window found.
)

REM Method 2: Kill any Python process using port 8000
echo [2/3] Checking for processes on port 8000...
set FOUND=0
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :8000 ^| findstr LISTENING') do (
    echo      Found PID: %%a - Terminating...
    taskkill /F /PID %%a >nul 2>&1
    set FOUND=1
)

if %FOUND% EQU 0 (
    echo      Port 8000 is clear.
)

REM Method 3: Kill all uvicorn processes (last resort)
echo [3/3] Checking for uvicorn processes...
tasklist /FI "IMAGENAME eq python.exe" 2>nul | findstr python.exe >nul
if %ERRORLEVEL% EQU 0 (
    for /f "tokens=2" %%a in ('tasklist /FI "IMAGENAME eq python.exe" /FI "WINDOWTITLE eq *uvicorn*" 2^>nul ^| findstr python.exe') do (
        taskkill /F /PID %%a >nul 2>&1
    )
)

echo.
echo ============================================================
echo Backend cleanup complete!
echo ============================================================
echo Port 8000 is now available.
echo.
pause

