@echo off
REM Qwen3-4B-Instruct-2507 - fast, fully GPU-offloaded small model
REM Context pushed to 24576 (~80% VRAM, single-slot); -np 1 = single slot (no concurrent requests)
REM Web UI + OpenAI-compatible API at http://127.0.0.1:8080

cd /d "%~dp0bin"
llama-server.exe ^
  -m "%~dp0models\Qwen3-4B-Instruct-2507\Qwen3-4B-Instruct-2507-Q4_K_M.gguf" ^
  --path "%~dp0bin\webui" ^
  -ngl 99 ^
  -np 1 ^
  -c 24576 ^
  -a qwen3-4b ^
  --host 127.0.0.1 ^
  --port 8080

pause
