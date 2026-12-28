@echo off
rem Spusti hru v prohlizeci. S Node.js funguje i hra po siti. Ukonceni: zavri toto okno.
title Mloci
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 goto bez
start "" cmd /c "timeout /t 2 >nul & start http://127.0.0.1:27960/"
node server\lan.js 27960
pause
exit /b
:bez
echo Bez Node.js nejde hra po siti, kampan a bitvy ano.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0server\server.ps1"
if errorlevel 1 pause
