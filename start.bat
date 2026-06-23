@echo off
chcp 65001 >nul
title 复习助手 - 启动中...
cd /d "%~dp0"

echo ========================================
echo   复习助手 (Review App) - 启动脚本
echo ========================================
echo.

:: Kill any existing node on port 3000
echo [1/3] 清理端口 3000...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :3000') do (
    taskkill /f /pid %%a >nul 2>&1
)
timeout /t 2 /nobreak >nul

:: Ensure database is in sync
echo [2/3] 检查数据库...
call npx.cmd prisma db push --accept-data-loss >nul 2>&1
echo   数据库就绪

:: Start
echo [3/3] 启动服务器...
echo.
echo   访问地址: http://localhost:3000
echo   按 Ctrl+C 停止服务器
echo.
npx.cmd next start -p 3000
pause