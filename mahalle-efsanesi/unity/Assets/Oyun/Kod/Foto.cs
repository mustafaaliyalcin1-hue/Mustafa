using UnityEngine;
using UnityEngine.UI;
using static Mahalle.Arayuz;

namespace Mahalle
{
    /// Fotoğraf modu: göstergeler kapanır, kamera karakterin çevresinde serbest dolaşır; çekilen resim sayfada açılır (indir, paylaş). Sekiz bilinen yer albümde ödül verir.
    public static class Foto
    {
        static readonly (string id, string ad, float x, float z, float h, float r)[] YER = { ("cesme", "Çeşme", 28, 36, 2, 26), ("dolap", "Dönme dolap", 345, 91, 9, 46), ("iskele", "İskele", 28, 140, 1, 34), ("saha", "Halı saha", -95, 36, 1, 40), ("rampa", "Rampa parkı", 407, 34, 2, 46), ("ciftlik", "Hasan Emmi'nin çiftliği", 463, -66, 2, 40), ("ev", "Kendi evin", -31, -104.6f, 2, 26), ("galeri", "Oto galeri", 0, 1, 2, 28) };
        static readonly (string ad, Poz p, PozAyar o)[] POZ = { ("Düz dur", Poz.Bekle, default), ("Selam", Poz.El, default), ("Kollar bağlı", Poz.Bekle, new PozAyar { kol = true }), ("Pazu", Poz.Kas, default), ("Oyun", Poz.Dans, default), ("Zeybek", Poz.Zeybek, default), ("Omuz silk", Poz.Omuz, default), ("Çömel", Poz.Comel, default), ("Kahkaha", Poz.Kahkaha, default) };
        public static bool Aktif { get; private set; } static KEglence K => G.k.eglence; static Vector3 p; static float yaw, egim, fov, cekT; static int poz; static RectTransform cubuk; static Image flas; static Text pozYazi; static bool cek; static RectTransform ip; static float ipT;

