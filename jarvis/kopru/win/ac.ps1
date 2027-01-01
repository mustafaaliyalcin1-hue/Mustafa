# Bir adresi ya da izinli listedeki uygulamayı açar. Hedef: JARVIS_HEDEF (köprü doğruladı).
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
try { Start-Process -FilePath $env:JARVIS_HEDEF; exit 0 }
catch { Write-Output 'Uygulama ya da adres açılamadı (kurulu olmayabilir).'; exit 1 }
