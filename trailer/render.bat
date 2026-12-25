@echo off
rem Renders the trailer. Close it whenever you like: run it again and it goes on where it stopped.
rem Choices are explained at the top of render.py, for example: render.bat --width 1280 --step 2
set "BLENDER=blender"
where blender >nul 2>nul || for /d %%D in ("%ProgramFiles%\Blender Foundation\Blender*") do set "BLENDER=%%D\blender.exe"
"%BLENDER%" -b "%~dp0newent-trailer.blend" -P "%~dp0render.py" -- %*
pause
