@echo off
rem Nahraje hru na GitHub a vyda verzi. Pouziti: nahraj-na-git.bat 1.0.1
cd /d "%~dp0"
where git >nul 2>nul || (echo Chybi git, stahni ho z git-scm.com & pause & exit /b 1)
set V=%1
if "%V%"=="" set /p V=Cislo verze, napriklad 1.0.0: 
if "%V%"=="" exit /b 1
if not exist .git (
  git init -q -b main
  git remote add origin https://github.com/krovak1/mloci.git
  git fetch -q origin main 2>nul && git reset -q --mixed origin/main
)
powershell -NoProfile -Command "$e=New-Object Text.UTF8Encoding($false);$p=Join-Path (Get-Location) electron\package.json;$t=[IO.File]::ReadAllText($p);$t=([regex]\"version\": \"[^\"]+\").Replace($t,\"version\": \"%V%\",1);[IO.File]::WriteAllText($p,$t,$e);[IO.File]::WriteAllText((Join-Path (Get-Location) js\verze.js),\"export const VERZE = %V%;`n\",$e)"
if errorlevel 1 goto chyba
git add -A
git commit -q -m "Verze %V%"
git push -u origin main
if errorlevel 1 goto chyba
git tag -f v%V%
git push origin v%V%
if errorlevel 1 goto chyba
echo Odeslano. Balicky budou za chvili na https://github.com/krovak1/mloci/releases
pause
exit /b 0
:chyba
echo Nahrani se nepovedlo. Existuje na GitHubu repozitar krovak1/mloci?
pause
exit /b 1
