@echo off
REM Stop Qdrant vector database
echo ============================================================
echo HMHW Qdrant Vector Database - Stopping
echo ============================================================
echo.

REM Change to script directory (where docker-compose.yml is)
cd /d "%~dp0"

docker compose down

if %ERRORLEVEL% EQU 0 (
    echo.
    echo Qdrant stopped successfully
    echo Data preserved in: F:\HMHW\data\qdrant
    echo.
) else (
    echo.
    echo ERROR: Failed to stop Qdrant
    echo.
    exit /b 1
)
