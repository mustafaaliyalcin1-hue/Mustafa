using System.Collections;
using System.Collections.Generic;
using System.Text;
using UnityEngine;

namespace Mahalle
{
    /// Arkadaşlarla yarış: çağrı, hazır olanlar, aynı anda başlama, canlı sıra, ortak sonuç. Pist, kapılar ve geri sayım Yaris'tadır; herkes kendi süresini tutar.
    public static class OdaYaris
    {
        const float BEKLE = 15; const int HAZIR = 1, SURER = 2, BITTI = 3, BIRAKTI = 4;   // paketteki w: { yarış no, hâl, alınan yol ×10, süre ×100 }
        sealed class Kosan { public Arkadas a; public string ad; public Color32 renk; public int hal = SURER; public float s, sure = -1; public bool gitti; }   // a null: ben
        static readonly List<Kosan> kosan = new List<Kosan>(); static int no, hal, onceki; static string tur; static bool ben_kurdu; static float bekle, wT; static readonly HashSet<string> olmaz = new HashSet<string>(); static Pencere cagri; static System.Action kabul; static float benS, benSure;
        public static bool Bekliyor => hal == HAZIR; public static int Kisi => kosan.Count;

        public static void Kur()
        {
            Oda.geldi += Geldi; Oda.gitti += a => { foreach (var k in kosan) if (k.a == a && k.hal != BITTI) k.gitti = true; }; Olay.Dinle("odaBitti", () => { if (hal == HAZIR) Birak(null); }); Olay.Dinle("oyunBasladi", () => { hal = 0; kosan.Clear(); cagri = null; });
        }
        static string Ad(string t) => Yaris.TurAl(t).ad;
        /// Yarış kurulamıyorsa nedeni, yoksa null.
        public static string Engel => !Oda.Acik || Hazir() == 0 ? "Önce arkadaşın gelsin" : !Motor.Var ? "Motorun yok" : Garaj.Deneme ? "Deneme turundasın" : G.isAdi != null ? "İşin var" : G.k.zabita.yildiz > 0 ? "Zabıta peşinde" : hal != 0 ? "Yarış zaten kuruluyor" : null;
        static int Hazir() { int n = 0; foreach (var a in Oda.kisiler) if (a.tanindi && !a.uzak) n++; return n; }

        public static void Cagir(string t)
        {
            var e = Engel; if (e != null) { Arayuz.KisaMesaj(e, 2); return; } if (Birlikte.tasiyan != null) Birlikte.In(null);
            tur = t; no = Random.Range(1, 1 << 29); hal = HAZIR; ben_kurdu = true; bekle = BEKLE; olmaz.Clear(); Oda.Yolla("yaris", null, no, t); Arayuz.KisaMesaj("Çağrı gitti: " + Ad(t)); Ses.Cal("sec");
        }
        /// Açık çağrıyı kabul eder ("Varım").
        public static void Kabul() { if (cagri != null) kabul?.Invoke(); }
        static void Birak(string neden) { hal = 0; no = 0; if (neden != null) Arayuz.KisaMesaj(neden); }

