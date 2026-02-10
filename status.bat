@echo off
REM ============================================
REM HMHW Coach - Check Service Status
REM ============================================

echo.
echo ========================================
echo    HMHW Coach - Service Status
echo ========================================
echo.

REM Check Docker Desktop
echo [Docker Desktop]
docker info >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    echo   Status: RUNNING
) else (
    echo   Status: NOT RUNNING
    echo   Action: Start Docker Desktop
)
echo.

REM Check Qdrant
echo [Qdrant Vector Database]
curl -s http://localhost:6333 >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    echo   Status: RUNNING
    echo   URL:    http://localhost:6333/dashboard
) else (
    echo   Status: NOT RUNNING
    echo   Action: Run start_all.bat or apps\backend\infra\qdrant\run_qdrant.bat
)
echo.

REM Check Backend
echo [FastAPI Backend]
curl -s http://localhost:8000/health >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    echo   Status: RUNNING
    echo   URL:    http://localhost:8000
    echo   Health: http://localhost:8000/health
    echo   Docs:   http://localhost:8000/docs
) else (
    echo   Status: NOT RUNNING
    echo   Action: Run start_all.bat or: cd apps\backend ^&^& python -m uvicorn app.main:app --reload
)
echo.

REM Check Extension
echo [Chrome Extension]
if exist "%~dp0apps\extension\dist" (
    echo   Build:  FOUND at apps\extension\dist
    echo   Load:   chrome://extensions ^> Load unpacked ^> apps\extension\dist
) else (
    echo   Build:  NOT FOUND
    echo   Action: Run: npm run build:extension
)
echo.

echo ========================================
echo    Quick Commands
echo ========================================
echo.
echo   Start:  start_all.bat
echo   Stop:   stop_all.bat
echo   Status: status.bat (this file)
echo.
pause
