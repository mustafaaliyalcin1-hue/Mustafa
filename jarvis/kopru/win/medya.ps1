# Windows'un medya denetimi: ne çalıyor, oynat, duraklat, sonraki, önceki. JARVIS_IS: oku | oynat | duraklat | sonraki | onceki
# "oku" çıktısı JSON'dur ({} = çalan yok). Denetlenecek bir şey yoksa çıkış kodu 1; köprü o zaman medya tuşunu dener.
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
try {
  Add-Type -AssemblyName System.Runtime.WindowsRuntime
  $null = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType = WindowsRuntime]
  $cevir = @([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.IsGenericMethod -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
  function Bekle($is, [type]$tur) {
    $g = $cevir.MakeGenericMethod($tur).Invoke($null, @($is))
    if (-not $g.Wait(2500)) { throw 'süre doldu' }
    $g.Result
  }
  $yonetici = Bekle ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])
  # Çalan varsa o; yoksa Windows'un seçtiği
  $oturum = $null
  try { foreach ($o in $yonetici.GetSessions()) { if ("$($o.GetPlaybackInfo().PlaybackStatus)" -eq 'Playing') { $oturum = $o; break } } } catch { }
  if (-not $oturum) { $oturum = $yonetici.GetCurrentSession() }
  if ($env:JARVIS_IS -eq 'oku') {
    if (-not $oturum) { Write-Output '{}'; exit 0 }
    $b = Bekle ($oturum.TryGetMediaPropertiesAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])
    @{ uygulama = "$($oturum.SourceAppUserModelId)"; baslik = "$($b.Title)"; sanatci = "$($b.Artist)"; caliyor = ("$($oturum.GetPlaybackInfo().PlaybackStatus)" -eq 'Playing') } | ConvertTo-Json -Compress
    exit 0
  }
  if (-not $oturum) { Write-Output 'Denetlenecek medya yok'; exit 1 }
  $oldu = switch ($env:JARVIS_IS) {
    'oynat' { Bekle ($oturum.TryPlayAsync()) ([bool]) }
    'duraklat' { Bekle ($oturum.TryPauseAsync()) ([bool]) }
    'sonraki' { Bekle ($oturum.TrySkipNextAsync()) ([bool]) }
    'onceki' { Bekle ($oturum.TrySkipPreviousAsync()) ([bool]) }
  }
  if ($oldu) { exit 0 }
  Write-Output 'Uygulama komutu kabul etmedi'; exit 1
} catch { Write-Output "Medya denetimi olmadı: $($_.Exception.Message)"; exit 1 }
