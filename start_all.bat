@echo off
REM ============================================
REM HMHW Coach - Start All Services
REM ============================================

echo.
echo ========================================
echo    HMHW Coach - Starting All Services
echo ========================================
echo.

REM Check if Docker Desktop is running
echo [1/3] Checking Docker Desktop...
docker info >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ERROR] Docker Desktop is not running!
    echo.
    echo Please start Docker Desktop and try again.
    echo You can find Docker Desktop in your Start menu.
    echo.
    pause
    exit /b 1
)
echo [OK] Docker Desktop is running
echo.

REM Start Qdrant
echo [2/3] Starting Qdrant Vector Database...
cd /d "%~dp0apps\backend\infra\qdrant"
call run_qdrant.bat
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ERROR] Failed to start Qdrant!
    echo.
    pause
    exit /b 1
)
echo.

REM Wait a moment for Qdrant to fully start
echo Waiting 3 seconds for Qdrant to initialize...
timeout /t 3 /nobreak >nul
echo.

REM Start Backend
echo [3/3] Starting FastAPI Backend...
cd /d "%~dp0apps\backend"

REM Check if .env exists
if not exist ".env" (
    echo.
    echo [WARNING] .env file not found!
    echo Please create .env with your OPENAI_API_KEY
    echo.
    echo Copy .env.example to .env and add your API key:
    echo   copy .env.example .env
    echo.
    pause
    exit /b 1
)

REM Check if OpenAI key is set
findstr /C:"OPENAI_API_KEY=" .env >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [WARNING] OPENAI_API_KEY not found in .env!
    echo Please add your OpenAI API key to .env
    echo.
    pause
    exit /b 1
)

echo.
echo Starting backend on http://localhost:8000
echo Press Ctrl+C to stop the backend
echo.
echo ========================================
echo    All Services Started!
echo ========================================
echo.
echo Services:
echo   - Qdrant:      http://localhost:6333/dashboard
echo   - Backend API: http://localhost:8000
echo   - Health:      http://localhost:8000/health
echo.
echo Extension:
echo   1. Open Chrome: chrome://extensions
echo   2. Enable "Developer mode" (top right)
echo   3. Click "Load unpacked"
echo   4. Select: %~dp0apps\extension\dist
echo   5. Open any webpage and click the extension icon
echo.
echo ========================================
echo.

REM Start backend (this will block until Ctrl+C)
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload

REM This will only run if backend stops
echo.
echo Backend stopped.
echo.
echo To stop Qdrant, run: apps\backend\infra\qdrant\stop_qdrant.bat
echo.
pause
