@echo off
REM HMHW Development Manager - Comprehensive process control

:MENU
cls
echo ============================================================
echo  HMHW Coach - Development Manager
echo ============================================================
echo.
echo  1. Start Backend (with full cleanup)
echo  2. Stop Backend (kill all Python)
echo  3. Restart Backend
echo  4. Check Backend Status
echo  5. Rebuild Extension
echo  6. Full Cleanup (kill everything)
echo  7. Install Backend Dependencies
echo  8. Exit
echo.
echo ============================================================
set /p choice="Enter your choice (1-8): "

if "%choice%"=="1" goto START_BACKEND
if "%choice%"=="2" goto STOP_BACKEND
if "%choice%"=="3" goto RESTART_BACKEND
if "%choice%"=="4" goto STATUS
if "%choice%"=="5" goto REBUILD_EXTENSION
if "%choice%"=="6" goto FULL_CLEANUP
if "%choice%"=="7" goto INSTALL_DEPS
if "%choice%"=="8" goto EXIT
echo Invalid choice!
pause
goto MENU

:START_BACKEND
echo.
echo [1/3] Killing existing Python processes...
taskkill /F /IM python.exe >nul 2>&1
timeout /t 2 /nobreak >nul

echo [2/3] Starting backend on port 8001...
cd apps\backend
start "HMHW-Backend" cmd /k "venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8001 --reload"
cd ..\..
timeout /t 3 /nobreak >nul

echo [3/3] Testing backend...
curl -s http://127.0.0.1:8001/health >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    echo.
    echo [OK] Backend is running!
    echo      http://127.0.0.1:8001
    echo      http://127.0.0.1:8001/docs
) else (
    echo.
    echo [WARN] Backend may still be starting...
    echo        Check the "HMHW-Backend" window for errors
)
echo.
pause
goto MENU

:STOP_BACKEND
echo.
echo Killing all Python processes...
taskkill /F /IM python.exe >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    echo [OK] All Python processes terminated
) else (
    echo [INFO] No Python processes found
)
timeout /t 1 /nobreak >nul
echo.
pause
goto MENU

:RESTART_BACKEND
echo.
echo Restarting backend...
call :STOP_BACKEND_SILENT
timeout /t 2 /nobreak >nul
call :START_BACKEND_SILENT
echo.
pause
goto MENU

:STATUS
echo.
echo Checking backend status...
echo.
netstat -ano | findstr :8001 | findstr LISTENING
if %ERRORLEVEL% EQU 0 (
    echo [OK] Backend is listening on port 8001
    echo.
    echo Testing health endpoint...
    curl -s http://127.0.0.1:8001/health
    echo.
) else (
    echo [ERROR] Backend is NOT running
)
echo.
pause
goto MENU

:REBUILD_EXTENSION
echo.
echo Rebuilding extension...
call npm run build:extension
if %ERRORLEVEL% EQU 0 (
    echo.
    echo [OK] Extension rebuilt successfully!
    echo      Load from: apps\extension\dist
) else (
    echo.
    echo [ERROR] Extension build failed!
)
echo.
pause
goto MENU

:FULL_CLEANUP
echo.
echo ============================================================
echo  FULL CLEANUP - This will kill ALL processes
echo ============================================================
echo.
echo This will terminate:
echo  - All Python processes
echo  - All pip processes
echo  - All node processes
echo.
set /p confirm="Are you sure? (y/n): "
if /i not "%confirm%"=="y" goto MENU

echo.
echo Cleaning up...
taskkill /F /IM python.exe >nul 2>&1
taskkill /F /IM pip.exe >nul 2>&1
taskkill /F /IM node.exe >nul 2>&1
timeout /t 2 /nobreak >nul

echo.
echo [OK] Cleanup complete!
echo      All processes terminated
echo.
pause
goto MENU

:INSTALL_DEPS
echo.
echo Installing backend dependencies...
echo This may take 2-3 minutes...
echo.
cd apps\backend

REM Kill any existing pip
taskkill /F /IM pip.exe >nul 2>&1
timeout /t 1 /nobreak >nul

REM Install
venv\Scripts\python.exe -m pip install --upgrade pip
venv\Scripts\pip.exe install -r requirements.txt

if %ERRORLEVEL% EQU 0 (
    echo.
    echo [OK] Dependencies installed successfully!
) else (
    echo.
    echo [ERROR] Installation failed!
    echo         Check error messages above
)

cd ..\..
echo.
pause
goto MENU

:EXIT
echo.
echo Exiting...
exit /b 0

REM Silent helper functions
:STOP_BACKEND_SILENT
taskkill /F /IM python.exe >nul 2>&1
timeout /t 1 /nobreak >nul
exit /b 0

:START_BACKEND_SILENT
cd apps\backend
start "HMHW-Backend" cmd /k "venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8001 --reload"
cd ..\..
timeout /t 3 /nobreak >nul
exit /b 0
