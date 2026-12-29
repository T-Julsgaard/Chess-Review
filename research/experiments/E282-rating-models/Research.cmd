@echo off
setlocal
cd /d "%~dp0..\..\.."
set "script=research/experiments/E282-rating-models/runner.mjs"
:menu
node "%script%" status
if errorlevel 1 goto failed
echo.
echo [P] Pause and wait for a safe shutdown
echo [R] Resume in background
echo [S] Refresh status
echo [Q] Close menu and leave research as it is
choice /C PRSQ /N
if errorlevel 4 exit /b
if errorlevel 3 goto menu
if errorlevel 2 goto resume
node "%script%" pause
if errorlevel 1 goto failed
node "%~dp0wait-for-stop.mjs"
if errorlevel 1 goto failed
goto menu
:resume
powershell.exe -NoProfile -Command "Start-Process -FilePath (Get-Command node).Source -ArgumentList @('%script%','resume') -WindowStyle Hidden -WorkingDirectory $PWD.Path -ErrorAction Stop"
if errorlevel 1 goto failed
timeout /t 2 /nobreak >nul
goto menu
:failed
echo Unable to verify the controller. Check status before shutting down.
pause
exit /b 1
