@echo off
REM HMHW Coach Backend - Development Server

echo ============================================================
echo HMHW Coach Backend - Starting Development Server
echo ============================================================
echo.

REM Check if venv exists
if not exist "venv\" (
    echo [ERROR] Virtual environment not found!
    echo Please run: python -m venv venv
    echo Then: venv\Scripts\pip install -r requirements.txt
    pause
    exit /b 1
)

REM Check if .env exists
if not exist ".env" (
    echo [WARN] .env file not found!
    echo Please copy .env.example to .env and configure your API keys.
    echo.
    pause
)

echo Starting Uvicorn server on http://127.0.0.1:8001
echo Press Ctrl+C to stop
echo.

REM Start server
venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8001 --reload
