# Köprünün açılışta sorduğu iki şey: Belgeler klasörü nerede, Türkçe ses var mı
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
@{ belgeler = [Environment]::GetFolderPath('MyDocuments'); turkceSes = [bool]$turkce } | ConvertTo-Json -Compress
