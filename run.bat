@echo off
title Grihastha - Household Management Platform
echo ========================================================
echo   Starting Grihastha All-in-One Household Platform
echo ========================================================
echo.

REM Add installed Python and Node.js to PATH
set "PATH=C:\Program Files\nodejs;C:\Users\ksath\AppData\Local\Programs\Python\Python312;C:\Users\ksath\AppData\Local\Programs\Python\Python312\Scripts;%PATH%"

cd /d "%~dp0backend"
echo [1/2] Seeding database and starting full-stack server on http://localhost:8000 ...
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
pause
