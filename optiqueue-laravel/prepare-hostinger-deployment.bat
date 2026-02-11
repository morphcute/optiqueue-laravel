@echo off
echo 🚀 Preparing OptiQueue for Hostinger deployment...
echo.

REM Navigate to project directory
cd /d "%~dp0"

REM Build production assets
echo 📦 Building production assets...
call npm run build
if %errorlevel% neq 0 (
    echo ❌ Build failed! Please fix errors and try again.
    pause
    exit /b 1
)

REM Clear Laravel caches
echo 🧹 Clearing Laravel caches...
php artisan config:clear
php artisan cache:clear
php artisan view:clear
php artisan route:clear

REM Clear logs and temp files
echo 🗑️ Clearing logs and temporary files...
if exist "storage\logs" (
    del /q "storage\logs\*.*" 2>nul
)
if exist "storage\framework\cache\data" (
    del /q "storage\framework\cache\data\*.*" 2>nul
)
if exist "storage\framework\sessions" (
    del /q "storage\framework\sessions\*.*" 2>nul
)
if exist "storage\framework\views" (
    del /q "storage\framework\views\*.*" 2>nul
)
if exist "bootstrap\cache" (
    del /q "bootstrap\cache\*.*" 2>nul
)

echo.
echo ✅ Deployment preparation complete!
echo.
echo 📋 Next steps for FileZilla upload:
echo 1. Connect to your Hostinger FTP
echo 2. Upload these folders (in order):
echo    - vendor/ (first - largest folder)
echo    - public/build/ (your compiled assets)
echo    - All other files/folders (except node_modules)
echo.
echo ⚠️  IMPORTANT: DO NOT upload node_modules/
echo.
echo 📁 Files to include:
echo    ✅ app/, bootstrap/, config/, database/, public/, resources/, routes/, storage/, vendor/
echo    ✅ .env (configure for production first)
echo    ✅ artisan, composer.json, package.json, etc.
echo.
echo 📁 Files to exclude:
echo    ❌ node_modules/ (very large, unnecessary)
echo    ❌ .git/ (version control)
echo    ❌ storage/logs/* (cleared)
echo    ❌ storage/framework/cache/* (cleared)
echo.
pause