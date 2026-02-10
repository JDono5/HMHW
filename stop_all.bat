@echo off
REM ============================================
REM HMHW Coach - Stop All Services
REM ============================================

echo.
echo ========================================
echo    HMHW Coach - Stopping All Services
echo ========================================
echo.

REM Stop Qdrant
echo [1/1] Stopping Qdrant Vector Database...
cd /d "%~dp0apps\backend\infra\qdrant"
call stop_qdrant.bat

echo.
echo ========================================
echo    All Services Stopped!
echo ========================================
echo.
echo Note: Backend must be stopped manually
echo       (Press Ctrl+C in the backend window)
echo.
pause
