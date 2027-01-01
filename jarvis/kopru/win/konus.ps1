# Metni Windows'un Türkçe sesiyle WAV dosyasına okur. JARVIS_METIN, JARVIS_DOSYA. Türkçe ses yoksa çıkış kodu 3.
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
# 1) Windows 10/11 sesi (Microsoft Tolga burada)
try {
  Add-Type -AssemblyName System.Runtime.WindowsRuntime
  $null = [Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media.SpeechSynthesis, ContentType = WindowsRuntime]
  $null = [Windows.Media.SpeechSynthesis.SpeechSynthesisStream, Windows.Media.SpeechSynthesis, ContentType = WindowsRuntime]
  $ses = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | Where-Object { $_.Language -like 'tr*' } | Sort-Object { $_.DisplayName -notlike '*Tolga*' } | Select-Object -First 1
  if ($ses) {
    $okuyucu = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
    $okuyucu.Voice = $ses
    # PowerShell 5.1 WinRT işini kendisi bekleyemez: .NET görevine çevrilir
    $cevir = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
      $_.Name -eq 'AsTask' -and $_.IsGenericMethod -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
    } | Select-Object -First 1
    $gorev = $cevir.MakeGenericMethod([Windows.Media.SpeechSynthesis.SpeechSynthesisStream]).Invoke($null, @($okuyucu.SynthesizeTextToStreamAsync($env:JARVIS_METIN)))
    if ($gorev.Wait(20000)) {
      $akis = [System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($gorev.Result)
      $dosya = [System.IO.File]::Create($env:JARVIS_DOSYA)
      try { $akis.CopyTo($dosya) } finally { $dosya.Close() }
      exit 0
    }
  }
} catch { }
# 2) Eski masaüstü sesi (varsa)
try {
  Add-Type -AssemblyName System.Speech
  $eski = New-Object System.Speech.Synthesis.SpeechSynthesizer
  $ses = $eski.GetInstalledVoices() | Where-Object { $_.Enabled -and $_.VoiceInfo.Culture.Name -like 'tr*' } | Select-Object -First 1
  if (-not $ses) { exit 3 }
  $eski.SelectVoice($ses.VoiceInfo.Name)
  $eski.SetOutputToWaveFile($env:JARVIS_DOSYA)
  $eski.Speak($env:JARVIS_METIN)
  $eski.Dispose()
  exit 0
} catch { Write-Output 'Seslendirme başarısız'; exit 1 }
