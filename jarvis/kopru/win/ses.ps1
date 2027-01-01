# Windows ana ses seviyesi. JARVIS_SEVIYE (0-100) ya da JARVIS_DEGISIM (-100..100). Çıktı: yeni seviye.
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
// Windows Core Audio; kullanılmayan işlevler yalnız sıra tutar (f, g, h…)
[Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IAudioEndpointVolume {
  int f(); int g(); int h(); int i();
  int SetMasterVolumeLevelScalar(float seviye, Guid baglam);
  int j();
  int GetMasterVolumeLevelScalar(out float seviye);
  int k(); int l(); int m(); int n();
  int SetMute([MarshalAs(UnmanagedType.Bool)] bool sessiz, Guid baglam);
}
[Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDevice {
  int Activate(ref Guid id, int tur, IntPtr parametre, [MarshalAs(UnmanagedType.IUnknown)] out object sonuc);
}
[Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDeviceEnumerator {
  int f();
  int GetDefaultAudioEndpoint(int yon, int rol, out IMMDevice aygit);
}
[ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class AygitListesi { }
public static class JarvisSes {
  static IAudioEndpointVolume Al() {
    IMMDevice aygit;
    Marshal.ThrowExceptionForHR(((IMMDeviceEnumerator)(new AygitListesi())).GetDefaultAudioEndpoint(0, 1, out aygit));
    Guid id = typeof(IAudioEndpointVolume).GUID;
    object o;
    Marshal.ThrowExceptionForHR(aygit.Activate(ref id, 23, IntPtr.Zero, out o));
    return (IAudioEndpointVolume)o;
  }
  public static int Oku() {
    float s;
    Marshal.ThrowExceptionForHR(Al().GetMasterVolumeLevelScalar(out s));
    return (int)Math.Round(s * 100);
  }
  public static void Yaz(int yuzde) {
    IAudioEndpointVolume ses = Al();
    Marshal.ThrowExceptionForHR(ses.SetMasterVolumeLevelScalar(Math.Max(0, Math.Min(100, yuzde)) / 100f, Guid.Empty));
    if (yuzde > 0) ses.SetMute(false, Guid.Empty);
  }
}
'@
try {
  if ($env:JARVIS_SEVIYE) { [JarvisSes]::Yaz([int]$env:JARVIS_SEVIYE) }
  elseif ($env:JARVIS_DEGISIM) { [JarvisSes]::Yaz([JarvisSes]::Oku() + [int]$env:JARVIS_DEGISIM) }
  Write-Output ([JarvisSes]::Oku())
  exit 0
} catch { Write-Output 'Ses aygıtına ulaşılamadı.'; exit 1 }
