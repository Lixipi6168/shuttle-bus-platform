@echo off
chcp 65001 >nul
echo.
echo ==========================================
echo    🚌 通勤班车管理平台 - 快速启动
echo ==========================================
echo.

cd /d "C:\Users\lp\Desktop\shuttle-bus-platform"

echo 正在检查依赖...
if not exist "node_modules" (
    echo 首次运行，正在安装依赖...
    call npm install
    if errorlevel 1 (
        echo 安装依赖失败，请检查网络连接
        pause
        exit /b 1
    )
)

echo.
echo 正在启动服务器...
echo 管理后台地址: http://localhost:3000/admin
echo.
start http://localhost:3000/admin

npm start

pause