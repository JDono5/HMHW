@echo off
echo.
echo ============================================
echo  HMHW Coach MVP - Development Menu
echo ============================================
echo.
echo  Choose a command:
echo.
echo  1. start.bat     - Full startup (backend + extension)
echo  2. rebuild.bat   - Rebuild extension only
echo  3. test.bat      - Clean restart (stop + rebuild + start)
echo  4. stop.bat      - Stop backend server
echo  5. cleanup.bat   - Fix "port already in use" errors
echo.
echo  6. Exit
echo.
echo ============================================
echo.
set /p choice="Enter your choice (1-6): "

if "%choice%"=="1" (
    call start.bat
) else if "%choice%"=="2" (
    call rebuild.bat
) else if "%choice%"=="3" (
    call test.bat
) else if "%choice%"=="4" (
    call stop.bat
) else if "%choice%"=="5" (
    call cleanup.bat
) else if "%choice%"=="6" (
    exit /b 0
) else (
    echo Invalid choice!
    pause
    goto :eof
)

