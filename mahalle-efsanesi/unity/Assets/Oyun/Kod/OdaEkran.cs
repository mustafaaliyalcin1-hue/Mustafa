using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UI;
using static Mahalle.Arayuz;

namespace Mahalle
{
    /// Çevrim içi ekranlar: oda penceresi (kur, katıl, davet, içeridekiler), başların üstündeki adlar, hazır söz listesi ve düğmesi.
    public static class OdaEkran
    {
        /// Sayfa davet bağlantısıyla açıldıysa kod (?oda=…); kullanılınca null olur.
        public static string davet; static Action<string> cevap; static Pencere pen; static int gorulen = -1; static bool girince;

        public static void Kur()
        {
            string ad = Kopru.Adres(); if (ad.IndexOf("oda=", StringComparison.OrdinalIgnoreCase) >= 0) davet = Oda.KodDuzelt(ad); Oda.yazildi += Yazildi; Oda.gitti += EtiketSil; boyutDegisti += () => { if (kok != null) { UnityEngine.Object.Destroy(kok.gameObject); kok = null; } };
            Olay.Dinle("odaAcildi", () => { if (G.basladi) KisaMesaj("Odaya girdin: " + Oda.kod, 1); if (girince) { girince = false; if (pen != null) Ciz(); } }); Olay.Dinle("oyunBasladi", () => { pen = null; soz = false; });
            Telefon.rehber.Insert(0, () => new Satir { ikon = Ikon.kisi, ad = "Arkadaşlarla oyna", alt = Oda.Acik ? "Oda " + Oda.kod + ", " + (Oda.kisiler.Count + 1) + " kişi" : Dostlar.istekler.Length > 0 ? Dostlar.istekler[0].ad + " arkadaşın olmak istiyor" : Dostlar.Acik > 0 ? Dostlar.Acik + " arkadaşın oyunda" : "Nick'inden ekle, odana çağır", dugme = "Aç", fn = () => { Telefon.Kapat(); Ac(); } });
            OdaTest.Kur();
        }

        // ---- Sayfadaki yazı penceresi: nick, arkadaş ve kod oradan gelir. Çevrim içi ad nick'tir; herkeste tektir, oyunu açan herkesten önce sayfada denetlenir.
        static void Yazildi(string tur, string deger) { var c = cevap; cevap = null; if (tur == "yok" || string.IsNullOrEmpty(deger)) return; c?.Invoke(deger); }
        static void AdSor(Action sonra) { cevap = d => { d = Oda.Temiz(d); if (d == "") return; Dostlar.nick = G.ayar.ad = d; G.AyarYaz(); Oda.Duyur(); Oda.degisim++; sonra?.Invoke(); }; Kopru.YaziAc("nick", G.ayar.ad ?? ""); }
        static void Adli(Action sonra) { if (!Dostlar.Nickli) AdSor(sonra); else sonra(); }

        /// Davet bağlantısıyla gelen: nick'ini sorar, odaya bağlanır, oyuna girer.
        public static void DavetGir() { string k = davet; if (k == null) return; Adli(() => { davet = null; Oda.Gir(k); Acilis.OyunaGir(); }); }

