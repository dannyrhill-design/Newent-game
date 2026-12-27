@echo off
rem Renders the birds of prey ending's film. Close it whenever you like: run it again and it goes on where it stopped. It ends by itself.
rem Choices are explained at the top of render.py. One picture of each shot, to try it: render.bat --test
setlocal
set "BLENDER=blender"
where blender >nul 2>nul || for /d %%D in ("%ProgramFiles%\Blender Foundation\Blender*") do set "BLENDER=%%D\blender.exe"
rem the two scene files travel in pieces
for %%F in (birds-train birds-sky) do if not exist "%~dp0%%F.blend" copy /b "%~dp0%%F.blend.*" "%~dp0%%F.blend" >nul
if "%TRAILER%"=="" set "TRAILER=%~dp0..\cinematic-trailer"
"%BLENDER%" -b "%~dp0birds-train.blend" -P "%~dp0render.py" -- %*
"%BLENDER%" -b "%TRAILER%\cinematic-town-sun.blend" -P "%~dp0render.py" -- %*
echo %* | find "--test" >nul || "%BLENDER%" -b -P "%~dp0render.py" -- --join %*
