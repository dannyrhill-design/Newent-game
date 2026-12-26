# Sets up (or with -Remove takes away) the Windows task that starts night.ps1 every night at 22:00, and when you sign in
# during the night, for example after a restart. No administrator rights and no AI needed.
param([switch]$Remove)
$name = 'Newent night render'
if ($Remove) { Unregister-ScheduledTask -TaskName $name -Confirm:$false; Write-Output 'Removed.'; exit }
$me = "$env:USERDOMAIN\$env:USERNAME"
$act = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$PSScriptRoot\night.ps1`"" -WorkingDirectory $PSScriptRoot
$when = @((New-ScheduledTaskTrigger -Daily -At '22:00'), (New-ScheduledTaskTrigger -AtLogOn -User $me))
$how = New-ScheduledTaskSettingsSet -WakeToRun -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Hours 13)
$who = New-ScheduledTaskPrincipal -UserId $me -LogonType Interactive
Register-ScheduledTask -TaskName $name -Action $act -Trigger $when -Settings $how -Principal $who -Force | Select-Object TaskName, State