        static void Geldi(Arkadas a, OdaOlay o)
        {
            if (o.t == "yaris")
            {
                if (o.s != "kask" && o.s != "baykus") return; bool musait = G.basladi && G.OyuncuOzgur && Motor.Var && !Garaj.Deneme && G.isAdi == null && hal == 0 && !Yaris.aktif && G.k.zabita.yildiz == 0 && !G.icerde;
                if (!musait) { Oda.Yolla("yarisret", a.id, o.x); if (G.basladi) Arayuz.KisaMesaj(a.ad + " yarışa çağırdı, " + (!Motor.Var ? "motorun yok." : "müsait değilsin.")); return; }
                onceki = o.x; tur = o.s; bool cevap = false; Ses.Cal("basla", .6f); var p = cagri = Arayuz.PencereAc("Yarış çağrısı", true, 420, () => { if (!cevap) Oda.Yolla("yarisret", a.id, o.x); cagri = null; }); bekle = BEKLE - 1.5f;
                Arayuz.Metin(p.ic, a.ad + " seni yarışa çağırıyor: " + Ad(o.s) + ". Para yok, yalnızca itibar var. Kaybeden çayları söyler.", 17, Arayuz.MUR);
                Arayuz.Dugme(p.ic, "Varım", kabul = () => { cevap = true; p.Kapat(); if (Birlikte.tasiyan != null) Birlikte.In(null); if (Oda.Al(a.id) == null || onceki != o.x) return; no = o.x; hal = HAZIR; ben_kurdu = false; bekle = BEKLE + 5; }, Dt.Ana, Ikon.bayrak); Arayuz.Dugme(p.ic, "Şimdi olmaz", p.Kapat, Dt.Acik); p.Yenile();
            }
            else if (o.t == "yarisret" && ben_kurdu && hal == HAZIR && o.x == no) { olmaz.Add(a.id); Arayuz.KisaMesaj(a.ad + " şimdi gelemiyor."); }
            else if (o.t == "yarisbas" && hal == HAZIR && !ben_kurdu && o.x == no) Basla(o.s);
        }
        /// Kuran: yeterince kişi hazırsa sıralamayı yazar ve herkesi başlatır.
        static void KuranAdim()
        {
            int var = 0, cevap = 0, top = 0; foreach (var a in Oda.kisiler) { if (!a.tanindi || a.uzak) continue; top++; if (a.w != null && a.w[0] == no && a.w[1] == HAZIR) { var++; cevap++; } else if (olmaz.Contains(a.id)) cevap++; }
            if (cevap < top && bekle > 0) return; if (var == 0) { Birak(top > 0 && cevap >= top ? "Kimse yarışa gelmedi. Demek korktular." : "Yarışa kimse yetişemedi."); return; }
            var l = new List<string> { Oda.ben }; foreach (var a in Oda.kisiler) if (a.w != null && a.w[0] == no && a.w[1] == HAZIR) l.Add(a.id); for (int i = l.Count - 1; i > 0; i--) { int j = Random.Range(0, i + 1); (l[i], l[j]) = (l[j], l[i]); }
            string s = string.Join(".", l); Oda.Yolla("yarisbas", null, no, s); Basla(s);
        }
        static void Basla(string s)
        {
            Telefon.Kapat(); while (Arayuz.pencereler.Count > 0) Arayuz.pencereler[Arayuz.pencereler.Count - 1].Kapat(); var l = (s ?? "").Split('.'); int yer = System.Array.IndexOf(l, Oda.ben); if (yer < 0) { Birak("Izgarada yerin çıkmadı."); return; } if (Oyuncu.sirt != null) Birlikte.In(null); if (Oyuncu.mod == Mod.Dusme || G.icerde || !Yaris.DostBaslat(tur, yer, l.Length)) { Birak("Yarışa yetişemedin."); hal = BIRAKTI; wT = 6; return; }
            kosan.Clear(); foreach (var id in l) { var a = Oda.Al(id); if (id == Oda.ben) kosan.Add(new Kosan { ad = "Sen", renk = Oda.RENK[Mathf.Clamp(Oda.renkNo, 0, 5)] }); else if (a != null) kosan.Add(new Kosan { a = a, ad = a.ad, renk = a.Renk }); } hal = SURER; benS = 0; benSure = -1;
        }
        /// Yaris bildirir: aldığım yol.
        public static void Yol(float s) => benS = s;
        /// Canlı sıram.
        public static int Sira(float os) { int r = 1; foreach (var k in kosan) if (k.a != null && !k.gitti && k.hal != BIRAKTI && (k.hal == BITTI || k.s > os)) r++; return r; }
        public static int Bitirdi(float sure) { benSure = sure; hal = BITTI; int r = 1; foreach (var k in kosan) if (k.a != null && k.hal == BITTI && k.sure < sure) r++; return r; }
        /// Yarış yarıda kaldı ya da sonuç kapandı.
        public static void Kapandi() { if (hal == SURER) hal = BIRAKTI; wT = hal == BITTI ? 45 : 6; }

        /// Yarış paketi (varsa) anlık duruma eklenir.
        public static void Yaz(StringBuilder b) { if (hal == 0 || no == 0) return; b.Append(",\"w\":[").Append(no).Append(',').Append(hal).Append(',').Append(Mathf.RoundToInt(benS * 10)).Append(',').Append(benSure >= 0 ? Mathf.RoundToInt(benSure * 100) : 0).Append(']'); }

