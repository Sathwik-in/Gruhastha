@echo off
title Grihastha - Dev Server Runner
set "PATH=C:\Program Files\nodejs;C:\Users\ksath\AppData\Local\Programs\Python\Python312;C:\Users\ksath\AppData\Local\Programs\Python\Python312\Scripts;%PATH%"

echo Starting Grihastha in Development Mode...
start "Grihastha Backend (Port 8000)" cmd /k "cd /d %~dp0backend && python -m uvicorn app.main:app --port 8000 --reload"
start "Grihastha Frontend (Port 5173)" cmd /k "cd /d %~dp0frontend && npm run dev"

echo Backend running on http://localhost:8000
echo Frontend running on http://localhost:5173
echo.