        public static void Kur()
        {
            Olay.Dinle("oyunBasladi", () => Kapat()); Olay.Dinle("isBasladi", Kapat); boyutDegisti += () => { if (Aktif) CubukKur(); }; Test.Ekle("fotomod", a => { if (a.Length > 1 && a[1] == "kapat") Kapat(); else if (a.Length > 1 && a[1] == "cek") cek = true; else if (a.Length > 1 && a[1] == "bak") { var y = YER[int.Parse(a[2])]; float gx = y.id == "galeri" ? Garaj.NX : y.x; Bak(gx, y.z, y.h); } else if (a.Length > 1 && a[1] == "poz") PozSec(int.Parse(a[2])); else Ac(); }); Test.Deger("fotomod", () => Aktif ? 1 : 0); Test.Deger("album", () => K.foto.Count);
        }
        public static void Ac()
        {
            if (Aktif) return; if (!G.OyuncuOzgur || G.isAdi != null || Kavga.aktif || Oyuncu.mod != Mod.Yaya || Oyuncu.sirt != null || Lunapark.Bindi || G.icerde || Oyuncu.havada) { KisaMesaj("Fotoğraf için dur, in, işini bitir. Sırayla.", 2); return; }
            Hareket_.Birak(); Silah.Kaldir(); Aktif = true; cekT = 0; cek = false; poz = 0; fov = dikey ? 58 : 46; float a = Oyuncu.yon + .35f; var o = Oyuncu.Yer; p = o + new Vector3(Mathf.Sin(a) * 3.6f, 1.5f, Mathf.Cos(a) * 3.6f); Bak(o.x, o.z, 1.05f, o.y); Gosterge.Goster(false); PozSec(0); ipT = 7; CubukKur();
        }
        static void Bak(float x, float z, float h, float y0 = float.NaN) { var v = new Vector3(x, (float.IsNaN(y0) ? Harita.Zemin(x, z) : y0) + h, z) - p; yaw = Mathf.Atan2(v.x, v.z); egim = -Mathf.Atan2(v.y, Harita.Hip(v.x, v.z)); }
        static void PozSec(int i) { poz = (i + POZ.Length) % POZ.Length; Oyuncu.ozel = POZ[poz].p; Oyuncu.ozelAyar = POZ[poz].o; if (pozYazi != null) pozYazi.text = "Poz: " + POZ[poz].ad; }
        public static void Kapat() { if (!Aktif) return; Aktif = false; Oyuncu.ozel = null; Oyuncu.ozelAyar = default; Kamera.sabit = null; Kamera.Isinla(); Gosterge.Goster(true); if (cubuk != null) Object.Destroy(cubuk.gameObject); cubuk = ip = null; pozYazi = null; flas = null; }
        static void CubukKur()
        {
            if (cubuk != null) Object.Destroy(cubuk.gameObject); cubuk = Kutu(ekranKok, "FotoCubugu"); Doldur(cubuk); flas = Panel(cubuk, new Color32(255, 255, 255, 0), 0, "Flas"); Doldur(flas.rectTransform, -60, -60, -60, -60); flas.raycastTarget = false;
            Image D(string ad, float gen, float x, string ikon, System.Action fn) { var d = Panel(cubuk, PET, 12, ad); Yer(d.rectTransform, 1, 1, x, -10, gen, 46); d.raycastTarget = true; var b = d.gameObject.AddComponent<Button>(); b.targetGraphic = d; b.onClick.AddListener(() => fn()); if (ikon != null) Simge(d.transform, ikon, 24, KREM); return d; }
            D("Kapat", 48, -10, Ikon.kapat, Kapat); var c = D("Cek", 48, -66, Ikon.foto, () => cek = true); c.color = CAY; var q = D("Poz", 190, -122, null, () => PozSec(poz + 1)); pozYazi = Metin(q.transform, "Poz: " + POZ[poz].ad, 17, KREM, kalin, TextAnchor.MiddleCenter); Doldur(pozYazi.rectTransform, 8, 0, 8);
            if (ipT <= 0) return; var l = Panel(cubuk, new Color32(PET.r, PET.g, PET.b, 215), 10, "Ipucu"); ip = l.rectTransform; Yer(ip, 1, 1, -10, -64, Mathf.Min(430, dikey ? 340 : 430), dikey ? 52 : 34); l.raycastTarget = false; Doldur(Metin(ip, Girdi.mobil ? "Çubukla gez, ekranı kaydırarak bak, Çek'e bas." : Girdi.EylemAd("yuru") + ": gez · Fare: bak · " + Girdi.TusAd(Tus.Tokat) + ": çek · " + Girdi.TusAd(Tus.Kacin) + ": poz · " + Girdi.TusAd(Tus.Geri) + ": kapat", 15, KREM, null, TextAnchor.MiddleCenter).rectTransform, 10, 0, 10);
        }
        public static void Adim(float dt)
        {
            if (!Aktif) return; if (Oyuncu.mod != Mod.Yaya || G.isAdi != null || Kavga.aktif || G.icerde) { Kapat(); return; } if (G.mesgul > 0) return; if (Girdi.Bas(Tus.Geri)) { Kapat(); return; } if (Girdi.Bas(Tus.Kacin)) PozSec(poz + 1);
            yaw += Girdi.bak.x; egim = Mathf.Clamp(egim + Girdi.bak.y, -1.1f, 1.1f); var on = new Vector3(Mathf.Sin(yaw) * Mathf.Cos(egim), -Mathf.Sin(egim), Mathf.Cos(yaw) * Mathf.Cos(egim)); var sag = new Vector3(Mathf.Cos(yaw), 0, -Mathf.Sin(yaw)); p += (sag * Girdi.yon.x + on * Girdi.yon.y) * (dt * (Girdi.kos ? 7 : 3.6f)); var o = Oyuncu.Yer + Vector3.up * 1.2f; p = o + Vector3.ClampMagnitude(p - o, 12); p.y = Mathf.Max(p.y, Harita.Zemin(p.x, p.z) + .3f); Kamera.sabit = (p, p + on * 4, fov);
            if (ipT > 0 && (ipT -= dt) <= 0 && ip != null) { Object.Destroy(ip.gameObject); ip = null; } if (flas != null && cekT > 0) { cekT -= dt * 3.2f; flas.color = new Color(1, 1, 1, Mathf.Clamp01(cekT) * .85f); } if ((cek || Girdi.Bas(Tus.Tokat)) && cekT <= .2f) { cek = false; Cek(); }
        }
        static void Cek()
        {
            cekT = 1; Ses.Cal("deklansor"); Kopru.Titret(25); Album(); if (SystemInfo.graphicsDeviceType == UnityEngine.Rendering.GraphicsDeviceType.Null) return;
            var k = Oyun.kam; float en = Mathf.Min(1, 1600f / Mathf.Max(Screen.width, Screen.height)); int w = Mathf.Max(2, Mathf.RoundToInt(Screen.width * en)), h = Mathf.Max(2, Mathf.RoundToInt(Screen.height * en)); var rt = RenderTexture.GetTemporary(w, h, 24, RenderTextureFormat.ARGB32, RenderTextureReadWrite.Default, 4); var eski = k.targetTexture; var act = RenderTexture.active; k.targetTexture = rt; k.Render(); k.targetTexture = eski; RenderTexture.active = rt; var d = new Texture2D(w, h, TextureFormat.RGB24, false); d.ReadPixels(new Rect(0, 0, w, h), 0, 0); d.Apply(); RenderTexture.active = act; RenderTexture.ReleaseTemporary(rt); var b = d.EncodeToJPG(88); Object.Destroy(d); Kopru.Foto(b);
        }
        /// Kadrajdaki ilk çekilmemiş ünlü yeri albüme ekler.
        static void Album()
        {
            foreach (var y in YER)
            {
                float x = y.id == "galeri" ? Garaj.NX : y.x; if (K.foto.Contains(y.id) || G.Uzak(x, y.z) > y.r) continue; var v = new Vector3(x, Harita.Zemin(x, y.z) + y.h, y.z) - p; var on = new Vector3(Mathf.Sin(yaw) * Mathf.Cos(egim), -Mathf.Sin(egim), Mathf.Cos(yaw) * Mathf.Cos(egim)); if (Vector3.Angle(v, on) > 32) continue;
                K.foto.Add(y.id); G.Para(15, "Albüm: " + y.ad); G.Itibar(2, "Albüm"); bool tam = K.foto.Count == YER.Length; if (tam) { G.Para(200, "Albüm tamam"); G.Itibar(10, "Albüm tamam"); } Mesaj("Albüm " + K.foto.Count + "/" + YER.Length + ": " + y.ad, tam ? "Albüm doldu: 200 TL. Muhtar kapağına kendi fotoğrafını istiyor." : "15 TL. Kırtasiyeci bastırdı, duvara astı.", Ikon.foto, 4, YES); G.Kaydet(); return;
            }
        }
        public static string Durum { get { if (K.foto.Count >= YER.Length) return "Albüm tamam. Çektiğini indir, paylaş."; foreach (var y in YER) if (!K.foto.Contains(y.id)) return "Albüm " + K.foto.Count + "/" + YER.Length + ". Sıradaki: " + y.ad + "."; return ""; } }
    }
}
