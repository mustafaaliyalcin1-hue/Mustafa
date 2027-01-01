<#
  J.A.R.V.I.S. BİLGİSAYAR KÖPRÜSÜ — Windows kurulumu
  Çalıştırma: bu klasörde kur.ps1'e sağ tık → "PowerShell ile çalıştır"
  (ya da: powershell -ExecutionPolicy Bypass -File kur.ps1)
  Güncelleme ve ilk kurulum için daha kolayı: guncelle.ps1 (dosyaları kendisi indirir, sonunda bunu çağırır)

  Yaptıkları:
   1) Node.js ve Claude Code kurulu mu, Claude Code'a giriş yapılmış mı kontrol eder
   2) Gerekli paketi kurar
   3) Sunucu adresini ve KOPRU_SIFRESI'ni sorar → %APPDATA%\JarvisKopru\ayar.json (yalnızca bu bilgisayarda)
      -Guncelleme ile çağrılırsa ve ayar zaten varsa sormaz, dosyaya dokunmaz
   4) Köprüyü başlatır, çalıştığını görünce Başlangıç kısayolunu bu klasöre çevirir
   5) WhatsApp ve görevler için Chrome eklentisini denetler, düz Türkçe özet yazar
#>
param([switch]$Guncelleme)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$burasi = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $burasi
function Tamam($m) { Write-Host "  [OK] $m" -ForegroundColor Green }
function Uyari($m) { Write-Host "  [!]  $m" -ForegroundColor Yellow }
function Bitir($kod) { if (-not $Guncelleme) { Read-Host "Kapatmak için Enter" | Out-Null }; exit $kod }
function KopruSurecleri { @(Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -like '*kopru.mjs*' }) }
$yapilacak = @()

Write-Host "`nJ.A.R.V.I.S. bilgisayar köprüsü kuruluyor...`n" -ForegroundColor Cyan

# 1) Node.js
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Uyari "Node.js bulunamadı. https://nodejs.org adresinden LTS sürümünü kurun, sonra tekrar çalıştırın."
  Bitir 1
}
$nodeSurum = (node --version) -replace '^v', ''
if ([int]($nodeSurum.Split('.')[0]) -lt 20) {
  Uyari "Node.js $nodeSurum eski; en az 20 gerekiyor. https://nodejs.org adresinden LTS sürümünü kurun."
  Bitir 1
}
Tamam "Node.js $nodeSurum"

# Claude Code ve giriş (soru sormadan, hesaptan harcamadan bakar)
if (-not (Get-Command claude -ErrorAction SilentlyContinue)) {
  Uyari "Claude Code (claude komutu) bulunamadı. Önce Claude Code'u kurup 'claude' yazarak giriş yapın."
  Bitir 1
}
$ErrorActionPreference = 'Continue'
$giris = (claude auth status 2>$null | Out-String)
if ($giris -notmatch '"loggedIn"\s*:\s*true') {
  Uyari "Claude Code'a giriş yapılmamış. Şimdi tarayıcıda Claude'un giriş sayfası açılacak; kendi hesabınla onayla, sonra buraya dön."
  claude auth login
  $giris = (claude auth status 2>$null | Out-String)
}
$ErrorActionPreference = 'Stop'
if ($giris -match '"loggedIn"\s*:\s*true') { Tamam "Claude Code kurulu ve giriş yapılmış" }
else {
  Uyari "Claude Code'a giriş yapılmamış görünüyor."
  $yapilacak += "Bir terminal açıp 'claude auth login' yaz ve kendi hesabınla giriş yap. Yapana kadar Jarvis sorulara bilgisayardan cevap veremez."
}

# 2) Paketler
if (-not (Test-Path (Join-Path $burasi 'node_modules\ws\package.json'))) {
  Write-Host "  Paketler kuruluyor..."
  $ErrorActionPreference = 'Continue'
  npm.cmd ci --omit=dev --no-audit --no-fund | Out-Null
  $ErrorActionPreference = 'Stop'
  if ($LASTEXITCODE -ne 0) { Uyari "Paketler kurulamadı. İnternet bağlantısını kontrol edip tekrar deneyin."; Bitir 1 }
}
Tamam "Paketler hazır"

# 3) Ayarlar
$ayarKlasoru = Join-Path $env:APPDATA 'JarvisKopru'
New-Item -ItemType Directory -Force -Path $ayarKlasoru | Out-Null
$ayarDosyasi = Join-Path $ayarKlasoru 'ayar.json'
$eski = $null
if (Test-Path $ayarDosyasi) { try { $eski = [System.IO.File]::ReadAllText($ayarDosyasi) | ConvertFrom-Json } catch { } }

if ($Guncelleme -and $eski.sunucu -and $eski.sifre) { Tamam "Eski ayarlar korundu (sunucu adresi ve şifre aynı)" }
else {
  $varsayilan = if ($eski.sunucu) { $eski.sunucu } else { '' }
  $sunucu = Read-Host "Bulut Jarvis sunucu adresi (ör. https://jarvis-server-xxxx.onrender.com) [$varsayilan]"
  if (-not $sunucu) { $sunucu = $varsayilan }
  if ($sunucu -notmatch '^https?://') { Uyari "Adres https:// ile başlamalı."; Bitir 1 }

  $ipucu = if ($eski.sifre) { ', boş bırakırsanız eskisi kalır' } else { '' }
  $guvenli = Read-Host "KOPRU_SIFRESI (sunucudakiyle aynı; yazarken görünmez$ipucu)" -AsSecureString
  $sifre = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($guvenli))
  if (-not $sifre -and $eski.sifre) { $sifre = $eski.sifre }
  if (-not $sifre) { Uyari "Şifre boş olamaz."; Bitir 1 }

  # Diğer ayarlar (rehber, uygulamalar…) yerinde kalır
  $yeni = if ($eski) { $eski } else { New-Object PSObject }
  $yeni | Add-Member -Force -NotePropertyName sunucu -NotePropertyValue $sunucu.TrimEnd('/')
  $yeni | Add-Member -Force -NotePropertyName sifre -NotePropertyValue $sifre
  [System.IO.File]::WriteAllText($ayarDosyasi, ($yeni | ConvertTo-Json -Depth 5), (New-Object System.Text.UTF8Encoding($false)))
  # Dosyayı yalnızca bu kullanıcı okuyabilsin
  icacls $ayarDosyasi /inheritance:r /grant:r "$($env:USERNAME):(R,W)" | Out-Null
  Tamam "Ayarlar kaydedildi: $ayarDosyasi"
}

