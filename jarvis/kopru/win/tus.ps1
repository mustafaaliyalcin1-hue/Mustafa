# Medya tuşuna basar. JARVIS_TUS: oynat | duraklat | sonraki | onceki
# Windows'ta oynat ve duraklat AYNI tuştur (çalıyorsa durdurur, duruyorsa çalar).
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$tuslar = @{ oynat = 0xB3; duraklat = 0xB3; sonraki = 0xB0; onceki = 0xB1 }
$tus = $tuslar[$env:JARVIS_TUS]
if (-not $tus) { Write-Output 'Bilinmeyen tuş'; exit 1 }
$klavye = Add-Type -Name Klavye -Namespace Jarvis -PassThru -MemberDefinition @'
[DllImport("user32.dll")] public static extern void keybd_event(byte vk, byte tarama, uint bayrak, UIntPtr ek);
'@
$klavye::keybd_event([byte]$tus, 0, 1, [UIntPtr]::Zero) # 1 = genişletilmiş tuş
$klavye::keybd_event([byte]$tus, 0, 3, [UIntPtr]::Zero) # 3 = genişletilmiş + bırak
exit 0
