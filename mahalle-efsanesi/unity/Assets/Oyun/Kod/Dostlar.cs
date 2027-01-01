using System;
using System.Collections.Generic;
using UnityEngine;

namespace Mahalle
{
    // ---- Sayfadaki arkadas.js'in bildirdiği durum (d| satırı). d: 0 istek gitti, 1 arkadaş · v: 0 kapalı, 1 oyunda, 2 bir odada, 3 oyunun sekmesi arkada
    [Serializable] public class DostKisi { public string id, ad; public int d, v; }
    [Serializable] public class DostBilgi { public string nick; public int hat; public DostKisi[] l, i; }

    /// Arkadaş listesi: nick, istekler, "Davet et" ve gelen davetin Evet/Hayır sorusu. Kimlik, saklama ve ağ sayfadaki arkadas.js'tedir; burası yalnızca ekran ve karar.
    public static class Dostlar
    {
        public static string nick = ""; public static DostKisi[] liste = Array.Empty<DostKisi>(), istekler = Array.Empty<DostKisi>(); public static bool Nickli => nick != "";
        public static int Acik { get { int n = 0; foreach (var a in liste) if (a.v > 0) n++; return n; } }
        sealed class Cagri { public string id, ad, no, kod; public double an; public bool Istek => kod == null; }   // kod yok: arkadaşlık isteği
        static readonly List<Cagri> gelen = new List<Cagri>(); static Pencere pen; static Cagri soru; static float kalan;
        static readonly List<string> bekleyen = new List<string>(); static readonly Dictionary<string, double> cagrildi = new Dictionary<string, double>(); const float SURE = 40, OMUR = 150;   // SURE: sorunun ekranda kalması · OMUR: meşgulken bekleyen davet
        static double T => Time.realtimeSinceStartupAsDouble;

        public static void Kur()
        {
            Kopru.OdaKomut("arkbasla", ""); Olay.Dinle("odaAcildi", () => { foreach (var id in bekleyen) Yolla(id); bekleyen.Clear(); Kopru.OdaKomut("arkdurum", ""); }); Olay.Dinle("odaBitti", () => { bekleyen.Clear(); cagrildi.Clear(); Kopru.OdaKomut("arkdurum", ""); });
            Olay.Dinle("oyunBasladi", () => { pen = null; soru = null; });
        }

