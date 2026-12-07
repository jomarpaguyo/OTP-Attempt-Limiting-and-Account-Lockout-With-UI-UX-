@echo off
cd /d "%~dp0"
set "PYTHON=python"
if exist "..\.demo-env\Scripts\python.exe" set "PYTHON=..\.demo-env\Scripts\python.exe"
"%PYTHON%" -c "import fastapi, uvicorn" 2>nul
if errorlevel 1 (
  "%PYTHON%" -m pip install -r requirements.txt
  if errorlevel 1 goto failed
)
"%PYTHON%" launch_dashboard.py
if not errorlevel 1 exit /b
:failed
pause
