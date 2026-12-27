@echo off
setlocal
for %%I in ("%~dp0.") do set "APP_ROOT=%%~fI"
cd /d "%APP_ROOT%"
if not exist "%APP_ROOT%\node_modules\electron\dist\electron.exe" (
  echo Electron n'est pas encore installe dans ce dossier.
  echo Lancez installer.bat une premiere fois avec une connexion Internet.
  pause
  exit /b 1
)
wscript.exe "%APP_ROOT%\lancer-sr1-foot.vbs"
exit /b 0
