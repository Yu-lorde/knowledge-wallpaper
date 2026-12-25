@echo off
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel%==0 (
  py -3 tools\serve.py --open
  goto :end
)
where python >nul 2>nul
if %errorlevel%==0 (
  python tools\serve.py --open
  goto :end
)
echo Please install Python 3.10+ from https://www.python.org/downloads/windows/
:end
pause
