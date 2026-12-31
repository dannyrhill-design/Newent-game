@echo off
rem Renders the cinematic trailer. Close it whenever you like: run it again and it goes on where it stopped.
rem Choices are explained at the top of render.py. A moving try-out: render.bat --width 960 --step 3 --samples 48 --noise 0.08
set "BLENDER=blender"
where blender >nul 2>nul || for /d %%D in ("%ProgramFiles%\Blender Foundation\Blender*") do set "BLENDER=%%D\blender.exe"
for %%F in ("%~dp0cinematic-*.blend") do "%BLENDER%" -b "%%F" -P "%~dp0render.py" -- %*
pause