        static string yazi; static int yaziAn = -1;
        public static void Adim(float dt)
        {
            if (cagri != null && (bekle -= dt) <= 0) cagri.Kapat();
            if (hal == HAZIR)
            {
                bekle -= dt; if (!Motor.Var || G.isAdi != null) { Birak("Yarış çağrısı düştü."); return; } if (ben_kurdu) { KuranAdim(); if (hal != HAZIR) return; } else if (bekle < 0) { Birak("Yarış başlamadı."); return; }
                int n = 1; foreach (var a in Oda.kisiler) if (a.w != null && a.w[0] == no && a.w[1] == HAZIR) n++; int an = n * 100 + (int)Mathf.Max(0, bekle); if (an != yaziAn) { yaziAn = an; yazi = n + " kişi hazır" + (ben_kurdu ? " · " + (int)Mathf.Max(0, bekle) + " sn" : ""); } Gosterge.gorev = new GorevYazi { b = "Yarış: " + Ad(tur), a = yazi };
            }
            foreach (var k in kosan) { if (k.a == null || k.gitti || k.hal == BITTI) continue; var w = k.a.w; if (w == null || w[0] != no) continue; if (w[1] >= SURER) k.hal = w[1]; k.s = w[2] * .1f; if (k.hal == BITTI) { k.sure = w[3] * .01f; if (hal == SURER || hal == BITTI) Arayuz.KisaMesaj(k.ad + " bitirdi: " + Yaris.Zaman(k.sure)); } }
            if (wT > 0 && !Yaris.aktif && (wT -= dt) <= 0) { hal = 0; no = 0; kosan.Clear(); }
        }

        // ---- Sonuç: herkes bitirene kadar canlı
        static bool Bekleyen() { foreach (var k in kosan) if (k.a != null && !k.gitti && k.hal == SURER) return true; return false; }
        public static IEnumerator Sonuc(string turAd, bool rekor, System.Action bitti)
        {
            yield return new WaitForSeconds(G.test ? .3f : 1.7f); bool kapandi = false; var p = Arayuz.PencereAc(turAd, true, 460, () => kapandi = true); p.tus = q => { p.Kapat(); return true; }; string iz = null; float t = 0; var l = new List<Kosan>(); bool odul = false;
            while (!kapandi)
            {
                l.Clear(); l.AddRange(kosan); foreach (var k in l) if (k.a == null) { k.hal = BITTI; k.sure = benSure; }
                l.Sort((x, y) => { int a = x.hal == BITTI ? 0 : x.gitti || x.hal == BIRAKTI ? 2 : 1, b = y.hal == BITTI ? 0 : y.gitti || y.hal == BIRAKTI ? 2 : 1; return a != b ? a - b : a == 0 ? x.sure.CompareTo(y.sure) : y.s.CompareTo(x.s); });
                bool bek = Bekleyen(); int yer = 1 + l.FindIndex(k => k.a == null); if (!bek && !odul) { odul = true; if (yer == 1 && l.Count > 1) { Ses.Cal("alkis"); Yaris.Konfeti(Oyuncu.Yer); if (G.Soguk("dostyaris") <= 0) { G.Sogut("dostyaris", 12); G.Itibar(12, "Dost yarışı birinciliği"); } } }
                var b = new StringBuilder(); foreach (var k in l) b.Append(k.ad).Append(k.hal).Append(k.gitti); if (b.ToString() != iz)
                {
                    iz = b.ToString(); p.Bosalt(); if (!Arayuz.kisa) Arayuz.Metin(p.ic, bek ? "Arkadan gelenler var" : yer == 1 ? "Birinci oldun" : yer + ". oldun", 27, Arayuz.CAY2, Arayuz.baslik); if (!bek && !Arayuz.kisa) Arayuz.Metin(p.ic, yer == 1 ? "Çaylar kaybedenden. Tavşan kanı olsun." : "Çayları sen söylüyorsun. Şekeri unutma.", 16, Arayuz.SOLUK);
                    var sat = new List<Satir>(); for (int i = 0; i < l.Count; i++) { var k = l[i]; sat.Add(new Satir { ikon = k.a == null ? Ikon.motor : i == 0 ? Ikon.kupa : Ikon.bayrak, ad = (i + 1) + ". " + k.ad, f = k.hal == BITTI ? Yaris.Zaman(k.sure) : k.gitti ? "ayrıldı" : k.hal == BIRAKTI ? "bıraktı" : "yolda", fRenk = k.a == null ? Arayuz.CAY2 : k.hal == BITTI ? Arayuz.MUR : Arayuz.SOLUK }); }
                    Arayuz.Liste(p.ic, sat); if (rekor) Arayuz.Metin(p.ic, "Bu turdaki en iyi süren.", 16, Arayuz.MUR, Arayuz.kalin); Arayuz.Dugme(p.ic, "Devam", p.Kapat, Dt.Ana); p.Yenile();
                }
                t += Time.deltaTime; if (t > 90 || G.test && t > 4 && !bek) p.Kapat(); yield return null;
            }
            bitti();
        }
    }
}
