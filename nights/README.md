# Night renders

Runs the full 2K renders on Danny's PC from 22:00 to 10:00 only. Windows starts and stops them; no AI is involved.

1. Copy this folder to `C:\Claude\nights`.
2. In `jobs.txt`, take the `#` away from the films that are approved. The first line goes first.
3. `powershell -ExecutionPolicy Bypass -File install.ps1` (`-Remove` takes it away again).

`night.log` says what happened. At 10:00 the render is stopped; the frame it was on is made again the next night.
A finished film leaves `done-<name>.txt`; delete that file to run the film again. You must be signed in (a locked screen is fine).
To stop for good: `install.ps1 -Remove`, and end `powershell.exe` and `blender.exe`.
To try it out: `night.ps1 -From 14:00 -To 14:05 -Jobs try.txt`.
