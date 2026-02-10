@echo off
REM Start Qdrant vector database with Docker Compose
echo ============================================================
echo HMHW Qdrant Vector Database - Starting
echo ============================================================
echo.

REM Ensure data directory exists
if not exist "F:\HMHW\data\qdrant" (
    echo Creating Qdrant data directory...
    mkdir "F:\HMHW\data\qdrant"
    echo Created: F:\HMHW\data\qdrant
    echo.
)

REM Change to script directory (where docker-compose.yml is)
cd /d "%~dp0"

REM Start Qdrant
echo Starting Qdrant container...
docker compose up -d

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ============================================================
    echo Qdrant started successfully!
    echo ============================================================
    echo.
    echo REST API:      http://localhost:6333
    echo Web Dashboard: http://localhost:6333/dashboard
    echo gRPC API:      localhost:6334
    echo.
    echo Data persisted to: F:\HMHW\data\qdrant
    echo.
    echo Check status with:
    echo   docker compose ps
    echo.
    echo Stop with:
    echo   stop_qdrant.bat
    echo.
    echo Verify health:
    echo   curl http://localhost:6333/
    echo.
    echo ============================================================
) else (
    echo.
    echo ERROR: Failed to start Qdrant
    echo Make sure Docker Desktop is running
    echo.
    exit /b 1
)
