using System;
using System.Collections.Generic;
using System.Globalization;
using UnityEngine;
using UnityEngine.UI;
using static Mahalle.Arayuz;

namespace Mahalle
{
    /// Ana menü (mahallede gezen kamera, direğe asılı tabela ve düğmeler), mola menüsü, ayarlar, nasıl oynanır, künye.
    /// Menü açıkken dünya yaşar, oyuncu gizlidir, kamerayı bu dosya sürer (Acilis.acik).
    public static class Acilis
    {
        public static bool acik;

        // ---------------------------------------------------------------- kamera durakları
        struct Durak
        {
            public Vector3 a, b, ba, bb; public Vector2 oyuncu; public float fov;   // a→b konum, ba→bb bakılan yer (y: yerden yükseklik); gizli oyuncu yakında durur ki mahalleli canlansın
            public Durak(Vector3 a, Vector3 b, Vector3 ba, Vector3 bb, Vector2 oyuncu, float fov) { this.a = a; this.b = b; this.ba = ba; this.bb = bb; this.oyuncu = oyuncu; this.fov = fov; }
        }
        static Vector3 V(float x, float y, float z) => new Vector3(x, y, z);
        static readonly Durak[] DURAK =
        {
            new Durak(V(-62, 2.5f, 13.4f), V(-50, 2.2f, 13.2f), V(-36, 2.9f, 5), V(-20, 2.7f, 4.6f), new Vector2(-45, 16.5f), 42),      // çarşı, batı ucundan
            new Durak(V(9.5f, 2.5f, 31.5f), V(14.5f, 2.2f, 33), V(28, 1.7f, 36), V(28, 1.7f, 36), new Vector2(16, 44), 44),                     // park ve çeşme
            new Durak(V(17.6f, 2.6f, 122.2f), V(22, 2.4f, 123.4f), V(27, 1.4f, 148), V(31, 1.4f, 160), new Vector2(17, 118), 46),              // iskele, akşam denizi
            new Durak(V(-3, 2.0f, 15.6f), V(-8, 1.9f, 14.8f), V(-14, 2.2f, 3.4f), V(-20, 2.2f, 3.4f), new Vector2(-1, 17), 42),         // çay ocağı ve bakkal
            new Durak(V(-8, 21, -88), V(4, 19, -74), V(8, 1, 20), V(14, 1, 44), new Vector2(-10, -70), 46),                      // tepeden mahalle
            new Durak(V(100, 2.4f, 14.4f), V(88, 2.2f, 14), V(80, 2.6f, 4), V(66, 2.6f, 4), new Vector2(93, 16.5f), 42),               // manav, fırın, döner
        };
        const float SURE = 11, KESME = .5f;

        static RectTransform kok; static CanvasGroup grup; static Image karart, perde; static string ozet;
        static int durak = -1; static float durakT, y0, y1, y2, y3, fov0, ayarKirli, sikisma; static bool gizledim, duraklatildi; static int acildi = -9; static Pencere mola; internal static Pencere Mola => mola;

        public static void Kur()
        {
            acik = false; perde = Panel(tuval, PET3, 0, "MenuGecisi"); Doldur(perde.rectTransform); perde.enabled = false;
            boyutDegisti += () => { if (acik && kok != null) Ciz(); };
            Olay.Dinle("oyunBasladi", _ => Topla());
            Kopru.gizlendi += Gizlendi; Kopru.GizliDinle();
            Test.Ekle("menu", a => { Ac(); if (a.Length > 1) { DuragaGit(int.Parse(a[1])); durakT = a.Length > 2 ? float.Parse(a[2], CultureInfo.InvariantCulture) : SURE * .5f; } grup.alpha = 1; });
            Test.Ekle("menusec", a => { switch (a[1]) { case "devam": Gir(false); break; case "yeni": YeniSor(); break; case "yenionay": Gir(true); break; case "ayar": Ayarlar(); break; case "nasil": Nasil(); break; case "kunye": Kunye(); break; case "anamenu": AnaMenuye(); break; case "birak": IsiBirak(); break; } });
            Test.Ekle("mola", a => Duraklat()); Test.Ekle("isdene", a => G.isAdi = a[1]); Test.Ekle("kayitsil", a => Kopru.Sil("mahalle-efsanesi:kayit"));
            Test.Ekle("gizle", a => Kopru.gizlendi?.Invoke(a.Length < 2 || a[1] != "0"));
            Test.Deger("acilis", () => acik ? 1 : 0); Test.Deger("mola", () => duraklatildi ? 1 : 0); Test.Deger("pencere", () => pencereler.Count); Test.Deger("kayitvar", () => G.KayitVar() ? 1 : 0);
        }

