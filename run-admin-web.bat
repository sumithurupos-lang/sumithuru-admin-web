@echo off
title CloudPOS Admin Dashboard Web Hub
cd /d "%~dp0"

echo ========================================================
echo   CloudPOS — Real-Time Admin Web Hub
echo   Starting web server on http://localhost:3000 ...
echo ========================================================

start "" cmd /c "timeout /t 1 /nobreak >nul & start http://localhost:3000"
python -m http.server 3000
pause
