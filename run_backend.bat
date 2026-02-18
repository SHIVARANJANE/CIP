@echo off
rem Start backend server
cd .
REM Activate virtual environment and run uvicorn
call backend\venv\Scripts\activate.bat
REM Run from root so 'backend.main' import works
REM Use 'python -m uvicorn' to ensure we use the venv python
echo Starting Backend on IPv4: 0.0.0.0:8000
python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
pause