        // ---- Oda penceresi
        public static void Kurdur() => Adli(() => { girince = true; Oda.Gir(Oda.KodUret()); });
        public static void Kapat() => pen?.Kapat(); public static bool Ustte => pen != null && pen.acik && pencereler.Count > 0 && pencereler[pencereler.Count - 1] == pen;
        public static void Ac() { if (pen != null && pen.acik) return; Kopru.OdaKomut("hazirla", ""); pen = PencereAc("Arkadaşlarla oyna", true, kisa ? 600 : 460, () => pen = null); Ciz(); }
        static RectTransform Sira(Transform ust = null) { var s = Kutu(ust ?? pen.ic, "Sira"); Yatay(s, 8); Olcu(s, -1, 48); return s; }
        static void Yari(RectTransform s, string ad, Action fn, Dt t, string ik) { var b = Dugme(s, ad, fn, t, ik, null, 16); Olcu(b, -1, 48, 1); var l = b.GetComponent<LayoutElement>(); l.preferredWidth = l.minWidth = 40; }
        static void Ciz()
        {
            if (pen == null || !pen.acik) return; gorulen = Oda.degisim; float y = pen.ic.anchoredPosition.y; pen.Bosalt(); var ic = pen.ic; bool menu = !G.basladi;
            if (Oda.hal == Oda.Hal.Bagleniyor) { Metin(ic, "Odaya bağlanıyor: " + Oda.kod, 18, MUR, kalin); Metin(ic, "Birkaç saniye sürer.", 16, SOLUK); Dugme(ic, "Vazgeç", Oda.Ayril, Dt.Acik); pen.Yenile(); return; }
            if (Oda.hal == Oda.Hal.Kapali)
            {
                if (Dostlar.liste.Length == 0) Metin(ic, Dostlar.Nickli ? "Arkadaşını nick'inden ekle, \"Davet et\" de, yanına gelsin. Bir odada en çok " + Oda.ENCOK + " kişi." : "Önce kendine bir nick seç. Aynı nick'ten bir tane olur, arkadaşların seni onunla bulur.", 16, SOLUK); if (Oda.hata != null) Metin(ic, Oda.hata, 16, KIR, kalin);
                if (!Dostlar.Nickli) Dugme(ic, "Nick'ini seç", () => AdSor(null), Dt.Ana, Ikon.kisi, null, 19); else { Liste(ic, new[] { new Satir { ikon = Ikon.kisi, ad = Dostlar.nick, alt = "Senin nick'in", dugme = "Değiştir", acik = true, fn = () => AdSor(null) } }); Arkadaslar(ic); }
                Dugme(ic, "Oda kur", Kurdur, Dostlar.Nickli && Dostlar.liste.Length == 0 ? Dt.Ana : Dt.Acik, Ikon.ev, null, 18); var s = Sira(); Yari(s, "Kodla katıl", () => Adli(() => { cevap = Oda.Gir; Kopru.YaziAc("kod", ""); }), Dt.Acik, Ikon.sag); if (!string.IsNullOrEmpty(G.ayar.oda)) Yari(s, "Son odaya dön", () => Adli(() => Oda.Gir(G.ayar.oda)), Dt.Acik, Ikon.tekrar);
                pen.Yenile(); return;
            }
            var bas = Sira(); var kd = Metin(bas, "Oda kodu\n<size=21>" + Oda.kod + "</size>", 14, MUR, kalin, TextAnchor.MiddleLeft); Olcu(kd, -1, 48, 1); var db = Dugme(bas, "Bağlantı", () => Kopru.YaziAc("davet", Oda.kod), Dt.Acik, Ikon.sag, null, 17); Olcu(db, 150, 48); if (menu) Dugme(ic, "Oyuna gir", () => { pen.Kapat(); Acilis.OyunaGir(); }, Dt.Ana, Ikon.oyna, null, 19);
            var l = new List<Satir>(); if (!menu) l.Add(new Satir { ikon = Ikon.daire, ad = Oda.Ad + " (sen)", alt = G.RUTBE[G.Rutbe(G.k.itibar)].ad, dugme = "Değiştir", acik = true, fn = () => AdSor(null) });
            foreach (var a in Oda.kisiler) if (a.tanindi) { var q = a; l.Add(new Satir { ikon = Ikon.daire, ad = a.ad, alt = Nerede(a), dugme = menu ? null : "Seç", fn = () => Kisi(q) }); } int ilk = menu ? 0 : 1; if (l.Count > 0) { Liste(ic, l); RenkVer(ilk); } if (l.Count == ilk) Metin(ic, Oda.hat == 0 ? "Hat bekleniyor." : "Odada senden başka kimse yok. Arkadaşını aşağıdan çağır ya da bağlantıyı yolla.", 16, SOLUK);
            Arkadaslar(ic);
            if (!menu) { var s = Sira(); Yari(s, "Yarış kur", YarisSec, Dt.Acik, Ikon.bayrak); Yari(s, "Ebelemece", EbeKur, Dt.Acik, Ikon.kos); Dugme(ic, "Odadan ayrıl", Oda.Ayril, Dt.Acik, Ikon.inn); } else Dugme(ic, "Odadan ayrıl", Oda.Ayril, Dt.Acik, Ikon.inn); pen.Yenile(); ic.anchoredPosition = new Vector2(0, Mathf.Clamp(y, 0, Mathf.Max(0, ic.rect.height - pen.alan.rect.height)));
        }
        /// Arkadaş bölümü: gelen istekler, liste ve "Davet et", nick'ten ekleme
        static void Arkadaslar(RectTransform ic)
        {
            foreach (var q in Dostlar.istekler) { var a = q; Metin(ic, a.ad + " arkadaşın olmak istiyor", 17, MUR, kalin); var e = Sira(); Yari(e, "Evet", () => Dostlar.Istek(a.id, true), Dt.Ana, Ikon.tamam); Yari(e, "Hayır", () => Dostlar.Istek(a.id, false), Dt.Acik, Ikon.kapat); }
            Metin(ic, "Arkadaşların", 18, PET, baslik); var l = new List<Satir>(); var ls = new List<DostKisi>(Dostlar.liste); ls.RemoveAll(Dostlar.Yaninda); foreach (var q in ls) { var a = q; bool gelir = a.d == 1 && a.v > 0, cag = Dostlar.Cagrildi(a.id); l.Add(new Satir { ikon = Ikon.daire, ad = a.ad, alt = Dostlar.Hal(a), dugme = a.d == 0 ? null : cag ? "Çağrıldı" : "Davet et", kapali = cag || !gelir, fn = () => Dostlar.Cagir(a) }); }
            if (l.Count == 0) Metin(ic, Dostlar.liste.Length > 0 ? "Hepsi yanında." : "Henüz kimse yok. Arkadaşının nick'ini yaz, kabul edince burada görünür.", 16, SOLUK); else { Liste(ic, l); var k = ic.GetChild(ic.childCount - 1); int i = 0; foreach (Transform t in k) if (t.name == "Satir") { var a = ls[i++]; t.Find("Simge").GetComponent<Text>().color = a.v > 0 ? YES : SOLUK; } }
            var s = Sira(); Yari(s, "Arkadaş ekle", () => Kopru.YaziAc("arkadas", ""), Dt.Acik, Ikon.arti); if (Dostlar.liste.Length > 0) Yari(s, "Düzenle", Duzenle, Dt.Acik, Ikon.defter);
        }
        internal static void NickSor() => AdSor(null);
        internal static void Duzenle() => ListePenceresi("Listeyi düzenle", p => { var l = new List<Satir>(); foreach (var q in Dostlar.liste) { var a = q; l.Add(new Satir { ikon = Ikon.kisi, ad = a.ad, alt = Dostlar.Hal(a), dugme = a.d == 0 ? "Vazgeç" : "Çıkar", acik = true, fn = () => { Dostlar.Cikar(a.id); p.Kapat(); } }); } return l; }, "Çıkardığın kişinin listesinden sen de çıkarsın.");
        /// Listedeki daire simgelerini kişinin oda rengine boyar (addaki ve haritadaki renk).
        static void RenkVer(int ilk) { var l = pen.ic.Find("Liste"); if (l == null) return; int i = 0; foreach (Transform t in l) { if (t.name != "Satir") continue; int k = i - ilk; i++; if (k < 0) { t.Find("Simge").GetComponent<Text>().color = Oda.RENK[Mathf.Clamp(Oda.renkNo, 0, 5)]; continue; } int q = 0; foreach (var a in Oda.kisiler) if (a.tanindi && q++ == k) { var s = t.Find("Simge").GetComponent<Text>(); s.color = a.Renk; } } }
        static string Nerede(Arkadas a) { string r = G.RUTBE[a.rutbe].ad; if (!G.basladi) return r; if (a.uzak) return r + " · sekmesi kapalı"; if (!a.Ortada) return r + " · evinde"; if (a.Var(Arkadas.YARISTA)) return r + " · yarışta"; string y = Harita.YerAdi(a.x, a.z); return y + ", " + MiniHarita.Metre(a.Uzak) + (a.Var(Arkadas.MOLA) ? " · çay molasında" : ""); }
        static void Kisi(Arkadas a)
        {
            var p = PencereAc(a.ad, true, 420); p.ParaGoster(); Metin(p.ic, Nerede(a), 16, SOLUK); string e = Birlikte.GitEngel(a); var g = Dugme(p.ic, e ?? "Yanına git", () => { p.Kapat(); pen?.Kapat(); Birlikte.Git(a); }, Dt.Ana, Ikon.hedef); Kapali(g, e != null);
            Metin(p.ic, "Harçlık yolla. Taksite koyar, belki çekirdeğe.", 16, MUR, kalin); var s = Kutu(p.ic, "Sira"); Yatay(s, 8); Olcu(s, -1, 48); foreach (int n in Birlikte.HARCLIK) { int m = n; var b = Dugme(s, G.Tl(n), () => { if (Birlikte.ParaVer(a, m)) p.Kapat(); }, Dt.Acik, null, null, 17); Olcu(b, -1, 48, 1); Kapali(b, G.k.para < n); } Kapali(Dugme(p.ic, "Tutarı kendin yaz", () => Birlikte.TutarSor(a, n => p.Kapat()), Dt.Acik, Ikon.para), G.k.para <= 0); if (Dostlar.Nickli && !Dostlar.Tanidik(a.ad)) Dugme(p.ic, "Arkadaş ekle", () => { p.Kapat(); Dostlar.Ekle(a.ad); }, Dt.Acik, Ikon.arti); p.Yenile();
        }
        static void EbeKur() { var e = OdaEbe.Engel; if (e != null) { Arayuz.KisaMesaj(e, 2); return; } pen?.Kapat(); OdaEbe.Cagir(); }
        static void YarisSec()
        {
            string e = OdaYaris.Engel; var p = PencereAc("Yarış kur", true, 440); Metin(p.ic, "Odadakileri tek turluk yarışa çağır. Para yok, birinciye itibar var.", 16, SOLUK); if (e != null) Metin(p.ic, e + ".", 16, KIR, kalin);
            foreach (var t in new[] { "kask", "baykus" }) { string id = t; var q = Yaris.TurAl(t); Kapali(Dugme(p.ic, q.ad + "  ·  " + MiniHarita.Metre(q.bitis), () => { p.Kapat(); pen?.Kapat(); OdaYaris.Cagir(id); }, Dt.Normal, Ikon.bayrak), e != null); } p.Yenile();
        }