        /// Ana menüyü açar. İlk açılışta Oyun, sonra "Kaydet ve ana menü" çağırır.
        public static void Ac()
        {
            if (G.basladi && G.isAdi != null) Isler.Iptal(null);
            Oyun.I.GetComponent<Akis>().StopAllCoroutines();
            while (pencereler.Count > 0) pencereler[pencereler.Count - 1].Kapat();
            Bosalt(ekranKok); Bosalt(perdeKok); Hedef.Sil(); Kamera.SahneBit(); Oyuncu.ozel = null; Oyuncu.hedefYon = null;
            bool kayit = G.KayitVar(); G.basladi = false; G.Yukle(!kayit);
            ozet = kayit ? $"{G.k.gun}. gün  ·  {G.Tl(G.k.para)}  ·  {G.RUTBE[G.Rutbe(G.k.itibar)].ad}" : null;
            G.mesgul = 1; G.duraklat = 0; G.kilit = G.icerde = false; G.isAdi = null; duraklatildi = false; mola = null;   // mesgul: imleç serbest, tuşlar oyuna gitmez
            G.k.saat = 18.1f; if (!gizledim && Oyun.kam != null) fov0 = Oyun.kam.fieldOfView;
            acik = true; gizledim = true; Gosterge.Goster(false); Kokler(false); DuragaGit(durak < 0 ? 0 : durak + 1); kok = null; grup = null; Ciz();
        }
        static void Bosalt(RectTransform r) { for (int i = r.childCount - 1; i >= 0; i--) UnityEngine.Object.Destroy(r.GetChild(i).gameObject); }
        static void Kokler(bool v) { hudKok.gameObject.SetActive(v); balonKok.gameObject.SetActive(v); mesajKok.gameObject.SetActive(v); }

        /// Menüden çıkış temizliği. Oyun.Basla'dan önce; Basla başka yoldan çağrıldıysa "oyunBasladi" olayında.
        static void Topla()
        {
            acik = false; duraklatildi = false; mola = null; kok = null; grup = null; karart = null; sikisma = 0; Kokler(true);
            if (!gizledim) return; gizledim = false; if (Oyuncu.n != null) Oyuncu.n.Acik = true; if (Oyun.kam != null && fov0 > 0) Oyun.kam.fieldOfView = fov0;
        }
        static void Gir(bool yeni) => Gecis(() => { Topla(); Oyun.Basla(yeni); });
        static void AnaEylem() { if (OdaEkran.davet != null) OdaEkran.DavetGir(); else Gir(!G.KayitVar()); }
        /// Menüden mahalleye: kayıt varsa oradan, yoksa baştan.
        public static void OyunaGir() { if (acik) Gir(!G.KayitVar()); }

        // ---------------------------------------------------------------- her kare
        public static void Adim(float dt)
        {
            GecisAdim(dt);
            if (ayarKirli > 0 && (ayarKirli -= dt) <= 0) G.AyarYaz();
            if (acik) { MenuAdim(dt); return; }
            if (!G.basladi) return;
            if (duraklatildi) { if (Time.frameCount - acildi <= 1) Girdi.Bas(Tus.Geri); return; }    // açan Esc aynı karede kapatmasın
            bool bos = pencereler.Count == 0 && !Telefon.acik && !Kamera.sahnede && !Konusma.acik;
            sikisma = G.mesgul > 0 && bos && ekranKok.childCount == 0 && perdeKok.childCount == 0 ? sikisma + dt : 0;   // ekranda bir şey yokken "meşgul" takılı kaldıysa mola yine açılsın
            if (bos && G.duraklat == 0 && (G.mesgul == 0 || sikisma > 4) && Girdi.Bas(Tus.Geri)) Duraklat();
        }

