@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 正在启动 媒析视界 (MediaDeck) 本地服务...
python server.py --open
if errorlevel 1 (
  echo.
  echo [提示] 未检测到可用的 Python 环境，正在直接用默认浏览器打开 index.html ...
  start "" "%~dp0index.html"
  pause
)
