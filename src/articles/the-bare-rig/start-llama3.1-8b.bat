@echo off
REM Meta-Llama-3.1-8B-Instruct - stronger all-rounder, fully GPU-offloaded
REM Context pushed to 10240 (~79% VRAM, single-slot); -np 1 = single slot (no concurrent requests)
REM Web UI + OpenAI-compatible API at http://127.0.0.1:8080

cd /d "%~dp0bin"
llama-server.exe ^
  -m "%~dp0models\Meta-Llama-3.1-8B-Instruct\Meta-Llama-3.1-8B-Instruct-Q4_K_M.gguf" ^
  --path "%~dp0bin\webui" ^
  -ngl 99 ^
  -np 1 ^
  -c 10240 ^
  -a llama3.1-8b ^
  --host 127.0.0.1 ^
  --port 8080

pause