        static void MenuAdim(float dt)
        {
            if (kok == null) return; grup.alpha = Mathf.MoveTowards(grup.alpha, 1, dt * 2.4f);
            if (Oyuncu.n != null && Oyuncu.n.Acik) Oyuncu.n.Acik = false;
            durakT += dt; if (durakT >= SURE) DuragaGit(durak + 1);
            float a = Mathf.Clamp01(Mathf.Max(1 - durakT / KESME, 1 - (SURE - durakT) / KESME)); karart.color = Sf(PET3, a); karart.enabled = a > .004f;
            if (!Test.kamera && Oyun.kam != null)
            {
                var d = DURAK[durak]; float u = durakT / SURE; Vector3 p = Vector3.Lerp(d.a, d.b, u), h = Vector3.Lerp(d.ba, d.bb, u); p.y += Mathf.Lerp(y0, y1, u); h.y += Mathf.Lerp(y2, y3, u);
                Oyun.kam.transform.SetPositionAndRotation(p, Quaternion.LookRotation(h - p) * Quaternion.Euler(0, dikey ? 0 : -8, 0));   // yatayda konu sağda kalsın: solda tabela var
                Oyun.kam.fieldOfView = dikey ? d.fov * 1.3f : d.fov;
            }
            if (pencereler.Count == 0 && gecisT < 0 && Girdi.Bas(Tus.Onay)) AnaEylem();
        }
        static void DuragaGit(int i)
        {
            durak = i % DURAK.Length; durakT = 0; var d = DURAK[durak];
            y0 = Yer0(d.a); y1 = Yer0(d.b); y2 = Yer0(d.ba); y3 = Yer0(d.bb); Oyuncu.Isinla(d.oyuncu.x, d.oyuncu.y, 0); if (Oyuncu.n != null) Oyuncu.n.Acik = false;
        }
        static float Yer0(Vector3 v) => Mathf.Max(0, Harita.Yuk(v.x, v.z));

        // ---- ekran geçişi: kendi karartması (Oyun.Basla coroutine'leri durdurduğu için Arayuz.Perde kullanılamaz)
        static float gecisT = -1; static Action gecisIs; const float KAPA = .3f, ACIL = .55f;
        static void Gecis(Action fn) { if (gecisT >= 0 && gecisIs != null) return; gecisIs = fn; gecisT = 0; perde.enabled = true; perde.raycastTarget = true; perde.transform.SetAsLastSibling(); }
        static void GecisAdim(float dt)
        {
            if (gecisT < 0) return; gecisT += dt; if (gecisT >= KAPA && gecisIs != null) { var f = gecisIs; gecisIs = null; gecisT = KAPA; f(); }
            perde.color = Sf(PET3, Mathf.Clamp01(gecisT <= KAPA ? gecisT / KAPA : 1 - (gecisT - KAPA) / ACIL));
            if (gecisT >= KAPA + ACIL) { gecisT = -1; perde.enabled = false; perde.raycastTarget = false; }
        }

