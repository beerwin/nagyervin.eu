@echo off
REM Qwen3-30B-A3B (MoE, ~3B active params) - hybrid CPU/GPU offload
REM Expert weights stay in system RAM (-cmoe); attention/shared layers + KV cache go to GPU (-ngl 99)
REM Context set to the model's native max (40960); -np 1 = single slot (no concurrent
REM requests) which keeps this at ~67% VRAM (5.5/8 GB) instead of ~95% with the default 4 slots
REM Web UI + OpenAI-compatible API at http://127.0.0.1:8080
REM Note: Qwen3 "thinks" before answering by default - short max_tokens caps may cut off the final reply

cd /d "%~dp0bin"
llama-server.exe ^
  -m "%~dp0models\Qwen3-30B-A3B\Qwen3-30B-A3B-Q4_K_M.gguf" ^
  --path "%~dp0bin\webui" ^
  -ngl 99 ^
  -cmoe ^
  -np 1 ^
  -c 40960 ^
  -a qwen3-30b-a3b ^
  --host 127.0.0.1 ^
  --port 8080

pause
