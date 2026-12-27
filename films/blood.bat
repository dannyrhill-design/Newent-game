@echo off
rem Makes the two pools of blood, once. render.bat starts this by itself.
if not exist "%~dp0blood" mkdir "%~dp0blood"
if not exist "%~dp0blood\run.done" (%1 -b -P "%~dp0blood.py" -- run > "%~dp0blood\run.log" 2>&1 && echo done> "%~dp0blood\run.done")
if not exist "%~dp0blood\column.done" (%1 -b -P "%~dp0blood.py" -- column > "%~dp0blood\column.log" 2>&1 && echo done> "%~dp0blood\column.done")