        // ---------------------------------------------------------------- ana menü çizimi
        static void Ciz()
        {
            float a0 = grup != null ? grup.alpha : 0; if (kok != null) UnityEngine.Object.Destroy(kok.gameObject); if (karart != null) UnityEngine.Object.Destroy(karart.gameObject);
            kok = Kutu(ekranKok, "AnaMenu"); kok.SetAsFirstSibling(); Doldur(kok); grup = kok.gameObject.AddComponent<CanvasGroup>(); grup.alpha = a0;
            karart = Panel(ekranKok, PET3, 0, "SahneGecisi"); karart.transform.SetAsFirstSibling(); Doldur(karart.rectTransform, -300, -300, -300, -300);
            bool kayit = ozet != null, izgara = dikey || kisa || boyut.y < 600; Vector2 b = boyut;
            float sol = dikey ? 24 : kisa ? 22 : Mathf.Clamp(b.x * .075f, 40, 130), ten = dikey ? Mathf.Min(b.x - 48, 460) : kisa ? 300 : Mathf.Clamp(b.x * .35f, 360, 460), tboy = ten * .54f;
            float en = dikey ? Mathf.Min(b.x - 48, 460) : 340, ana = kisa ? 50 : 58, fis = kayit ? 26 : 0, ky = kisa ? 44 : 48; int adet = kayit ? 5 : 4;
            float dboy = ana + fis + (izgara ? (adet + 1) / 2 : adet) * (ky + 8), bosluk = kisa ? 14 : 28, ust = dikey ? Mathf.Max(40, b.y * .075f) : kisa ? 14 : Mathf.Max(26, (b.y - tboy - bosluk - dboy) * .5f);
            // direk: tabelayı da düğmeleri de taşır
            var di = Panel(kok, H(0x2c5f7c), 0, "Direk"); Yer(di.rectTransform, 0, 1, sol + ten * .075f, kisa ? 60 : 40 - ust, 12, b.y + 300); var dk = Panel(di.transform, H(0x1d4a63), 0, "Kenar"); dk.rectTransform.anchorMin = new Vector2(1, 0); dk.rectTransform.anchorMax = Vector2.one; dk.rectTransform.pivot = new Vector2(1, .5f); dk.rectTransform.sizeDelta = new Vector2(4, 0); dk.rectTransform.anchoredPosition = Vector2.zero;
            Tabela(kok, sol, ust, ten);
            var d = Kutu(kok, "Dugmeler"); if (dikey) Yer(d, 0, 0, sol, 26, en, dboy); else Yer(d, 0, 1, sol, -(ust + tboy + bosluk), en, dboy); Dikey(d, 8);
            var ak = Kutu(d, "Ana"); Olcu(ak, en, ana + fis);
            if (kayit) { var f = Panel(ak, KAGIT, 5, "Fis"); Yer(f.rectTransform, 0, 0, 12, 0, en - 24, 46); var t = Metin(f.transform, ozet, 15, MUR, kalin, TextAnchor.LowerLeft); Doldur(t.rectTransform, 12, 0, 6, 5); }
            var ab = Dugme(ak, OdaEkran.davet != null ? "Arkadaşına katıl" : kayit ? "Devam et" : "Oyuna başla", AnaEylem, Dt.Ana, Ikon.oyna, null, 21); Yer((RectTransform)ab.transform, 0, 1, 0, 0, en, ana);
            var l = new List<(string ad, string ik, Action fn)>(); l.Add((izgara ? "Arkadaşlar" : "Arkadaşlarla oyna", Ikon.kisi, OdaEkran.Ac)); if (kayit) l.Add(("Yeni oyun", Ikon.tekrar, YeniSor)); l.Add(("Ayarlar", Ikon.ayar, Ayarlar)); l.Add(("Nasıl oynanır", Ikon.bilgi, Nasil)); l.Add(("Künye", Ikon.defter, Kunye));
            RectTransform s = null;
            for (int i = 0; i < l.Count; i++)
            {
                if (izgara && i % 2 == 0) { s = Kutu(d, "Sira"); Yatay(s, 8); Olcu(s, en, ky); }
                var x = Dugme(izgara ? s : d, l[i].ad, l[i].fn, Dt.Normal, l[i].ik, null, 17); Olcu(x, izgara && !(i == l.Count - 1 && i % 2 == 0) ? (en - 8) * .5f : en, ky);
            }
            if (Kopru.TamEkranVar()) { var f = Dugme(kok, null, Kopru.TamEkran, Dt.Normal, Ikon.buyut, null, 20); Yer((RectTransform)f.transform, 1, 1, -18, -18, 48, 48); }
        }

        // ---- emaye tabela (yükleme sayfasındaki çizimle aynı ölçüler: 600 × 324 birim)
        static RectTransform Koy(Graphic g, float x, float y, float en, float boy, float s) => Yer(g.rectTransform, 0, 1, x * s, -y * s, en * s, boy * s);
        static void Levha(Transform k, float x, float y, float en, float boy, float yari, float pay, float cizgi, float s)
        {
            Koy(Panel(k, H(0x06161f), yari * s, "Golge"), x + 2, y + 7, en, boy, s); Koy(Panel(k, PET2, yari * s, "Levha"), x, y, en, boy, s);
            Koy(Panel(k, KREM, (yari - 3) * s, "Cizgi"), x + pay, y + pay, en - 2 * pay, boy - 2 * pay, s); pay += cizgi; Koy(Panel(k, PET2, (yari - 5) * s, "Ic"), x + pay, y + pay, en - 2 * pay, boy - 2 * pay, s);
        }
        static Text Yazi(Transform k, string m, float boy, Color32 renk, Font f, float x, float orta, float en, float s, TextAnchor h)
        { var t = Metin(k, m, Mathf.RoundToInt(boy * s), renk, f, h); t.horizontalOverflow = HorizontalWrapMode.Overflow; t.verticalOverflow = VerticalWrapMode.Overflow; Koy(t, x, orta - 60, en, 120, s); return t; }
        static void Tabela(Transform ust, float x, float y, float en)
        {
            float s = en / 600; var k = Kutu(ust, "Tabela"); Yer(k, 0, 1, x, -y, en, 324 * s);
            Levha(k, 0, 0, 280, 44, 8, 4.5f, 2.6f, s); Yazi(k, "Kavaklıdere Mah.", 25, KREM, kalin, 0, 22, 280, s, TextAnchor.MiddleCenter);
            Levha(k, 0, 52, 600, 216, 13, 9, 3.6f, s);
            for (int i = 0; i < 4; i++) { var v = Panel(k, KAGIT2, 0, "Vida"); v.sprite = Daire(); v.type = Image.Type.Simple; Koy(v, i % 2 == 0 ? 18 : 572, i < 2 ? 70 : 240, 10, 10, s); }
            Golge(Yazi(k, "MAHALLE", 100.2f, KREM, baslik, 44, 106.3f, 512, s, TextAnchor.MiddleLeft), 5 * s, CAY2); Golge(Yazi(k, "EFSANESİ", 96.3f, KREM, baslik, 44, 213.1f, 512, s, TextAnchor.MiddleLeft), 5 * s, CAY2);
            var r = Kutu(k, "Serit"); r.anchorMin = r.anchorMax = new Vector2(0, 1); r.pivot = new Vector2(.5f, .5f); r.sizeDelta = new Vector2(316, 50) * s; r.anchoredPosition = new Vector2(420, -290) * s; r.localRotation = Quaternion.Euler(0, 0, 2.2f);
            var g = Panel(r, H(0x06161f), 6 * s, "Golge"); Doldur(g.rectTransform, 2 * s, 6 * s, -2 * s, -6 * s); var z = Panel(r, SARI, 6 * s, "Zemin"); Doldur(z.rectTransform);
            var t = Metin(r, "SIFIRDAN ABİ", Mathf.RoundToInt(34.0f * s), PET3, baslik, TextAnchor.MiddleCenter); t.horizontalOverflow = HorizontalWrapMode.Overflow; t.verticalOverflow = VerticalWrapMode.Overflow; Doldur(t.rectTransform);
        }

