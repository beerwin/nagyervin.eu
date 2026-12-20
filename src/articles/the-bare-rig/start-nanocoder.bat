@echo off
setlocal

echo ============================================
echo   Nanocoder + llama.cpp launcher
echo ============================================
echo   1) Qwen3-4B-Instruct-2507   (fast, 24576 ctx)
echo   2) Llama-3.1-8B-Instruct    (all-rounder, 10240 ctx)
echo   3) Qwen3-30B-A3B (MoE)      (best quality, 40960 ctx, hybrid CPU/GPU)
echo ============================================
set /p CHOICE="Enter 1, 2, or 3: "

if "%CHOICE%"=="1" (
    set SCRIPT=start-qwen3-4b.bat
    set ALIAS=qwen3-4b
) else if "%CHOICE%"=="2" (
    set SCRIPT=start-llama3.1-8b.bat
    set ALIAS=llama3.1-8b
) else if "%CHOICE%"=="3" (
    set SCRIPT=start-qwen3-30b-a3b.bat
    set ALIAS=qwen3-30b-a3b
) else (
    echo Invalid choice.
    pause
    exit /b 1
)

echo.
echo Starting llama-server (%ALIAS%) in a new window...
start "llama-server: %ALIAS%" cmd /k "%~dp0%SCRIPT%"

echo Waiting for the server to become ready...
powershell -NoProfile -Command ^
  "$ok=$false; for ($i=0; $i -lt 90; $i++) { try { $r = Invoke-WebRequest -Uri http://127.0.0.1:8080/health -UseBasicParsing -TimeoutSec 2; if ($r.StatusCode -eq 200) { $ok=$true; break } } catch {}; Start-Sleep -Seconds 2 }; if (-not $ok) { exit 1 }"

if errorlevel 1 (
    echo.
    echo Server did not become ready in time. Check the llama-server window for errors.
    pause
    exit /b 1
)

echo Server is up. Launching Nanocoder with %ALIAS%...
echo.
nanocoder --provider llama-cpp --model %ALIAS%

echo.
echo Nanocoder exited. The llama-server window is still running in the background
echo (title "llama-server: %ALIAS%") - close it or Ctrl+C in it to stop the model.
pause
