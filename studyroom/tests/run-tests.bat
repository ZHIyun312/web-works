@echo off
chcp 65001 >nul
cd /d "%~dp0.."
echo.
echo   Jingyuan - unit tests
echo   ==========================================
echo.
set "NODE=node"
where node >nul 2>nul || set "NODE=D:\dsk\resources\runtime\primary-runtime\dependencies\node\bin\node.exe"
where node >nul 2>nul || echo   (system Node not found, using bundled runtime)
echo.
"%NODE%" --test tests\date.test.mjs tests\booking.test.mjs tests\migrate.test.mjs
echo.
echo   ==========================================
echo   Check the "pass" number above - should be 54.
echo.
pause