        // ---- Sayfadan gelenler
        public static void Durum(string json)
        {
            var b = JsonUtility.FromJson<DostBilgi>(json); if (b == null) return; nick = b.nick ?? ""; liste = b.l ?? Array.Empty<DostKisi>(); istekler = b.i ?? Array.Empty<DostKisi>(); foreach (var a in liste) a.ad = Oda.Temiz(a.ad); foreach (var a in istekler) a.ad = Oda.Temiz(a.ad);
            if (Nickli && G.ayar.ad != nick) { G.ayar.ad = nick; G.AyarYaz(); Oda.Duyur(); } Oda.degisim++;
        }
        /// e|tür|ad…
        public static void Haber(string tur, string ek)
        {
            var q = ek.Split('|'); string ad = Oda.Temiz(q[q.Length - 1]); foreach (var a in liste) if (a.ad == ad && tur != "gitti") cagrildi.Remove(a.id); Oda.degisim++;
            switch (tur)
            {
                case "dost": Arayuz.KisaMesaj(ad + " artık arkadaşın.", 1); Ses.Cal("sec"); break;
                case "gitti": Arayuz.KisaMesaj(ad + " daveti aldı, cevap bekleniyor."); break;
                case "gelir": Arayuz.KisaMesaj(ad + " geliyor.", 1); Ses.Cal("sec"); break;
                case "gelmez": Arayuz.KisaMesaj(ad + " şimdi gelemiyor."); break;
                case "ulasmadi": Arayuz.KisaMesaj(ad + " oyunda değil, davet ulaşmadı.", 2); break;
                case "kacti": Arayuz.KisaMesaj(ad + " seni çağırmıştı, sekmen kapalıydı."); break;
                case "nickgitti": Arayuz.KisaMesaj("\"" + ad + "\" nick'i başkasına geçmiş. Yenisini seç.", 2); break;
                case "ekle": Arayuz.KisaMesaj(q[0] == "tamam" ? ad + " için istek gitti." : q[0] == "var" ? ad + " zaten arkadaşın." : q[0] == "bekliyor" ? ad + " isteğini daha görmedi." : q[0] == "yok" ? ad + " bulunamadı." : "Olmadı, yeniden dene.", q[0] == "tamam" || q[0] == "var" || q[0] == "bekliyor" ? 1 : 2); break;
            }
        }
        /// v|davet|kimlik|ad|sıra|kod ya da v|istek|kimlik|ad
        public static void Gelen(string tur, string ek)
        {
            var q = ek.Split('|'); if (q.Length < 2) return; string ad = Oda.Temiz(q[1]); if (tur == "istek") { Ses.Cal("sec"); Oda.degisim++; if (OdaEkran.Ustte) return; gelen.Add(new Cagri { id = q[0], ad = ad, an = T }); if (!Sorulur()) Arayuz.KisaMesaj(ad + " arkadaşın olmak istiyor.", 1); return; }   // liste açıksa istek orada görünür
            if (tur != "davet" || q.Length < 4) return; var c = new Cagri { id = q[0], ad = ad, no = q[2], kod = Oda.KodDuzelt(q[3]), an = T }; if (c.kod == null) return; if (Oda.Acik && Oda.kod == c.kod) { Cevap(c, true); return; }
            gelen.RemoveAll(x => x.id == c.id && !x.Istek); gelen.Add(c); Ses.Cal("basla", .6f); Kopru.Titret(60); if (soru != null && soru.id == c.id && !soru.Istek) { soru = null; pen?.Kapat(); } if (!Sorulur()) Arayuz.KisaMesaj(ad + " seni odasına çağırıyor.", 1);
        }
        static void Cevap(Cagri c, bool evet) { if (!c.Istek) Kopru.OdaKomut("arkdavetcevap", c.id + "|" + c.no + "|" + (evet ? 1 : 0)); }
        static bool Bekliyor(Cagri c) { foreach (var a in istekler) if (a.id == c.id) return true; return false; }

