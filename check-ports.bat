@echo off
echo Digital Twin Platform - Port Check
echo ====================================
echo.

echo Checking port 3000 (should be empty or show i.sustain):
netstat -ano | findstr :3000
echo.

echo Checking port 3001 (should show Digital Twin Docker):
netstat -ano | findstr :3001
echo.

echo Digital Twin Platform should be accessible at:
echo http://localhost:3001
echo.

echo If you see TailwindCSS errors, kill the process using port 3000:
echo taskkill /f /pid [PID_NUMBER_FROM_ABOVE]