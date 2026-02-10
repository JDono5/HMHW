@echo off
REM ============================================
REM HMHW Coach - Run Evaluation Suite
REM ============================================

echo.
echo ========================================
echo    HMHW Coach - Evaluation Runner
echo ========================================
echo.

REM Change to backend directory
cd /d "%~dp0.."

REM Check if venv exists
if not exist "venv\Scripts\python.exe" (
    echo [ERROR] Python venv not found!
    echo Please run: python -m venv venv
    echo Then: venv\Scripts\pip install -r requirements.txt
    echo.
    pause
    exit /b 1
)

REM Set mock mode for testing without OpenAI
set EVAL_FAKE_LLM=1

echo [INFO] Running evaluation suite...
echo [INFO] Mock mode: EVAL_FAKE_LLM=1
echo.

REM Run evaluations
venv\Scripts\python.exe -m app.evals.eval_runner --dataset evals\hmhw_golden.jsonl --outdir evals\results --strict

REM Capture exit code
set EXIT_CODE=%ERRORLEVEL%

echo.
if %EXIT_CODE% EQU 0 (
    echo ========================================
    echo    ✅ EVALUATION PASSED
    echo ========================================
    echo.
    echo Results: evals\results\latest.json
    echo Report:  evals\results\latest.md
) else (
    echo ========================================
    echo    ❌ EVALUATION FAILED
    echo ========================================
    echo.
    echo Check report: evals\results\latest.md
)
echo.

pause
exit /b %EXIT_CODE%
