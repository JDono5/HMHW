@echo off
REM Install Backend Dependencies - F Drive Only

echo ============================================================
echo Installing Backend Dependencies (F Drive Only)
echo ============================================================
echo.

cd apps\backend

echo [1/3] Cleaning up old processes...
taskkill /F /IM python.exe >nul 2>&1
taskkill /F /IM pip.exe >nul 2>&1
timeout /t 2 /nobreak >nul

echo [2/3] Installing with F drive cache...
echo        This will use F:\HMHW\pip_cache for temporary files
echo.

REM Create pip cache on F drive
if not exist "F:\HMHW\pip_cache" mkdir "F:\HMHW\pip_cache"

REM Install with F drive cache and no C drive usage
venv\Scripts\python.exe -m pip install --cache-dir "F:\HMHW\pip_cache" --no-warn-script-location openai==1.58.1

if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ERROR] Installation failed!
    echo.
    echo Trying alternative method...
    venv\Scripts\python.exe -m pip install --no-cache-dir openai==1.58.1
)

echo.
echo [3/3] Verifying installation...
venv\Scripts\python.exe -c "import openai; print('OpenAI version:', openai.__version__)"

if %ERRORLEVEL% EQU 0 (
    echo.
    echo [OK] OpenAI package installed successfully!
) else (
    echo.
    echo [ERROR] Verification failed!
)

cd ..\..
echo.
pause