        static void YeniSor()
        {
            if (!G.KayitVar()) { Gir(true); return; }
            var p = PencereAc("Baştan başla", true, 460); Metin(p.ic, $"Kayıtlı oyunun silinir: {ozet ?? Ozet()}. Geri gelmez, veresiye de yazılmaz.", 17, MUR);
            var s = Sira(p.ic, 50); Yarim(s, "Vazgeç", () => p.Kapat(), Dt.Acik, null); Yarim(s, "Baştan başla", () => { p.Kapat(); Gir(true); }, Dt.Kirmizi, Ikon.tekrar); p.Yenile();
        }
        static string Ozet() => $"{G.k.gun}. gün, {G.Tl(G.k.para)}, {G.RUTBE[G.Rutbe(G.k.itibar)].ad}";
        static RectTransform Sira(Transform ic, float boy) { var s = Kutu(ic, "Sira"); Yatay(s, 10); Olcu(s, -1, boy); return s; }
        static Button Yarim(RectTransform s, string ad, Action fn, Dt tip, string ik) { var b = Dugme(s, ad, fn, tip, ik); Olcu(b, 120, 48, 1); return b; }

        // ---------------------------------------------------------------- mola (duraklatma) menüsü
        /// Oyunu durdurup mola menüsünü açar. Açıkken, menüdeyken ya da başka pencere/iş ekranı varken çağrılırsa bir şey yapmaz.
        public static void Duraklat()
        {
            if (acik || !G.basladi || duraklatildi || gecisT >= 0 && gecisIs != null || pencereler.Count > 0 || Telefon.acik || G.mesgul > 0 && sikisma <= 4) return;
            duraklatildi = true; acildi = Time.frameCount; G.duraklat++;
            var p = mola = PencereAc("Çay molası", true, kisa ? 560 : 420, () => { duraklatildi = false; mola = null; G.duraklat = Mathf.Max(0, G.duraklat - 1); });
            Metin(p.ic, $"{G.k.gun}. gün, saat {G.SaatYaz(G.k.saat)}  ·  {G.Tl(G.k.para)}  ·  {G.RUTBE[G.Rutbe(G.k.itibar)].ad}", 15, SOLUK, kalin);
            var ab = Dugme(p.ic, "Oyuna dön", () => p.Kapat(), Dt.Ana, Ikon.oyna, null, 19); Olcu(ab, -1, 52);
            var l = new List<(string ad, string ik, Action fn)> { ("Ayarlar", Ikon.ayar, Ayarlar), ("Nasıl oynanır", Ikon.bilgi, Nasil) };
            if (G.isAdi != null) { bool y = G.isAdi == "yaris"; l.Add((y ? "Yarışı bırak" : "İşi bırak", Ikon.kapat, IsiBirak)); }
            l.Insert(0, (Oda.Acik ? "Arkadaşlar" : "Arkadaşlarla oyna", Ikon.kisi, () => { mola?.Kapat(); OdaEkran.Ac(); }));
            l.Add(("Kaydet ve ana menü", Ikon.ev, AnaMenuye));
            RectTransform s = null; for (int i = 0; i < l.Count; i++) { if (kisa) { if (i % 2 == 0) s = Sira(p.ic, 48); Yarim(s, l[i].ad, l[i].fn, Dt.Acik, l[i].ik); } else Olcu(Dugme(p.ic, l[i].ad, l[i].fn, Dt.Acik, l[i].ik), -1, 48); }
            p.Yenile();
        }
        static void IsiBirak() { mola?.Kapat(); Isler.Iptal("Kendin bıraktın. Mahalle bunu da konuşur."); }
        static void AnaMenuye()
        {
            while (pencereler.Count > 0) pencereler[pencereler.Count - 1].Kapat(); if (G.isAdi != null) Isler.Iptal(null);
            G.Kaydet(); Oda.Ayril(); Gecis(Ac);
        }
        static void Gizlendi(bool g)
        {
            if (ayarKirli > 0) { ayarKirli = 0; G.AyarYaz(); }
            if (!g || !G.basladi) return; G.Kaydet(); if (G.mesgul == 0) Duraklat();   // sekme değişti: kaydet, dönünce oyuncu kendi başlatsın
        }

