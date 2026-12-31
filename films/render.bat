@echo off
rem Renders both ending films. Close it whenever you like: run it again and it goes on where it stopped.
rem Try-out that moves:  render.bat --width 960 --step 3 --samples 8       The real thing:  render.bat   (2560 wide, 30 pictures a second)
rem The blood is made beside the rendering, on the processor, and only the last file needs it.
set "BLENDER=blender"
where blender >nul 2>nul || for /d %%D in ("%ProgramFiles%\Blender Foundation\Blender*") do set "BLENDER=%%D\blender.exe"
start "Making the blood" /min /belownormal cmd /c call "%~dp0blood.bat" "%BLENDER%"
for %%F in (failure-rooms failure-fall triumph-rooms triumph-end triumph-town) do if exist "%~dp0%%F.blend" "%BLENDER%" -b "%~dp0%%F.blend" -P "%~dp0render.py" -- %*
:wait
if not exist "%~dp0blood\column-30.done" (ping -n 60 127.0.0.1 >nul & goto wait)
"%BLENDER%" -b "%~dp0triumph-blood.blend" -P "%~dp0render.py" -- %*
"%BLENDER%" -b -P "%~dp0render.py" -- %* --join
