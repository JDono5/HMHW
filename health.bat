@echo off
REM HMHW Coach MVP - Backend Health Check

echo ============================================================
echo HMHW Coach - Backend Health Check
echo ============================================================
echo.

echo Checking if backend is running on http://127.0.0.1:8000...
echo.

REM Check if port 8000 is listening
netstat -ano | findstr :8000 | findstr LISTENING >nul 2>&1

if %ERRORLEVEL% EQU 0 (
    echo [OK] Backend is running!
    echo.
    echo Testing /health endpoint...
    curl -s http://127.0.0.1:8000/health 2>nul
    
    if %ERRORLEVEL% EQU 0 (
        echo.
        echo.
        echo [OK] Backend is healthy and responding!
    ) else (
        echo.
        echo [WARN] Backend process found but not responding to HTTP
        echo        It may still be starting up...
    )
) else (
    echo [ERROR] Backend is NOT running!
    echo.
    echo Run "start.bat" or "menu.bat" to start the backend.
)

echo.
echo ============================================================
echo API Docs: http://127.0.0.1:8000/docs
echo Health: http://127.0.0.1:8000/health
echo ============================================================
echo.
pause
