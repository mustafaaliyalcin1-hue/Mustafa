# Köprünün açılışta sorduğu üç şey: Belgeler klasörü nerede, Türkçe ses var mı, Spotify kurulu mu
$ErrorActionPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$turkce = $false
try {
  $null = [Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media.SpeechSynthesis, ContentType = WindowsRuntime]
  $turkce = @([Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | Where-Object { $_.Language -like 'tr*' }).Count -gt 0
} catch { }
if (-not $turkce) {
  try {
    Add-Type -AssemblyName System.Speech
    $turkce = @((New-Object System.Speech.Synthesis.SpeechSynthesizer).GetInstalledVoices() | Where-Object { $_.Enabled -and $_.VoiceInfo.Culture.Name -like 'tr*' }).Count -gt 0
  } catch { }
}
# Spotify kurulu mu: masaüstü sürümü "spotify:" adresini kaydeder, Mağaza sürümü paket olarak görünür
$spotify = (Test-Path 'Registry::HKEY_CLASSES_ROOT\spotify\shell\open\command') -or [bool](Get-AppxPackage -Name '*SpotifyMusic*')
$chrome = ''
foreach ($k in 'HKCU:', 'HKLM:') { if (-not $chrome) { $chrome = "$((Get-ItemProperty "$k\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe").'(default)')".Trim('"') } }
@{ chrome = $chrome; spotify = [bool]$spotify; belgeler = [Environment]::GetFolderPath('MyDocuments'); turkceSes = [bool]$turkce } | ConvertTo-Json -Compress
