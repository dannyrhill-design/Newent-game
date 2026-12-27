# Runs the full film renders at night only: from 21:00 to 12:00 on this computer's clock.
# Windows' Task Scheduler starts it (install.bat sets that up). It takes the jobs in jobs.txt one after the other,
# stops whatever is running at 12:00, and goes on the next night: both films' render.py skip finished frames and
# make a frame again that was cut off half-written.
#   night.ps1 -From 21:00 -To 12:00 -Jobs jobs.txt
#   night.ps1 -Until '2026-12-29 12:00'     starts now and runs day and night until then
param([string]$From = '21:00', [string]$To = '12:00', [string]$Jobs = (Join-Path $PSScriptRoot 'jobs.txt'), [string]$Until = '')
$ErrorActionPreference = 'Stop'
$log = Join-Path $PSScriptRoot 'night.log'
function Say($text) { $line = '{0:yyyy-MM-dd HH:mm:ss}  {1}' -f (Get-Date), $text; Write-Output $line; Add-Content -Path $log -Value $line -Encoding ASCII }
function MinutesLeft {   # until the end of the window; 0 outside it
    if ($Until) { return [Math]::Max(0, ([datetime]$Until - (Get-Date)).TotalMinutes) }
    $n = (Get-Date).TimeOfDay; $a = [TimeSpan]::Parse($From); $b = [TimeSpan]::Parse($To)
    if ($a -lt $b) { if ($n -ge $a -and $n -lt $b) { return ($b - $n).TotalMinutes } else { return 0 } }
    if ($n -ge $a) { return ($b - $n).TotalMinutes + 1440 }
    if ($n -lt $b) { return ($b - $n).TotalMinutes }
    return 0
}
# only one of these at a time
$mutex = New-Object System.Threading.Mutex($false, 'Global\NewentNightRender')
try { $mine = $mutex.WaitOne(0) } catch [System.Threading.AbandonedMutexException] { $mine = $true }
if (-not $mine) { Say 'Already running, so this start does nothing.'; exit 0 }
# the computer stays awake while this runs; the screen may go off
Add-Type -Namespace Night -Name Power -MemberDefinition '[DllImport("kernel32.dll")] public static extern uint SetThreadExecutionState(uint flags);'
[void][Night.Power]::SetThreadExecutionState([uint32]2147483649)
try {
    if ((MinutesLeft) -le 0) { Say "Outside $From to $To, so nothing is started."; exit 0 }
    foreach ($line in Get-Content $Jobs) {
        $line = $line.Trim(); if (-not $line -or $line.StartsWith('#')) { continue }
        # name | folder | command | finished film(s), separated by ;
        $name, $folder, $command, $films = $line.Split('|') | ForEach-Object { $_.Trim() }
        $done = Join-Path $PSScriptRoot ("done-$name.txt")
        if (Test-Path $done) { Say "$name is already finished."; continue }
        if ((MinutesLeft) -le 1) { break }
        Say "$name starts: $command"
        $out = Join-Path $PSScriptRoot ("$name-{0:yyyyMMdd-HHmmss}.log" -f (Get-Date))
        $p = Start-Process -FilePath $env:ComSpec -ArgumentList "/d /s /c `"($command) < nul > `"$out`" 2>&1`"" -WorkingDirectory $folder -WindowStyle Hidden -PassThru
        while (-not $p.WaitForExit(5000)) {
            if ((MinutesLeft) -le 0) {
                & "$env:SystemRoot\System32\taskkill.exe" /T /F /PID $p.Id | Out-Null; $p.WaitForExit()
                Say "${To}: $name stopped. It goes on tonight from the finished frames."; exit 0
            }
        }
        # finished only if it ended by itself and every film is there
        $missing = $films.Split(';') | ForEach-Object { Join-Path $folder $_.Trim() } | Where-Object { -not (Test-Path $_) }
        if ($missing) { Say "$name ended without its film: $($missing -join ', '). See $out. It is tried again tonight." }
        else { Set-Content -Path $done -Value (Get-Date) -Encoding ASCII; Say "$name is finished." }
    }
    Say 'Nothing more to do now.'
} finally { [void][Night.Power]::SetThreadExecutionState([uint32]2147483648); $mutex.ReleaseMutex() }
