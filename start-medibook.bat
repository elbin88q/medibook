@echo off
title MediBook GP
echo.
echo === MediBook GP - Local Startup ===
echo.
echo 1) Building frontend for XAMPP...
call npm run build
if errorlevel 1 (
  echo Build failed. Run: npm install
  pause
  exit /b 1
)
echo.
echo 2) Starting Laravel API on http://127.0.0.1:8000 ...
start "MediBook API" cmd /k "cd /d "%~dp0backend" && c:\xampp\php\php.exe artisan serve --host=127.0.0.1 --port=8000"
echo.
echo === Open in browser ===
echo   Frontend (XAMPP): http://localhost/Medibook%%20GP/
echo   OR Dev server:    npm run dev  then http://localhost:5173
echo.
echo   API: http://127.0.0.1:8000/api/v1
echo.
echo Demo login: jamie.lawson@email.com / password123
echo.
pause
