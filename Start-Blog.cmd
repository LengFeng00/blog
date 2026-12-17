@echo off
setlocal
cd /d "%~dp0"
where gh.exe >nul 2>&1
if errorlevel 1 set "PATH=%PATH%;%USERPROFILE%\.agent-reach\tools\gh\bin"
if not exist node_modules\markdown-it\package.json (
  call npm ci --ignore-scripts --no-audit --no-fund
  if errorlevel 1 goto failed
)
node studio\local.cjs
if not errorlevel 1 exit /b
:failed
pause