        // ---- Gelen davet ve arkadaşlık isteği: eli boşalınca sorulur, menüde de sorulur. Cevaplanmayan davet Hayır sayılır, cevaplanmayan istek listede bekler.
        static bool Sorulur() { int n = Arayuz.pencereler.Count; if (n > 0) { var p = Arayuz.pencereler[n - 1]; return p == Acilis.Mola || OdaEkran.Ustte; } return !G.basladi ? Acilis.acik : G.OyuncuOzgur && !Yaris.aktif && !Kavga.aktif && !Motor.havada && !Kamera.sahnede; }
        static void Sor(Cagri c)
        {
            soru = c; kalan = SURE; bool bitti = false; void Bit(bool evet) { if (bitti) return; bitti = true; Cevap(c, evet); } var p = pen = Arayuz.PencereAc(c.Istek ? "Arkadaşlık isteği" : "Davet var", true, 420, () => { if (soru == c) { soru = null; Bit(false); } pen = null; });
            Arayuz.Metin(p.ic, c.ad + (c.Istek ? " arkadaşın olmak istiyor." : " seni odasına çağırıyor."), 19, Arayuz.MUR, Arayuz.kalin); Arayuz.Metin(p.ic, c.Istek ? "Kabul ediyor musun? Kabul edersen birbirinizi odaya çağırabilirsiniz." : "Odaya katılmak istiyor musun?" + (Oda.hal != Oda.Hal.Kapali ? " Şimdiki odandan çıkarsın." : ""), 17, Arayuz.MUR); var s = Arayuz.Kutu(p.ic, "Sira"); Arayuz.Yatay(s, 10); Arayuz.Olcu(s, -1, 54);
            sec = evet => { soru = null; p.Kapat(); Bit(evet); if (c.Istek) Istek(c.id, evet); else if (evet) Git(c.kod); }; Yarim(s, "Evet", () => sec(true), Dt.Ana, Ikon.tamam); Yarim(s, "Hayır", () => sec(false), Dt.Acik, Ikon.kapat); p.Yenile();
        }
        static void Git(string kod) { gelen.RemoveAll(c => !c.Istek); Acilis.Mola?.Kapat(); OdaEkran.Kapat(); OdaEkran.davet = null; Oda.Gir(kod); Acilis.OyunaGir(); }
        internal static void Yarim(RectTransform s, string ad, Action fn, Dt t, string ik) { var b = Arayuz.Dugme(s, ad, fn, t, ik, null, 18); Arayuz.Olcu(b, -1, 52, 1); var l = b.GetComponent<UnityEngine.UI.LayoutElement>(); l.preferredWidth = l.minWidth = 40; }
        public static void Adim(float dt)
        {
            if (soru != null && (pen == null || soru.Istek && !Bekliyor(soru) || (kalan -= dt) <= 0)) { var p = pen; if (p != null) p.Kapat(); else soru = null; } if (gelen.Count == 0 || soru != null) return; gelen.RemoveAll(c => c.Istek && (!Bekliyor(c) || OdaEkran.Ustte));
            for (int i = gelen.Count - 1; i >= 0; i--) if (!gelen[i].Istek && T - gelen[i].an > OMUR) { Arayuz.KisaMesaj(gelen[i].ad + " seni çağırmıştı, kaçırdın."); Cevap(gelen[i], false); gelen.RemoveAt(i); } if (gelen.Count > 0 && Sorulur()) { var c = gelen[0]; gelen.RemoveAt(0); Sor(c); }
        }
        public static bool Soruda => soru != null; internal static Action<bool> sec;   // sec: açık sorunun düğmeleri (denemeler de çağırır)

        // ---- Çağırma
        static void Yolla(string id) { cagrildi[id] = T + 12; Kopru.OdaKomut("arkdavet", id + "|" + Oda.kod); Oda.degisim++; }
        /// Arkadaşı odaya çağırır; oda yoksa önce kurar.
        public static void Cagir(DostKisi a) { if (Oda.Acik) { Yolla(a.id); return; } if (!bekleyen.Contains(a.id)) bekleyen.Add(a.id); cagrildi[a.id] = T + 20; if (Oda.hal == Oda.Hal.Kapali) OdaEkran.Kurdur(); Oda.degisim++; }
        public static bool Cagrildi(string id) => cagrildi.TryGetValue(id, out var t) && t > T;
        public static bool Yaninda(DostKisi a) { foreach (var k in Oda.kisiler) if (k.tanindi && k.ad == a.ad) return true; return false; }
        public static bool Tanidik(string ad) { foreach (var a in liste) if (a.ad == ad) return true; return false; }
        public static string Hal(DostKisi a) => a.d == 0 ? "İstek gitti, cevap bekleniyor" : Yaninda(a) ? "Seninle aynı odada" : a.v == 0 ? "Oyunda değil" : a.v == 2 ? "Bir odada oynuyor" : a.v == 3 ? "Oyunu arkada açık" : "Oyunda";
        public static void Istek(string id, bool evet) => Kopru.OdaKomut("arkcevap", id + "|" + (evet ? 1 : 0));
        public static void Cikar(string id) => Kopru.OdaKomut("arkcikar", id);
        /// Odada tanıştığın kişiye nick'iyle istek
        public static void Ekle(string ad) => Kopru.OdaKomut("arkekle", ad);
    }
}
