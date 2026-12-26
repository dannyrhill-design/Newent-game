@echo off
rem Renders both ending films. Close it whenever you like: run it again and it goes on where it stopped.
rem Try-out that moves:  render.bat --width 960 --step 2 --samples 8       The real thing:  render.bat
set "BLENDER=blender"
where blender >nul 2>nul || for /d %%D in ("%ProgramFiles%\Blender Foundation\Blender*") do set "BLENDER=%%D\blender.exe"
if not exist "%~dp0blood\run.done" "%BLENDER%" -b -P "%~dp0blood.py" -- run && echo done> "%~dp0blood\run.done"
if not exist "%~dp0blood\column.done" "%BLENDER%" -b -P "%~dp0blood.py" -- column && echo done> "%~dp0blood\column.done"
for %%F in (failure-rooms failure-fall triumph-end triumph-rooms triumph-blood triumph-town) do if exist "%~dp0%%F.blend" "%BLENDER%" -b "%~dp0%%F.blend" -P "%~dp0render.py" -- %*
"%BLENDER%" -b -P "%~dp0render.py" -- %* --join
pause
