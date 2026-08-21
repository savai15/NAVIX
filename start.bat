@echo off
title NAVIX Launcher
cd /d "%~dp0"

echo ============================================
echo   NAVIX - Port AI Control Tower
echo ============================================
echo.

echo Killing any existing node processes...
taskkill /F /IM node.exe >nul 2>&1
timeout /t 2 /nobreak >nul

echo Starting backend on http://localhost:4000 ...
echo (Frontend is served by the backend directly)
echo.

start "NAVIX Backend" cmd /k "cd /d "%~dp0backend" && echo [Backend] on http://localhost:4000 && npm start"

timeout /t 3 /nobreak >nul

echo.
echo ============================================
echo   Backend ready! Opening browser...
echo ============================================
echo.
start "" http://localhost:4000

echo Done. Keep the backend window open while using NAVIX.
pause
