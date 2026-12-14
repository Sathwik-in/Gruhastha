@echo off
title Starting Gruhastha Localhost...
echo Starting Backend (FastAPI on http://127.0.0.1:8000)...
start "Gruhastha Backend" cmd /k "python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload"

timeout /t 2 /nobreak >nul

echo Starting Frontend (Vite on http://localhost:5173)...
cd frontend
start "Gruhastha Frontend" cmd /k "npm run dev"

timeout /t 2 /nobreak >nul
echo Opening Gruhastha in browser...
start http://localhost:5173
