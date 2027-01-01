using System.Collections;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

namespace Mahalle
{
    /// Sahnelerin (coroutine) çalıştığı bileşen; yeni oyuna geçerken hepsi birden durdurulur.
    public sealed class Akis : MonoBehaviour { }

    /// Oyunun tek bileşeni: açılış, ana döngü.
    public sealed class Oyun : MonoBehaviour
    {
        public static Oyun I; public static Camera kam; public static bool hazir; public static Parcaciklar parca; public static Volume hacim; static Akis akis;
        void Awake()
        {
            I = this; akis = gameObject.AddComponent<Akis>(); Application.targetFrameRate = -1; QualitySettings.vSyncCount = 0; Test.Hazirla(); Cizim.Yukle(); Yazi.Yukle(); G.AyarOku();
            var g = new GameObject("Kamera"); kam = g.AddComponent<Camera>(); kam.fieldOfView = 60; kam.nearClipPlane = .12f; kam.farClipPlane = 900; kam.allowHDR = true; kam.clearFlags = CameraClearFlags.Skybox; g.AddComponent<AudioListener>(); var ek = kam.GetUniversalAdditionalCameraData(); ek.renderPostProcessing = true; ek.antialiasing = AntialiasingMode.None; ek.requiresColorOption = CameraOverrideOption.Off; ek.requiresDepthOption = CameraOverrideOption.Off;
            hacim = gameObject.AddComponent<Volume>(); hacim.isGlobal = true; hacim.sharedProfile = Resources.Load<VolumeProfile>("Ayar/Goruntu"); Gok.Kur(); Gok.Guncelle(12, Vector3.zero);
        }
        IEnumerator Start()
        {
            float t0 = Time.realtimeSinceStartup; yield return Dunya.Kur((o, s) => Kopru.Ilerleme(o * .9f, s)); parca = new Parcaciklar(); Kopru.Ilerleme(.92f, "Mahalleli uyanıyor");
            G.Yukle(!G.KayitVar()); Girdi.Kur(); Arayuz.Kur(); Ses.Kur(); Oyuncu.Kur(); Kamera.Kur(); yield return null; Kisiler.Kur(); Trafik.Kur(); Yayalar.Kur(); Hayvanlar.Kur(); yield return null;
            Konusma.Kur(); Gosterge.Kur(); MiniHarita.Kur(); Telefon.Kur(); Dokunmatik.Kur(); Yasam.Kur(); Borc.Kur(); Rehber.Kur(); IsRaf.Kur(); IsCay.Kur(); IsTaksi.Kur(); Defne.Kur(); Zabita.Kur(); Kavga.Kur(); Cete.Kur(); Yaris.Kur(); Ev.Kur(); Kus.Kur(); Modifiye.Kur(); Garaj.Kur(); Atm.Kur(); Rampa.Kur(); Silah.Kur(); Poligon.Kur(); Baskin.Kur(); Mac.Kur(); Lunapark.Kur(); Halay.Kur(); Dugun.Kur(); Kopek.Kur(); Balik.Kur(); Tavuk.Kur(); Bilek.Kur(); Terzi.Kur(); Radyo.Kur(); OdaEbe.Kur(); Eglence.Kur(); Berber.Kur(); Kalite.Kur(); Dost.Kur(); Birlikte.Kur(); OdaYaris.Kur(); OdaEkran.Kur(); Dostlar.Kur(); Acilis.Kur();
            Debug.Log($"[mahalle] açılış {Time.realtimeSinceStartup - t0:0.00} sn, {Dunya.ucgen} üçgen"); hazir = true; Kopru.Ilerleme(1, "Hazır"); Kopru.Hazir(); if (Test.betik) Basla(true); else Acilis.Ac(); Test.Basla(this);
        }
        /// Menüden oyuna geçiş. yeni: baştan başla. Süren her sahneyi durdurur, kaydı uygular; sistemler "oyunBasladi" olayında kendi iç durumunu G.k'dan yeniden kurar.
        public static void Basla(bool yeni)
        {
            akis.StopAllCoroutines(); while (Arayuz.pencereler.Count > 0) Arayuz.pencereler[Arayuz.pencereler.Count - 1].Kapat(); foreach (Transform c in Arayuz.ekranKok) Destroy(c.gameObject); foreach (Transform c in Arayuz.perdeKok) Destroy(c.gameObject);
            G.mesgul = G.duraklat = 0; G.kilit = G.icerde = false; G.isAdi = null; Hedef.Sil(); Kamera.SahneBit(); Oyuncu.ozel = null; Oyuncu.sirt = null; Oyuncu.hedefYon = null; Konusma.testSecim.Clear(); foreach (var k in Kisiler.hepsi.Values) { k.konusuyor = k.sahipli = false; k.gizli = false; }
            G.Yukle(yeni); Oyuncu.Isinla(G.k.ox, G.k.oz, G.k.oyon); Oyuncu.GorunusYenile(); Motor.Getir(G.k.motor.x, G.k.motor.z, G.k.motor.yon); Motor.Yenile(); Acilis.acik = false; G.basladi = true; Gosterge.Goster(true); Olay.Yay("oyunBasladi", yeni);
        }
        /// Sahne/akış çalıştırır (konuşma, mini oyun). WaitForSeconds kullan, WaitForSecondsRealtime kullanma.
        public static Coroutine Baslat(IEnumerator e) => akis.StartCoroutine(e);
        void Update()
        {
            if (!hazir) { if (Test.betik && Time.realtimeSinceStartup > 45) { Debug.LogError("[test] oyun açılamadı"); Application.Quit(); } return; } float dt = Mathf.Min(.05f, Time.deltaTime); G.kare++; if (Test.tembel) kam.enabled = Test.cekiyor; Gosterge.gorev = null; Gosterge.cubuk = null; Girdi.Adim(dt); Oda.Adim(Test.betik ? dt : Mathf.Min(.5f, Time.unscaledDeltaTime)); if (G.duraklat > 0) { Dost.Adim(0); Dost.Yolcular(0); }
            if (G.duraklat == 0)
            {
                G.dt = dt; G.t += dt; if (G.basladi) { Yasam.Adim(dt); Borc.Adim(dt); Kisiler.Etkilesim(); } Dost.Adim(dt); if (G.basladi) Birlikte.Adim(dt); if (G.basladi) Silah.Adim(dt); Oyuncu.Adim(dt); Dost.Yolcular(dt); Trafik.Adim(dt); Yayalar.Adim(dt); Hayvanlar.Adim(dt); Kisiler.Adim(dt);
                if (G.basladi) { IsRaf.Adim(dt); IsCay.Adim(dt); IsTaksi.Adim(dt); Defne.Adim(dt); Zabita.Adim(dt); Kavga.Adim(dt); Cete.Adim(dt); Yaris.Adim(dt); OdaYaris.Adim(dt); Ev.Adim(dt); Kus.Adim(dt); Modifiye.Adim(dt); Garaj.Adim(dt); Poligon.Adim(dt); Baskin.Adim(dt); Mac.Adim(dt); Lunapark.Adim(dt); Halay.Adim(dt); Dugun.Adim(dt); Kopek.Adim(dt); Balik.Adim(dt); Tavuk.Adim(dt); Bilek.Adim(dt); Terzi.Adim(dt); Radyo.Adim(dt); OdaEbe.Adim(dt); Eglence.Adim(dt); Berber.Adim(dt); Rehber.Adim(dt); }
            }
            else G.dt = 0;
            Acilis.Adim(dt); if (!Test.kamera && !Acilis.acik) Kamera.Adim(dt); parca.Guncelle(G.dt, kam.transform); Gok.Guncelle(G.k.saat, kam.transform.position); Konusma.Adim(dt); Gosterge.Adim(dt); OdaEkran.Adim(dt); Dostlar.Adim(dt); Telefon.Adim(dt); Dokunmatik.Adim(dt); Arayuz.Adim(dt); MiniHarita.Adim(dt); Ses.Adim(dt); Kalite.Adim(dt); Girdi.KareSonu();
        }
        void OnApplicationPause(bool v) { if (v && G.basladi) G.Kaydet(); }
        void OnApplicationFocus(bool v) { if (!v && G.basladi) G.Kaydet(); }
        /// Tarayıcıdan ve testten gelen komutlar: SendMessage('Oyun','Komut','...')
        public void Komut(string s) => Test.Komut(s);
    }
}
