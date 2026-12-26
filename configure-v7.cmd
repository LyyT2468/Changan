@echo off
cd /d "%~dp0"
for %%V in (3.12 3.13 3.11 3.10 3.14 3.15 3) do (
  py -%%V -c "import sys;sys.exit(sys.version_info < (3,10))" >nul 2>nul
  if not errorlevel 1 (
    py -%%V configure_v7.py
    goto done
  )
)
python -c "import sys;sys.exit(sys.version_info < (3,10))" >nul 2>nul
if errorlevel 1 (
  echo Install Python 3.10+ from python.org and enable Add Python to PATH.
  goto done
)
python configure_v7.py
:done
pause
