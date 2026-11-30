@echo off
setlocal EnableExtensions EnableDelayedExpansion

set "ROOT=%~dp0"
set "ROOT=%ROOT:~0,-1%"

echo.
echo ========================================
echo  TOT development launcher
echo ========================================
echo Repository: "%ROOT%"
echo Frontend:   http://127.0.0.1:5173
echo Backend:    http://127.0.0.1:8000
echo.

if not exist "%ROOT%\frontend\node_modules\" (
  echo [ERROR] Frontend dependencies are missing.
  echo Run setup.bat first.
  exit /b 1
)

if not exist "%ROOT%\backend\node_modules\" (
  echo [ERROR] Backend dependencies are missing.
  echo Run setup.bat first.
  exit /b 1
)

call :port_in_use 5173
if not errorlevel 1 (
  echo [ERROR] Port 5173 is already in use.
  echo Stop the existing process or use a different terminal session.
  exit /b 1
)

call :port_in_use 8000
if not errorlevel 1 (
  echo [WARN] Port 8000 is already in use. Backend window may fail to bind.
  echo Frontend will still start independently.
)

echo Starting backend in a new window...
start "TOT Backend" cmd /k "cd /d \"%ROOT%\backend\" && echo TOT Backend && echo URL: http://127.0.0.1:8000 && echo. && call npm.cmd run dev"

timeout /t 2 /nobreak >nul

echo Starting frontend in a new window...
start "TOT Frontend" cmd /k "cd /d \"%ROOT%\frontend\" && echo TOT Frontend && echo URL: http://127.0.0.1:5173 && echo. && call npm.cmd run dev"

echo.
echo Launched independent terminal windows for frontend and backend.
echo Close each window to stop that process independently.
echo The frontend can operate even if the backend fails.
echo.
exit /b 0

:port_in_use
set "PORT=%~1"
netstat -ano | findstr /R /C:":%PORT% .*LISTENING" >nul 2>&1
if errorlevel 1 (
  exit /b 1
) else (
  exit /b 0
)