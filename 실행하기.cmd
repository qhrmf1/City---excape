@echo off
cd /d "%~dp0"
where node >nul 2>nul
if not errorlevel 1 (
  node scripts\serve.mjs
  goto done
)
set "CITY_NODE=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
if exist "%CITY_NODE%" (
  "%CITY_NODE%" scripts\serve.mjs
  goto done
)
echo Node.js is required. Install Node.js LTS, then open this file again.
:done
pause
