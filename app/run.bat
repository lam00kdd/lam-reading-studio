@echo off
setlocal
cd /d "%~dp0"
set "PORT=8000"
set "APP_URL=http://localhost:%PORT%"

echo.
echo LAM Reading Studio - local access
echo   localhost:  http://localhost:%PORT%
echo   loopback:   http://127.0.0.1:%PORT%
echo   Dien thoai: cac dia chi IPv4 cua may tinh:
for /f "tokens=2 delims=:" %%A in ('ipconfig ^| findstr /i "IPv4"') do for /f "tokens=*" %%B in ("%%A") do call :show_ip "%%B"
echo.
echo Ghi chu: Dien thoai va may tinh can cung mang Wi-Fi/LAN. HTTP bang IP co the mo giao dien,
echo nhung trinh duyet dien thoai thuong yeu cau HTTPS de cap quyen camera/micro.
echo.

where py >nul 2>nul
if %errorlevel%==0 (
  start "LAM Reading Studio" "%APP_URL%"
  py -m http.server %PORT%
  goto :done
)

where python >nul 2>nul
if %errorlevel%==0 (
  start "LAM Reading Studio" "%APP_URL%"
  python -m http.server %PORT%
  goto :done
)

echo Python was not found. Install Python or run this command from PowerShell:
echo   python -m http.server %PORT% --directory "%~dp0"
echo.
pause

:done
endlocal
exit /b

:show_ip
set "LAN_IP=%~1"
if "%LAN_IP%"=="" exit /b
if "%LAN_IP:~0,4%"=="127." exit /b
if "%LAN_IP:~0,7%"=="169.254" exit /b
echo   http://%LAN_IP%:%PORT%
exit /b
