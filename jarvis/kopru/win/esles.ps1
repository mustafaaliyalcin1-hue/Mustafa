# Eşleşme sorusu (gözlük ya da bilgisayar sayfası). JARVIS_KOD ("482 913"), JARVIS_AD. Yalnız Evet'e basılırsa EVET yazar.
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
Add-Type -AssemblyName System.Windows.Forms
# En üstte duran görünmez bir sahip pencere: soru başka pencerelerin altında kalmasın
$sahip = New-Object System.Windows.Forms.Form
$sahip.TopMost = $true
$sahip.ShowInTaskbar = $false
$sahip.Opacity = 0
$sahip.Show()
$sahip.Activate()
$metin = "Bir cihaz Jarvis'ine bağlanmak istiyor.`n`nEkranda yazan kod: $($env:JARVIS_KOD)"
if ($env:JARVIS_AD) { $metin += "`nCihazın adı: $($env:JARVIS_AD)" }
$metin += "`n`nBu isteği sen başlatmadıysan ya da kod farklıysa Hayır'a bas."
# Varsayılan düğme Hayır: yanlışlıkla Enter'a basmak izin vermesin
$cevap = [System.Windows.Forms.MessageBox]::Show($sahip, $metin, 'Jarvis', 'YesNo', 'Question', 'Button2')
$sahip.Close()
if ($cevap -eq [System.Windows.Forms.DialogResult]::Yes) { Write-Output 'EVET' } else { Write-Output 'HAYIR' }
exit 0
