@echo off
chcp 65001 >nul

echo.
echo   ============================================
echo    昀的图书自习室 . 校园共享自习室预约系统
echo   ============================================
echo.
echo   正在启动本地服务器（端口 8080）...
echo.

start "JY-Server-DoNotClose" /min python -m http.server 8080 --directory "%~dp0."

timeout /t 2 >nul
start "" "http://127.0.0.1:8080/index.html"

echo   浏览器已打开。如果显示无法访问，等一秒刷新即可。
echo.
echo   任务栏里会有一个最小化的黑窗口 "JY-Server-DoNotClose"，
echo   那就是服务器本体。关掉它网站就停了，用完记得关。
echo.
pause