        // ---- Söz listesi ve düğmesi (haritanın yanında, yalnızca odadayken)
        static RectTransform kok, liste; static CanvasGroup kokG; static Text sayi; static int sayiS = -1; static bool soz; static float yeniT;
        static void Duzen()
        {
            float x = MiniHarita.cap + 20; kok = Kutu(hudKok, "Oda"); Doldur(kok); kokG = kok.gameObject.AddComponent<CanvasGroup>(); var b = Dugme(kok, null, () => { soz = !soz; ListeKur(); }, Dt.Normal, Ikon.sohbet, null, 19); Yer((RectTransform)b.transform, 1, 1, -x, -118, 46, 46); b.GetComponent<Image>().color = PET;
            var rz = Kutu(b.transform, "Rozet").gameObject.AddComponent<Image>(); rz.sprite = Daire(); rz.color = YES; rz.raycastTarget = false; Olcu(rz).ignoreLayout = true; Yer(rz.rectTransform, 1, 1, 7, 7, 22, 22); sayi = Metin(rz.transform, "", 14, BEYAZ, kalin, TextAnchor.MiddleCenter); Doldur(sayi.rectTransform); sayiS = -1; ListeKur();
        }
        static void ListeKur()
        {
            if (liste != null) { UnityEngine.Object.Destroy(liste.gameObject); liste = null; } if (!soz || kok == null) return; bool m = Girdi.mobil; int sut = kisa ? 2 : 1; float en = dikey ? 236 : 250, h = m ? 44 : 38, x = kisa ? MiniHarita.cap + 74 : dikey ? 12 : MiniHarita.cap + 74, ust = kisa ? 10 : dikey ? 172 : 118;
            var p = Panel(kok, KAGIT, 12, "Sozler"); p.raycastTarget = true; liste = p.rectTransform; int n = Birlikte.SOZ.Length + 1, sat = (n + sut - 1) / sut; Yer(liste, 1, 1, -x, -ust, en * sut + 12, sat * h + 12);
            for (int i = 0; i < n; i++)
            {
                int k = i; bool son = i == n - 1; var b = Kutu(liste, "Soz"); Yer(b, 0, 1, 6 + i / sat * en, -6 - i % sat * h, en, h); var z = b.gameObject.AddComponent<Image>(); z.color = new Color(0, 0, 0, 0); Basilsin(z, () => { soz = false; ListeKur(); if (son) Ac(); else Birlikte.Soyle(k); }); string ik = son ? Ikon.kisi : Birlikte.SOZ[i].ik;
                var s = Simge(b, ik, 19, son ? CAY2 : PET); Yer(s.rectTransform, 0, .5f, 10, 0, 24, 24); var t = Metin(b, son ? "Oda, davet, yarış" : Birlikte.SOZ[i].yazi, 15, son ? CAY2 : MUR, kalin, TextAnchor.MiddleLeft); Yer(t.rectTransform, 0, .5f, 42, 0, en - 46 - (m ? 0 : 26), h); Daralt(t, en - 50 - (m ? 0 : 26), 15, 14); if (!m) { var tt = Metin(b, (i + 1).ToString(), 14, SOLUK, kalin, TextAnchor.MiddleRight); Yer(tt.rectTransform, 1, .5f, -10, 0, 20, h); }
            }
        }

