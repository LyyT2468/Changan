@echo off
cd /d "%~dp0"
python v53-cloud\prepare.py
if errorlevel 1 echo Build failed. Do not deploy.
pause
