# J.A.R.V.I.S. köprüsünü kaldırır: çalışan köprüyü durdurur, Başlangıç kısayolunu, ayarları ve
# guncelle.ps1'in kurduğu program klasörünü siler. Belgeler\Jarvis klasörüne dokunmaz.
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
Set-Location $env:TEMP
Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -like '*kopru.mjs*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
Start-Sleep -Seconds 2 # Jarvis'in Chrome penceresi köprüyle birlikte kapanır
Remove-Item -Force -ErrorAction SilentlyContinue (Join-Path ([Environment]::GetFolderPath('Startup')) 'Jarvis Kopru.lnk')
Remove-Item -Recurse -Force -ErrorAction SilentlyContinue (Join-Path $env:APPDATA 'JarvisKopru')
foreach ($k in 'kopru', 'kopru.yeni', 'kopru.eski') { Remove-Item -Recurse -Force -ErrorAction SilentlyContinue (Join-Path $env:LOCALAPPDATA "Jarvis\$k") }
Write-Host "Köprü kaldırıldı."
Read-Host "Kapatmak için Enter" | Out-Null