        // ---------------------------------------------------------------- ayarlar (telefon uygulaması da kullanabilir)
        static readonly string[] KALITE = { "Otomatik", "Hızlı", "Orta", "Güzel" };
        static void Ayarlar() { var p = PencereAc("Ayarlar", true, 560); AyarlarKur(p.ic); p.Yenile(); }
        /// Ses, müzik, bakış hızı ve kalite satırlarını verilen dikey kutuya kurar; değişiklik anında uygulanır, yarım saniye sonra yazılır.
        public static void AyarlarKur(Transform ic)
        {
            AyarSurgu(ic, Ikon.ses, "Ses", 0, 1, G.ayar.ses, v => { G.ayar.ses = v; Ses.Duzey(); }, v => Mathf.RoundToInt(v * 100).ToString());
            AyarSurgu(ic, Ikon.muzik, "Müzik", 0, 1, G.ayar.muzik, v => { G.ayar.muzik = v; Ses.Duzey(); }, v => Mathf.RoundToInt(v * 100).ToString());
            AyarSurgu(ic, Ikon.kamera, "Bakış hızı", .3f, 2.5f, G.ayar.hassas, v => G.ayar.hassas = v, v => v.ToString("0.0", CultureInfo.InvariantCulture).Replace('.', ',') + "×");
            Metin(ic, "Görüntü", 17, MUR, kalin); var s = Kutu(ic, "Kalite"); Yatay(s, dikey ? 6 : 10); Olcu(s, -1, 46); var d = new Button[4]; Text not = null;
            Action boya = () =>
            {
                for (int i = 0; i < 4; i++) { bool v = G.ayar.kalite == i - 1; d[i].image.color = v ? PET : KAGIT2; foreach (var t in d[i].GetComponentsInChildren<Text>()) t.color = v ? KREM : MUR; }
                not.text = G.ayar.kalite < 0 ? "Cihaz yetişemezse ayrıntıyı kendi kısar. Şu an: " + KALITE[Kalite.duzey + 1].ToLower(new CultureInfo("tr-TR")) + "." : G.ayar.kalite == 0 ? "Eski telefonlar için: az ayrıntı, akıcı oyun." : G.ayar.kalite == 1 ? "Dengeli: kısa gölge, biraz düşük çözünürlük." : "Her şey açık. Güçlü cihaz ister, pili de yer.";
            };
            for (int i = 0; i < 4; i++) { int n = i - 1; d[i] = Dugme(s, KALITE[i], () => { G.ayar.kalite = n; ayarKirli = .1f; Kalite.Uygula(); boya(); }, Dt.Acik, null, null, dikey ? 15 : 16); Olcu(d[i], i == 0 ? 90 : 56, 46, 1); }
            not = Metin(ic, "", 15, SOLUK); boya();
        }
        static void AyarSurgu(Transform ic, string ik, string ad, float az, float cok, float deger, Action<float> fn, Func<float, string> yaz)
        {
            var s = Sira(ic, 46); Olcu(Simge(s, ik, 20, PET), 26, 40); Olcu(Metin(s, ad, 17, MUR, kalin, TextAnchor.MiddleLeft), dikey ? 78 : 104, 40); Text d = null;
            DolguInce(Surgu(s, -1, az, cok, deger, v => { fn(v); ayarKirli = .5f; if (d != null) d.text = yaz(v); })); d = Metin(s, yaz(deger), 16, SOLUK, kalin, TextAnchor.MiddleRight); Olcu(d, 44, 40);
        }

