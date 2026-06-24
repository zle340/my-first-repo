@echo off
chcp 65001 >nul
title 推送到 GitHub

cd /d "%~dp0"

echo ========================================
echo   推送代码到 GitHub
echo ========================================
echo.
echo   仓库: https://github.com/zle340/my-first-repo
echo   标签: review.app-1.0
echo.

:: 先关掉 VPN 代理（如果开了的话），否则取消下面两行的注释
:: set HTTP_PROXY=
:: set HTTPS_PROXY=

echo [1/2] 推送到 GitHub...
git push origin master --tags

if %ERRORLEVEL% EQU 0 (
    echo.
    echo [2/2] ✅ 推送成功！
    echo.
    echo   查看仓库:
    echo   https://github.com/zle340/my-first-repo
) else (
    echo.
    echo ❌ 推送失败，可能原因：
    echo   1. 网络连接问题 — 试试关掉 VPN
    echo   2. 需要登录 — 可能会弹出 GitHub 登录窗口
    echo.
    echo   手动运行:
    echo   git push origin master --tags
)

echo.
pause