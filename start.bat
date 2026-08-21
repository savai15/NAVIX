@echo off
title NAVIX Launcher
cd /d "%~dp0"

echo ============================================
echo   NAVIX - Starting Backend + Frontend
echo ============================================
echo.

REM Start backend in its own window
start "NAVIX Backend" cmd /k "cd /d "%~dp0backend" && echo [Backend] on http://localhost:4000 && npm start"

REM Start frontend in its own window (do NOT auto-open browser here)
start "NAVIX Frontend" cmd /k "cd /d "%~dp0frontend" && set BROWSER=none && echo [Frontend] starting... && npm start"

echo Waiting for the frontend to be ready...
echo.

:WAIT
powershell -NoProfile -Command "try { (Invoke-WebRequest -Uri http://localhost:3000 -UseBasicParsing -TimeoutSec 2).StatusCode } catch { 0 }" >nul 2>&1
if errorlevel 1 (
    timeout /t 3 /nobreak >nul
    goto WAIT
) else (
    REM Confirm the server actually answered (200/302)
    powershell -NoProfile -Command "$r=try{(Invoke-WebRequest -Uri http://localhost:3000 -UseBasicParsing -TimeoutSec 3).StatusCode}catch{0}; if($r -eq 200 -or $r -eq 302){exit 0}else{exit 1}" >nul 2>&1
    if errorlevel 1 (
        timeout /t 3 /nobreak >nul
        goto WAIT
    )
)

echo.
echo ============================================
echo   Frontend is ready! Opening browser...
echo ============================================
echo.
start "" http://localhost:3000

echo Done. Keep the two windows open while using NAVIX.
echo (Close the windows to stop the servers.)
pause
