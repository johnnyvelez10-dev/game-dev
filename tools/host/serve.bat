@echo off
rem Serve Tactics Clash from this Windows PC so friends can play from a link.
rem Needs Git for Windows (for bash) and Python. Usage: double-click, or: tools\host\serve.bat [port]
cd /d "%~dp0..\.."
bash .claude/scripts/one-shot-share.sh prototypes/tactics-clash > nul
if errorlevel 2 (echo Could not build the shared copy. Is Git for Windows installed? & pause & exit /b 1)
set PORT=%1
if "%PORT%"=="" set PORT=8080
echo Tactics Clash is at http://localhost:%PORT%  (close this window to stop)
echo For friends elsewhere, run in a second window:  cloudflared tunnel --url http://localhost:%PORT%
cd prototypes\tactics-clash\dist
python -m http.server %PORT%
