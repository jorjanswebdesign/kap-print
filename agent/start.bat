@echo off
cd /d "%~dp0"
if not exist node_modules call npm install
:loop
node agent.js
timeout /t 10
goto loop
