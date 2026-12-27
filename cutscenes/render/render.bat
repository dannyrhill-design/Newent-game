@echo off
rem Renders the game's films. Close it whenever you like: run it again and it goes on where it stopped. It ends by itself.
rem Choices are explained at the top of render.py. A moving try-out: render.bat --width 960 --step 3 --samples 48 --noise 0.08
setlocal
set "BLENDER=blender"
where blender >nul 2>nul || for /d %%D in ("%ProgramFiles%\Blender Foundation\Blender*") do set "BLENDER=%%D\blender.exe"
if "%TRAILER%"=="" set "TRAILER=%~dp0..\cinematic-trailer"
"%BLENDER%" -b "%TRAILER%\cinematic-dome.blend" -P "%~dp0render.py" -- %*
"%BLENDER%" -b "%~dp0flowers.blend" -P "%~dp0render.py" -- %*
"%BLENDER%" -b "%~dp0beast.blend" -P "%~dp0render.py" -- %*
"%BLENDER%" -b -P "%~dp0render.py" -- --join --trailer "%TRAILER%" %*
