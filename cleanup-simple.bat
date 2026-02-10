@echo off
REM HMHW Coach MVP - Simple Port Cleanup
REM Just kills all Python processes - quick and dirty but works

echo ========================================
echo Port 8000 Cleanup
echo ========================================
echo.
echo This will close ALL Python processes.
echo Press Ctrl+C to cancel, or
pause

echo.
echo Killing Python processes...
taskkill /F /IM python.exe >nul 2>&1

if %ERRORLEVEL% EQU 0 (
    echo [OK] Python processes terminated
) else (
    echo [INFO] No Python processes found
)

echo.
echo Port 8000 should now be available.
echo You can now run start.bat
echo.
pause