# 4) Eski kopyayı durdur, yenisini başlat
KopruSurecleri | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
$log = Join-Path $ayarKlasoru 'kopru.log'
$oncekiBoy = if (Test-Path $log) { (Get-Item $log).Length } else { 0 }
$wscript = Join-Path $env:WINDIR 'System32\wscript.exe'
$baslatici = '"' + (Join-Path $burasi 'gizli-baslat.vbs') + '"'
Start-Process -FilePath $wscript -ArgumentList $baslatici
$bagli = $false
$yeniSatirlar = ''
for ($i = 0; $i -lt 15 -and -not $bagli; $i++) {
  Start-Sleep -Seconds 1
  if (Test-Path $log) {
    try { $hepsi = [System.IO.File]::ReadAllBytes($log) } catch { continue } # köprü tam o anda yazıyor olabilir
    $bas = if ($hepsi.Length -ge $oncekiBoy) { $oncekiBoy } else { 0 }
    $yeniSatirlar = [System.Text.Encoding]::UTF8.GetString($hepsi, $bas, $hepsi.Length - $bas)
    $bagli = $yeniSatirlar -match 'Bulut Jarvis.e bağlandı'
  }
}
if (@(KopruSurecleri).Count -eq 0) {
  Uyari "Köprü başlamadı. Nedenini görmek için bu klasördeki baslat.cmd'yi çalıştırın: $burasi"
  Bitir 1
}
Tamam "Köprü arka planda çalışıyor"

# Başlangıç kısayolu (gizli çalışır); eski klasörü gösteren kısayol da böylece buraya döner
$wsh = New-Object -ComObject WScript.Shell
$lnk = $wsh.CreateShortcut((Join-Path ([Environment]::GetFolderPath('Startup')) 'Jarvis Kopru.lnk'))
$lnk.TargetPath = $wscript
$lnk.Arguments = $baslatici
$lnk.WorkingDirectory = $burasi
$lnk.WindowStyle = 7
$lnk.Description = 'J.A.R.V.I.S. bilgisayar köprüsü'
$lnk.Save()
Tamam "Bilgisayar açılınca köprü sessizce başlayacak"

if (-not $bagli) {
  if ($yeniSatirlar -match '\(401\)') { $yapilacak += "Sunucu şifreyi kabul etmedi. kur.ps1'i çalıştırıp KOPRU_SIFRESI'ni yeniden gir: $burasi" }
  else { $yapilacak += "Köprü henüz buluta bağlanamadı. Sunucu uyuyor olabilir; birkaç dakika içinde kendiliğinden bağlanır." }
} else { Tamam "Bulut Jarvis'e bağlandı" }

# 5) Chrome ve Claude eklentisi (WhatsApp ve görevler için)
$krom = @($env:ProgramFiles, ${env:ProgramFiles(x86)}, $env:LOCALAPPDATA) | Where-Object { $_ } | ForEach-Object { Join-Path $_ 'Google\Chrome\Application\chrome.exe' } | Where-Object { Test-Path $_ }
if (-not $krom) { $yapilacak += "Google Chrome kurulu değil. WhatsApp, görevler ve ekranı gözlüğe yansıtma için gerekli." }
else {
  $eklenti = Get-ChildItem (Join-Path $env:LOCALAPPDATA 'Google\Chrome\User Data') -Directory -ErrorAction SilentlyContinue |
    Where-Object { Test-Path (Join-Path $_.FullName 'Extensions\fcoeoabgfenejglbffodgkkbkcdhcgfn') }
  $tanitildi = Test-Path 'HKCU:\Software\Google\Chrome\NativeMessagingHosts\com.anthropic.claude_code_browser_extension'
  if (-not $eklenti) { $yapilacak += "Chrome'da Claude eklentisi bulunamadı. Chrome Web Mağazası'ndan 'Claude' eklentisini kur ve aynı Claude hesabıyla gir." }
  elseif (-not $tanitildi) { $yapilacak += "Claude Code ile Chrome henüz tanışmamış. Bir terminalde bir kez 'claude --chrome' yaz, açılan soruyu onayla, sonra Chrome'u kapatıp aç." }
  else { Tamam "Claude eklentisi kurulu ve Claude Code'a tanıtılmış" }
}

Write-Host "`nÖZET" -ForegroundColor Cyan
Write-Host "  Köprünün yeri : $burasi"
Write-Host "  Günlük        : $log"
Write-Host "  Durdurmak     : durdur.cmd   ·   Kaldırmak: kaldir.ps1"
if ($yapilacak.Count) {
  Write-Host "`n  Senin yapman gereken:" -ForegroundColor Yellow
  $yapilacak | ForEach-Object { Write-Host "   - $_" -ForegroundColor Yellow }
} else { Write-Host "  Her şey hazır, yapman gereken bir şey yok." -ForegroundColor Green }
Write-Host ""
Bitir 0
