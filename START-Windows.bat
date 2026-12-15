@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo  Node.js saknas. Ladda ner och installera "LTS" fran https://nodejs.org och dubbelklicka sedan pa den har filen igen.
  echo.
  pause
  exit /b
)
start "" http://localhost:3000/tv
node server.js
pause
