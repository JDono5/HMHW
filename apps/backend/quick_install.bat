@echo off
echo Installing OpenAI package...
echo.

REM Kill processes
taskkill /F /IM python.exe 2>nul
taskkill /F /IM pip.exe 2>nul
timeout /t 2 /nobreak >nul

REM Create temp on F
if not exist "F:\HMHW\temp" mkdir "F:\HMHW\temp"

REM Install
venv\Scripts\python.exe -m pip install openai --no-cache-dir

echo.
echo Done!
pause
