@echo off
rem Build dist\NetworkPulse\ (NetworkPulse.exe + NetworkPulse-setup.exe) and dist\NetworkPulse-win64.zip
rem Uses a separate virtualenv in build\venv so the main Python install is untouched.
rem (ASCII only: cmd.exe misreads UTF-8 text inside .bat files)
cd /d "%~dp0.."

if not exist build\venv\Scripts\python.exe (
  python -m venv build\venv || goto :fail
  build\venv\Scripts\python -m pip install --upgrade pip >nul
  build\venv\Scripts\python -m pip install pyinstaller==6.11.1 -r requirements.txt || goto :fail
)

rem PyInstaller deletes dist\NetworkPulse. Move the user's config.json (password, TOTP)
rem and data\ (history database, log) to build\keep first and put them back afterwards.
rem They are put back after zipping, so the zip never contains them.
if exist build\keep rmdir /s /q build\keep
mkdir build\keep
if exist dist\NetworkPulse\config.json move /y dist\NetworkPulse\config.json build\keep\config.json >nul
if exist dist\NetworkPulse\data move /y dist\NetworkPulse\data build\keep\data >nul

build\venv\Scripts\python -m PyInstaller --noconfirm --clean --distpath dist --workpath build\pyinstaller packaging\networkpulse.spec || goto :restore_fail
copy /y README.md dist\NetworkPulse\README.md >nul
powershell -NoProfile -Command "Compress-Archive -Force -Path dist\NetworkPulse -DestinationPath dist\NetworkPulse-win64.zip" || goto :restore_fail
if exist build\keep\config.json move /y build\keep\config.json dist\NetworkPulse\config.json >nul
if exist build\keep\data move /y build\keep\data dist\NetworkPulse\data >nul
echo.
echo Done: dist\NetworkPulse\NetworkPulse.exe
echo  zip: dist\NetworkPulse-win64.zip
exit /b 0

:restore_fail
if not exist dist\NetworkPulse mkdir dist\NetworkPulse
if exist build\keep\config.json move /y build\keep\config.json dist\NetworkPulse\config.json >nul
if exist build\keep\data move /y build\keep\data dist\NetworkPulse\data >nul
:fail
echo Build failed
exit /b 1