        /// Sürgünün dolgusu ince çubuk boyunda kalsın (Slider, dolguyu ebeveyninin bütün boyuna yayar).
        static void DolguInce(Slider s)
        {
            var d = s.fillRect; if (d == null) return; var u = (RectTransform)d.parent;
            if (u == s.transform) { u = Kutu(s.transform, "DoluAlan"); u.SetSiblingIndex(d.GetSiblingIndex()); d.SetParent(u, false); u.offsetMin = u.offsetMax = Vector2.zero; }
            u.anchorMin = new Vector2(0, .5f); u.anchorMax = new Vector2(1, .5f); u.offsetMin = new Vector2(u.offsetMin.x, -4); u.offsetMax = new Vector2(u.offsetMax.x, 4); d.offsetMin = d.offsetMax = Vector2.zero;
        }

        // ---------------------------------------------------------------- nasıl oynanır
        static void Nasil()
        {
            var p = PencereAc("Nasıl oynanır", true, dikey ? 460 : 800); bool tel = Girdi.aygit == Aygit.Dokunma, kum = Girdi.aygit == Aygit.Kumanda;
            Metin(p.ic, "Mahallede dolan, iş yap, motorun taksitini öde, adını duyur. Karnını, suyunu ve uykunu ihmal etme.", 16, SOLUK);
            RectTransform a, b; if (dikey) a = b = (RectTransform)p.ic; else { var k = Kutu(p.ic, "Kolonlar"); Yatay(k, 26, 0, 0, TextAnchor.UpperLeft); a = Kolon(k); b = Kolon(k); }
            if (tel)
            {
                Baslik(a, "Yürürken"); Tuslar(a, "Sol yarı", "Parmağını koy, sürükle: yürü"); Tuslar(a, "Sağ yarı", "Sürükle: etrafa bak"); Tuslar(a, Ikon.kos, "Koş", true); Tuslar(a, Ikon.zipla, "Zıpla", true); Tuslar(a, Ikon.el, "Konuş, gir, işe başla", true); Tuslar(a, Ikon.motor, "Motora, arabaya bin, in", true); Tuslar(a, Ikon.yumruk, "Yumruk at, istediğine sataş", true); if (Silah.Var) Tuslar(a, Ikon.nisan + "|" + Ikon.hedefNokta, "Silahı çek, nişan al", true);
                Baslik(b, "Motorda ve Tofaş'ta"); Tuslar(b, "Sol yarı", "Sağa sola çek: yön ver"); Tuslar(b, Ikon.gaz + "|" + Ikon.fren, "Gaz, fren", true); Tuslar(b, Ikon.teker, "Ön tekeri kaldır", true); Tuslar(b, Ikon.drift, "Arkayı kaydır, el freni", true); Tuslar(b, Ikon.radyo, "Radyoyu aç, istasyon değiştir", true);
                Baslik(b, "Her zaman"); Tuslar(b, Ikon.tel, "Telefon: harita, borç, garaj", true); Tuslar(b, Ikon.dur, "Çay molası", true); if (Oda.Acik) Tuslar(b, Ikon.sohbet, "Arkadaşlara laf at", true);
            }
            else if (kum)
            {
                Baslik(a, "Yürürken"); Tuslar(a, "Sol çubuk", "Yürü"); Tuslar(a, "Sağ çubuk", "Etrafa bak"); Tuslar(a, "RT", "Koş"); Tuslar(a, "LB", "Zıpla"); Tuslar(a, "A", "Konuş, gir, işe başla"); Tuslar(a, "Y", "Motora, arabaya bin, in"); Tuslar(a, "X|B", "Yumruk at, kaçın"); if (Silah.Var) { Tuslar(a, "Sağ", "Silahı çek, değiştir"); Tuslar(a, "LT|RT", "Nişan al, ateş et"); }
                Baslik(b, "Motorda ve Tofaş'ta"); Tuslar(b, "RT|LT", "Gaz, fren"); Tuslar(b, "Sol çubuk", "Yön ver"); Tuslar(b, "RB", "Ön tekeri kaldır"); Tuslar(b, "LB", "Arkayı kaydır, el freni"); Tuslar(b, "B", "Korna"); Tuslar(b, "Sol", "Radyo");
                Baslik(b, "Her zaman"); Tuslar(b, "Select", "Telefon"); Tuslar(b, "Start", "Çay molası"); if (Oda.Acik) Tuslar(b, "Aşağı", "Arkadaşlara laf at"); Metin(p.ic, "PlayStation'da A çarpı, B yuvarlak, X kare, Y üçgen; LB/RB L1/R1, LT/RT L2/R2.", 15, SOLUK);
            }
            else
            {
                Baslik(a, "Yürürken"); Tuslar(a, "W|A|S|D", "Yürü"); Tuslar(a, "Fare", "Etrafa bak"); Tuslar(a, "Shift", "Koş"); Tuslar(a, "Boşluk", "Zıpla"); Tuslar(a, "E", "Konuş, gir, işe başla"); Tuslar(a, "F", "Motora, arabaya bin, in"); Tuslar(a, "J|K", "Yumruk at, kaçın"); if (Silah.Var) { Tuslar(a, "G|1-5", "Silahı çek, seç"); Tuslar(a, "Sağ tık|Sol tık", "Nişan al, ateş et"); }
                Baslik(b, "Motorda ve Tofaş'ta"); Tuslar(b, "W|S", "Gaz, fren"); Tuslar(b, "A|D", "Yön ver"); Tuslar(b, "Shift", "Ön tekeri kaldır"); Tuslar(b, "Boşluk", "Arkayı kaydır, el freni"); Tuslar(b, "H|B", "Korna, radyo");
                Baslik(b, "Her zaman"); Tuslar(b, "T|M", "Telefon, harita"); Tuslar(b, "V|Esc", "Kamera, çay molası"); if (Oda.Acik) Tuslar(b, "C", "Arkadaşlara laf at");
            }
            p.Yenile();
        }
        static RectTransform Kolon(Transform k) { var r = Kutu(k, "Kolon"); Dikey(r, 6); Olcu(r, 100, -1, 1); return r; }
        static void Baslik(Transform k, string s) { var t = Metin(k, s, 18, PET, kalin, TextAnchor.LowerLeft); Olcu(t, -1, 30); }
        static void Tuslar(Transform ic, string t, string ne, bool simge = false)
        {
            var s = Kutu(ic, "Tus"); Yatay(s, 12); Olcu(s, -1, 36); var k = Kutu(s, "Kapaklar"); Yatay(k, 4); Olcu(k, 124, 34, 0);
            foreach (var x in t.Split('|')) { var p = Panel(k, KAGIT2, 5, "Kapak"); Olcu(p, simge ? 36 : Mathf.Max(28, 14 + x.Length * 9), 30); var m = simge ? Simge(p.transform, x, 18, PET) : Metin(p.transform, x, 15, MUR, kalin, TextAnchor.MiddleCenter); Doldur(m.rectTransform); }
            Olcu(Kutu(k, "Bosluk"), 0, 1, 1); Olcu(Metin(s, ne, 16, MUR, govde, TextAnchor.MiddleLeft), 80, 34, 1);
        }

