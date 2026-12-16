@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist node_modules (
  echo [1/2] 正在安装项目依赖...
  npm install
  if errorlevel 1 (
    echo.
    echo 安装失败，请检查网络连接和 Node.js。
    pause
    exit /b 1
  )
)
echo [2/2] 正在启动 3D 校园预览...
npm run dev
pause