        // ---- Başların üstündeki adlar
        sealed class Etiket { public Arkadas a; public RectTransform r; public CanvasGroup g; public Image z; public Text t; public string ad; public int renk = -1; public float losT; public bool perde; } static readonly List<Etiket> etiket = new List<Etiket>();
        static void EtiketSil(Arkadas a) { for (int i = etiket.Count - 1; i >= 0; i--) if (etiket[i].a == a) { if (etiket[i].r != null) UnityEngine.Object.Destroy(etiket[i].r.gameObject); etiket.RemoveAt(i); } }
        static void EtiketAdim(float dt)
        {
            foreach (var a in Oda.kisiler)
            {
                Etiket e = null; foreach (var q in etiket) if (q.a == a) e = q; if (e == null) { if (!a.tanindi) continue; var p = Panel(balonKok, PET, 7, "Ad"); e = new Etiket { a = a, r = p.rectTransform, z = p, g = p.gameObject.AddComponent<CanvasGroup>() }; e.g.blocksRaycasts = false; Yer(e.r, 0, 0, 0, 0, 60, 25); e.r.pivot = new Vector2(.5f, 0); e.t = Metin(e.r, "", 15, KREM, kalin, TextAnchor.MiddleCenter); Doldur(e.t.rectTransform); e.t.horizontalOverflow = HorizontalWrapMode.Overflow; etiket.Add(e); }
                if (e.ad != a.ad || e.renk != a.renkNo) { e.ad = a.ad; e.renk = a.renkNo; e.t.text = a.ad; e.z.color = a.Renk; e.r.sizeDelta = new Vector2(YaziEn(e.t) + 18, 25); }
                bool gor = a.Ortada && !G.icerde && !Kamera.sahnede && G.basladi; float al = 0; if (gor)
                {
                    Vector3 bas = a.Ayak + Vector3.up * (a.mod == OdaMod.Dusme ? 1.3f : 2.14f), sp = Oyun.kam.WorldToScreenPoint(bas); float uz = Vector3.Distance(Oyun.kam.transform.position, bas); if ((e.losT -= dt) <= 0) { e.losT = .3f; e.perde = uz < 60 && Harita.Isin(Oyun.kam.transform.position, bas) < .97f; }
                    if (sp.z > .3f && uz < 75) { al = Konusma.BalonVar(a.Ayak) ? 0 : (e.perde ? .45f : 1) * Mathf.Clamp01((75 - uz) / 12); float s = Mathf.Lerp(1, .8f, Mathf.InverseLerp(6, 40, uz)); e.r.localScale = new Vector3(s, s, 1); e.r.anchoredPosition = new Vector2(sp.x, sp.y) / olcek - balonKok.offsetMin; }
                }
                e.g.alpha = al <= 0 ? 0 : Mathf.MoveTowards(e.g.alpha, al, dt * 6);
            }
        }

