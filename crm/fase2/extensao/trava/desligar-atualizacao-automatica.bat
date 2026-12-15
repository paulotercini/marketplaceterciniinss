@echo off
rem INT-08: desliga as tarefas agendadas que fazem git pull no clone da extensao.
rem Lista antes, desativa (nao apaga) e lista depois. Reverter: schtasks /Change /TN "<nome>" /ENABLE
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
 "$t = Get-ScheduledTask | Where-Object { ($_.Actions | ForEach-Object { \"$($_.Execute) $($_.Arguments) $($_.WorkingDirectory)\" }) -match 'git|marketplacetercini' };" ^
 "if (-not $t) { Write-Host 'Nenhuma tarefa agendada de atualizacao encontrada.' } else { $t | ForEach-Object { Disable-ScheduledTask -TaskName $_.TaskName -TaskPath $_.TaskPath | Out-Null; Write-Host ('Desativada: ' + $_.TaskPath + $_.TaskName) } }"
pause
