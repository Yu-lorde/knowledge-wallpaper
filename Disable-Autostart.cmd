@echo off
cd /d "%~dp0"
where py >nul 2>nul
if %errorlevel%==0 (
 py -3 tools\autostart.py disable %*
 goto :end
)
where python >nul 2>nul
if %errorlevel%==0 (
 python tools\autostart.py disable %*
 goto :end
)
echo Install Python 3.10+ from python.org first.
:end
pause
