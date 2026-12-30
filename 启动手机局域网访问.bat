@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 正在以【局域网手机访问模式】启动 媒析视界 (MediaDeck)...
echo 启动后，请确保 iPhone 与本机连接在同一个 Wi-Fi，用 Safari 打开下方显示的手机访问地址。
echo.
python -u server.py --lan --open
if errorlevel 1 (
  echo.
  echo [错误] 启动失败，请确认已安装 Python 3。
  pause
)