        public static void Adim(float dt)
        {
            EtiketAdim(dt); if (pen != null && pen.acik && ((yeniT -= dt) <= 0 || gorulen != Oda.degisim)) { bool ust = pencereler.Count > 0 && pencereler[pencereler.Count - 1] == pen; if (ust && (gorulen != Oda.degisim || Oda.kisiler.Count > 0 && Oda.Acik && !Geziliyor)) Ciz(); yeniT = 1.5f; }
            bool var = Oda.Acik && G.basladi && !Acilis.acik; if (!var) { if (kok != null && kok.gameObject.activeSelf) kok.gameObject.SetActive(false); soz = false; return; } if (kok == null) Duzen(); if (!kok.gameObject.activeSelf) { kok.gameObject.SetActive(true); ListeKur(); }
            bool gor = G.mesgul == 0 && !Kamera.sahnede && !(Arayuz.dikey && Yaris.aktif && soz); kokG.alpha = Mathf.MoveTowards(kokG.alpha, gor ? 1 : 0, dt * 7); kokG.blocksRaycasts = gor && G.duraklat == 0; int n = Oda.kisiler.Count + 1; if (n != sayiS) { sayiS = n; sayi.text = n.ToString(); }
            if (!G.OyuncuOzgur) { if (soz && G.mesgul > 0) { soz = false; ListeKur(); } return; } if (Girdi.Bas(Tus.Soz)) { soz = !soz; ListeKur(); Ses.Cal("tik"); } if (!soz) return; int r = Girdi.rakam; if (r > 0 && r <= Birlikte.SOZ.Length + 1) { Girdi.rakam = 0; soz = false; ListeKur(); if (r > Birlikte.SOZ.Length) Ac(); else Birlikte.Soyle(r - 1); }
        }
    }
}
