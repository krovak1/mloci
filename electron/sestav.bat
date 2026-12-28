@echo off
rem Sestavi instalator a portable exe. Oba soubory budou ve slozce vystup.
cd /d "%~dp0"
if exist web rmdir /s /q web
mkdir web
copy ..\index.html web\ >nul
copy ..\styl.css web\ >nul
copy ..\ZDROJE.md web\ >nul
copy ..\server\lan.js lan.js >nul
for %%d in (js vendor assets) do xcopy ..\%%d web\%%d\ /e /i /q >nul
call npm ci
if errorlevel 1 goto chyba
call npx electron-builder --publish never --win nsis portable --x64
if errorlevel 1 goto chyba
echo Hotovo, instalator i portable jsou ve slozce vystup
if not defined CI pause
exit /b 0
:chyba
echo Sestaveni se nepovedlo
if not defined CI pause
exit /b 1
