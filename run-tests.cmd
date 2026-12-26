@echo off
cd /d "%~dp0"
where py >nul 2>nul
if not errorlevel 1 (
  py -3 -m unittest discover -s . -v
) else (
  python -m unittest discover -s . -v
)
pause
