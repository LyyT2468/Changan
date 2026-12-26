@echo off
cd /d "%~dp0v53-cloud\build"
if errorlevel 1 goto done
if not exist wrangler.jsonc goto done
if not exist ..\ready.flag (echo Run prepare-v53.cmd successfully first. & goto done)
where npm >nul 2>nul
if errorlevel 1 (echo Install Node.js LTS first. & goto done)
echo Deploys to Worker changan1000. Review report.txt and public assets before proceeding.
choice /M "Deploy reviewed public assets now"
if errorlevel 2 goto done
call npx --yes wrangler@4 deploy --config wrangler.jsonc
:done
pause
