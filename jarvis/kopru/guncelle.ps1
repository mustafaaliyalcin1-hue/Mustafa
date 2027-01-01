<#
  J.A.R.V.I.S. KÖPRÜSÜ — tek satırla kur / güncelle. PowerShell'e yapıştır:
    iwr -useb https://raw.githubusercontent.com/mustafaaliyalcin1-hue/Mustafa/claude/jarvis-personal-ai-assistant-nypf34/jarvis/kopru/guncelle.ps1 -OutFile "$env:TEMP\jarvis-guncelle.ps1"; powershell -ExecutionPolicy Bypass -File "$env:TEMP\jarvis-guncelle.ps1"

  Köprü dosyalarını herkese açık depodan %LOCALAPPDATA%\Jarvis\kopru'ya indirir, paketi kurar, kur.ps1'i çalıştırır.
  Ayarlar (%APPDATA%\JarvisKopru\ayar.json: sunucu + şifre) yerinde kalır. Yeni sürüm başlamazsa eskisine döner.
#>
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue' # PowerShell 5.1'de indirmeyi çok hızlandırır
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12

$depo = 'mustafaaliyalcin1-hue/Mustafa'
$dal = 'claude/jarvis-personal-ai-assistant-nypf34'
$kok = Join-Path $env:LOCALAPPDATA 'Jarvis'
$yer = Join-Path $kok 'kopru'
$yeni = Join-Path $kok 'kopru.yeni'
$eskiYer = Join-Path $kok 'kopru.eski'
$baslik = @{ 'User-Agent' = 'jarvis-kopru-guncelle'; 'Accept' = 'application/vnd.github+json' }

function KopruyuDurdur {
  Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -like '*kopru.mjs*' } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  Start-Sleep -Seconds 1
}
function Sil($k) { if (Test-Path $k) { Remove-Item -Recurse -Force $k } }

function KlasorIndir($yol, $hedef, $surum) {
  New-Item -ItemType Directory -Force -Path $hedef | Out-Null
  $liste = Invoke-RestMethod -UseBasicParsing -Headers $baslik -Uri "https://api.github.com/repos/$depo/contents/${yol}?ref=$surum"
  foreach ($d in $liste) {
    if ($d.name -eq 'test' -or $d.name -eq 'node_modules' -or $d.name -like '*.test.mjs' -or $d.name -like '.*') { continue }
    $dosya = Join-Path $hedef $d.name
    if ($d.type -eq 'dir') { KlasorIndir $d.path $dosya $surum; continue }
    if ($d.type -ne 'file') { continue }
    Invoke-WebRequest -UseBasicParsing -Headers @{ 'User-Agent' = 'jarvis-kopru-guncelle' } -Uri "https://raw.githubusercontent.com/$depo/$surum/$($d.path)" -OutFile $dosya
    if ((Get-Item $dosya).Length -ne $d.size) { throw "Dosya eksik indi: $($d.name)" }
    # Depo Windows betiklerini LF ile saklar; Windows'un beklediği satır sonuna çevir
    if ($d.name -match '\.(ps1|cmd|vbs)$') {
      $m = [System.IO.File]::ReadAllText($dosya) -replace "`r?`n", "`r`n"
      [System.IO.File]::WriteAllText($dosya, $m, (New-Object System.Text.UTF8Encoding($d.name -like '*.ps1')))
    }
  }
}

$kod = 1
try {
  Write-Host "`nJarvis köprüsü indiriliyor..." -ForegroundColor Cyan
  foreach ($k in 'node', 'npm.cmd') {
    if (-not (Get-Command $k -ErrorAction SilentlyContinue)) { throw "Node.js bulunamadı. https://nodejs.org adresinden LTS sürümünü kurup bu satırı yeniden çalıştır." }
  }
  Sil $yeni
  # Bütün dosyalar aynı sürümden gelsin diye önce dalın son kaydı öğrenilir
  $son = Invoke-RestMethod -UseBasicParsing -Headers $baslik -Uri "https://api.github.com/repos/$depo/commits?sha=$([uri]::EscapeDataString($dal))&per_page=1"
  $surum = @($son)[0].sha
  if ($surum -notmatch '^[0-9a-f]{40}$') { throw 'Depodaki sürüm okunamadı.' }
  KlasorIndir 'jarvis/kopru' $yeni $surum
  if (-not (Test-Path (Join-Path $yeni 'kopru.mjs'))) { throw 'Köprü dosyaları eksik indi.' }

  Write-Host "Paket kuruluyor..."
  Push-Location $yeni
  $ErrorActionPreference = 'Continue'
  npm.cmd ci --omit=dev --no-audit --no-fund | Out-Null
  $npmKod = $LASTEXITCODE
  $ErrorActionPreference = 'Stop'
  Pop-Location
  if ($npmKod -ne 0) { throw 'Paket kurulamadı (npm).' }

  # Buraya kadar eski köprü çalışmaya devam etti; şimdi yer değiştir
  KopruyuDurdur
  Sil $eskiYer
  if (Test-Path $yer) { Move-Item $yer $eskiYer }
  Move-Item $yeni $yer

  & (Join-Path $yer 'kur.ps1') -Guncelleme
  $kod = $LASTEXITCODE
  if ($kod -ne 0) {
    Set-Location $env:TEMP
    KopruyuDurdur
    if (Test-Path $eskiYer) { Sil $yer; Move-Item $eskiYer $yer }
    # Kısayol yalnız başarılı kurulumda değişir: hâlâ çalışan son köprüyü gösteriyor
    $kisayol = Join-Path ([Environment]::GetFolderPath('Startup')) 'Jarvis Kopru.lnk'
    if (Test-Path $kisayol) { Start-Process $kisayol; Write-Host "`nYeni sürüm kurulamadı; eski köprü yeniden başlatıldı." -ForegroundColor Yellow }
  }
} catch {
  Write-Host "`nOlmadı: $($_.Exception.Message)" -ForegroundColor Yellow
  if ("$($_.Exception.Message)" -match '403') { Write-Host "GitHub kısa süre için sınır koymuş olabilir; bir saat sonra tekrar dene." -ForegroundColor Yellow }
}
Read-Host "Kapatmak için Enter" | Out-Null
exit $kod