        static void Kunye()
        {
            var p = PencereAc("Künye", true, 560);
            Metin(p.ic, "Mahalle Efsanesi: Sıfırdan Abi", 19, PET, kalin);
            Metin(p.ic, "Bütün modeller, dokular ve sesler kodla üretildi. Mahalle, kişiler ve olaylar hayal ürünü; tanıdık geliyorsa her mahallede bir tane vardır.", 16, MUR);
            Metin(p.ic, "Yazı tipleri", 16, PET, kalin); Metin(p.ic, "Bungee, © 2023 The Bungee Project Authors\nBarlow, © 2017 The Barlow Project Authors\nSIL Open Font License 1.1", 15, SOLUK);
            Metin(p.ic, "Simgeler", 16, PET, kalin); Metin(p.ic, "Lucide, © Lucide Contributors, ISC lisansı\nBir bölümü Feather'dan, © Cole Bemis, MIT lisansı", 15, SOLUK);
            Metin(p.ic, "Motor", 16, PET, kalin); Metin(p.ic, "Unity 6 ile yapıldı.", 15, SOLUK); Metin(p.ic, "Çevrim içi oda", 16, PET, kalin); Metin(p.ic, "Paketler herkese açık MQTT sunucularından geçer: EMQX, HiveMQ, Mosquitto, Eclipse. Yalnızca takma adın, görünüşün ve oyundaki yerin gider.", 15, SOLUK); p.Yenile();
        }
    }
}
