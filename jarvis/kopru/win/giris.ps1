# Claude Code oturumu gerçekten kapalıysa, kendi giriş komutunu görünür bir pencerede başlatır. Onayı Mali tarayıcıda verir.
$ErrorActionPreference = 'Continue'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
if ((claude auth status 2>$null | Out-String) -match '"loggedIn"\s*:\s*true') { Write-Output 'zaten açık'; exit 0 }
Start-Process powershell.exe -ArgumentList '-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', "Write-Host 'Jarvis: Claude oturumu kapanmis. Tarayicida kendi hesabinla onayla.'; claude auth login; Start-Sleep -Seconds 4"
Write-Output 'pencere açıldı'
exit 0
