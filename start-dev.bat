@echo off
chcp 65001 >nul
title 复习助手 - 开发模式
cd /d "%~dp0"

echo ========================================
echo   复习助手 - 开发模式 (热更新)
echo ========================================
echo.

:: Kill any existing node on port 3000
echo [1/2] 清理端口 3000...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :3000') do (
    taskkill /f /pid %%a >nul 2>&1
)
timeout /t 2 /nobreak >nul

:: Start dev server
echo [2/2] 启动开发服务器...
echo.
echo   访问地址: http://localhost:3000
echo   按 Ctrl+C 停止
echo   修改代码后自动热更新
echo.
npx.cmd next dev -p 3000
pause
