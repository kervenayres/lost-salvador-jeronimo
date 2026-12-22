@echo off
chcp 65001 >nul
title Lost Salvador - Jeronimo
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js nao encontrado. Instale em nodejs.org e tente de novo. & pause & exit /b 1)
if not exist dist\index.html call npm run build
node tools\servir.mjs
if errorlevel 1 pause
