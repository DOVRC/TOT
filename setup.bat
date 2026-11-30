@echo off
setlocal EnableExtensions EnableDelayedExpansion

set "ROOT=%~dp0"
set "ROOT=%ROOT:~0,-1%"

echo.
echo ========================================
echo  TOT setup
echo  Transfer of Techniques
echo ========================================
echo Repository: "%ROOT%"
echo.

where node >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Node.js was not found on PATH.
  echo Install a supported Node.js LTS release, then re-run setup.bat.
  exit /b 1
)

where npm >nul 2>&1
if errorlevel 1 (
  echo [ERROR] npm was not found on PATH.
  exit /b 1
)

for /f "tokens=*" %%v in ('node -v') do set "NODE_VERSION=%%v"
for /f "tokens=*" %%v in ('npm -v') do set "NPM_VERSION=%%v"
echo Node.js: %NODE_VERSION%
echo npm:     %NPM_VERSION%
echo.

call :install_app "frontend"
if errorlevel 1 exit /b 1

call :install_app "backend"
if errorlevel 1 exit /b 1

call :ensure_env "frontend"
call :ensure_env "backend"

echo.
echo Setup completed.
echo.
echo Next steps:
echo   1. Create the Firebase project and web app.
echo   2. Fill Firebase values in "frontend\.env.local".
echo   3. Set FIREBASE_PROJECT_ID in "backend\.env.local".
echo   4. Configure Application Default Credentials or GOOGLE_APPLICATION_CREDENTIALS.
echo   5. Double-click start.bat to launch both apps.
echo.
echo Manual Firebase fields still required:
echo   frontend: VITE_FIREBASE_API_KEY, VITE_FIREBASE_AUTH_DOMAIN,
echo             VITE_FIREBASE_PROJECT_ID, VITE_FIREBASE_APP_ID,
echo             VITE_FIREBASE_APPCHECK_SITE_KEY
echo   backend:  FIREBASE_PROJECT_ID, GOOGLE_APPLICATION_CREDENTIALS or ADC
echo.
exit /b 0

:install_app
set "APP=%~1"
set "APP_DIR=%ROOT%\%APP%"
if not exist "%APP_DIR%\package.json" (
  echo [ERROR] Missing "%APP_DIR%\package.json"
  exit /b 1
)

echo ---- Installing %APP% dependencies ----
pushd "%APP_DIR%"

if exist "node_modules\" (
  echo [%APP%] node_modules already present - refreshing with npm install
  call npm.cmd install
  set "INSTALL_EXIT=!ERRORLEVEL!"
) else if exist "package-lock.json" (
  call npm.cmd ci
  set "INSTALL_EXIT=!ERRORLEVEL!"
  if not "!INSTALL_EXIT!"=="0" (
    echo [WARN] npm ci failed for %APP%. Falling back to npm install.
    call npm.cmd install
    set "INSTALL_EXIT=!ERRORLEVEL!"
  )
) else (
  call npm.cmd install
  set "INSTALL_EXIT=!ERRORLEVEL!"
)

popd
if not "!INSTALL_EXIT!"=="0" (
  echo [ERROR] Dependency installation failed for %APP%.
  echo Tip: stop running dev servers that lock native modules, then retry.
  exit /b 1
)
echo [%APP%] dependencies ready.
echo.
exit /b 0

:ensure_env
set "APP=%~1"
set "EXAMPLE=%ROOT%\%APP%\.env.example"
set "LOCALENV=%ROOT%\%APP%\.env.local"
if not exist "%EXAMPLE%" (
  echo [WARN] Missing env example for %APP%.
  exit /b 0
)
if exist "%LOCALENV%" (
  echo [%APP%] .env.local already exists - leaving it unchanged.
) else (
  copy /Y "%EXAMPLE%" "%LOCALENV%" >nul
  echo [%APP%] created .env.local from .env.example
)
exit /b 0