using System.Collections.Generic;
using System.Text;
using UnityEngine;

namespace Mahalle
{
    /// Odada ebelemece: iki dakika, ebe dokunduğunu ebe yapar. Dokunmaya o anki ebenin oyunu karar verir, herkes kendi ebelik süresini tutar; en az ebe kalan kazanır.
    public static class OdaEbe
    {
        const float BEKLE = 14, SURE = 120, ALAN = 48, DOKUN = 1.35f; const int YOK = 0, HAZIR = 1, OYUN = 2, SON = 3;
        sealed class Oyn { public string id, ad; public Arkadas a; public Color32 renk; public float sn; public bool kesin, gitti; }   // a null: ben · kesin: süresini kendi bildirdi
        static readonly List<Oyn> l = new List<Oyn>(); static readonly List<string> var = new List<string>(); static readonly HashSet<string> olmaz = new HashSet<string>(); static int no, hal, sira, cagriNo; static string ebe; static bool ben_kurdu, disari; static float bekle, sn, donuk, cx, cz, izT, sonT; static Pencere cagri, sonuc; static System.Action kabul; static GorevYazi yazi; static Nesne ok; static string iz;
        public static bool Aktif => hal == OYUN; static bool Ben => ebe == Oda.ben;
        /// Ebe biraz hızlı koşar, yeni ebe önce sayar.
        public static float Hiz => hal != OYUN ? 1 : donuk > 0 ? 0 : Ben ? 1.16f : 1;

        public static void Kur()
        {
            var y = new Yapi { kemik = 0 }; y.Silindir(0, .3f, 0, .07f, .07f, .3f, 10, 0xd8432f); y.Silindir(0, .06f, 0, .02f, .2f, .22f, 12, 0xd8432f, new Ay { ust = 0xff8a6a }); ok = new Nesne("EbeOk", y.Ag("EbeOk", 1)) { Acik = false }; ok.parla = .35f;
            Oda.geldi += Geldi; Oda.gitti += a => { foreach (var k in l) if (k.a == a) k.gitti = true; }; Olay.Dinle("odaBitti", () => { if (hal == HAZIR) hal = YOK; else if (hal == OYUN) Bit(); }); Olay.Dinle("oyunBasladi", () => { hal = YOK; l.Clear(); cagri = sonuc = null; ok.Acik = false; }); Olay.Dinle("isIptalOldu", o => { if (o as string == "ebe") { hal = YOK; Temizle(); } });
            Test.Ekle("odaebe", a => { if (a.Length > 1 && a[1] == "varim") kabul?.Invoke(); else if (a.Length > 1 && a[1] == "bitir") sn = .1f; else Cagir(); }); Test.Deger("ebe", () => hal); Test.Deger("ebeben", () => hal == OYUN && Ben ? 1 : 0); Test.Deger("ebekisi", () => l.Count); Test.Deger("ebesn", () => { foreach (var k in l) if (k.a == null) return k.sn; return -1; });
        }
        static int Gelen() { int n = 0; foreach (var a in Oda.kisiler) if (a.tanindi && !a.uzak) n++; return n; }
        /// Ebelemece kurulamıyorsa nedeni, yoksa null.
        public static string Engel => !Oda.Acik || Gelen() == 0 ? "Önce arkadaşın gelsin" : G.icerde ? "Önce dışarı çık" : Garaj.Deneme ? "Deneme turundasın" : G.isAdi != null ? "İşin var" : G.k.zabita.yildiz > 0 ? "Zabıta peşinde" : Kavga.aktif ? "Kavgadasın" : hal != YOK || OdaYaris.Bekliyor ? "Oyun zaten kuruluyor" : null;
        public static void Cagir() { var e = Engel; if (e != null) { Arayuz.KisaMesaj(e, 2); return; } no = Random.Range(1, 1 << 29); hal = HAZIR; ben_kurdu = true; bekle = BEKLE; olmaz.Clear(); var.Clear(); Oda.Yolla("ebecagri", null, no); Arayuz.KisaMesaj("Ebelemece çağrısı gitti"); Ses.Cal("sec"); }

        static void Geldi(Arkadas a, OdaOlay o)
        {
            switch (o.t)
            {
                case "ebecagri":
                    {
                        bool ok_ = G.basladi && G.OyuncuOzgur && !Garaj.Deneme && G.isAdi == null && hal == YOK && !OdaYaris.Bekliyor && !Kavga.aktif && G.k.zabita.yildiz == 0 && !G.icerde; if (!ok_) { Oda.Yolla("eberet", a.id, o.x); if (G.basladi) Arayuz.KisaMesaj(a.ad + " ebelemeceye çağırdı, müsait değilsin."); return; }
                        cagriNo = o.x; bool cevap = false; Ses.Cal("basla", .6f); var p = cagri = Arayuz.PencereAc("Ebelemece", true, 420, () => { if (!cevap) Oda.Yolla("eberet", a.id, o.x); cagri = null; }); bekle = BEKLE - 1.5f; Arayuz.Metin(p.ic, a.ad + " ebelemeceye çağırıyor. İki dakika, yaya. En az ebe kalan kazanır, çamur atan ebe olur.", 17, Arayuz.MUR);
                        Arayuz.Dugme(p.ic, "Varım", kabul = () => { if (cevap) return; cevap = true; p.Kapat(); if (Oda.Al(a.id) == null || cagriNo != o.x) return; no = o.x; hal = HAZIR; ben_kurdu = false; bekle = BEKLE + 5; Oda.Yolla("ebevar", a.id, no); }, Dt.Ana, Ikon.kos); Arayuz.Dugme(p.ic, "Şimdi olmaz", p.Kapat, Dt.Acik); p.Yenile(); break;
                    }
                case "eberet": if (ben_kurdu && hal == HAZIR && o.x == no) { olmaz.Add(a.id); Arayuz.KisaMesaj(a.ad + " şimdi gelemiyor."); } break;
                case "ebevar": if (ben_kurdu && hal == HAZIR && o.x == no && !var.Contains(a.id)) var.Add(a.id); break;
                case "ebebas": if (!ben_kurdu && hal == HAZIR && o.x == no) Basla(o.s, a.x, a.z); break;
                case "ebe": if (hal == OYUN && o.x == no && o.s != null) { int i = o.s.IndexOf('.'); if (i > 0 && int.TryParse(o.s.Substring(0, i), out int s) && s > sira) { sira = s; Ebe(o.s.Substring(i + 1), a); } } break;
                case "ebeson": if ((hal == OYUN || hal == SON) && o.s == no.ToString()) foreach (var k in l) if (k.a == a) { k.sn = Mathf.Clamp(o.x * .01f, 0, SURE * 2); k.kesin = true; } break;
            }
        }
        static void KuranAdim()
        {
            int top = 0, cevap = 0; foreach (var a in Oda.kisiler) { if (!a.tanindi || a.uzak) continue; top++; if (var.Contains(a.id) || olmaz.Contains(a.id)) cevap++; } if (cevap < top && bekle > 0) return; var.RemoveAll(id => Oda.Al(id) == null); if (var.Count == 0) { hal = YOK; Arayuz.KisaMesaj("Kimse gelmedi. Duvarla oynanmıyor bu."); return; }
            var s = new List<string>(var) { Oda.ben }; for (int i = s.Count - 1; i > 0; i--) { int j = Random.Range(0, i + 1); (s[i], s[j]) = (s[j], s[i]); } string b = string.Join(".", s); Oda.Yolla("ebebas", null, no, b); Basla(b, Oyuncu.x, Oyuncu.z);
        }
        /// s: oyuncular (ilki ebe) · x z: kuranın yeri, oyun alanının ortası.
        static void Basla(string s, float x, float z)
        {
            var d = (s ?? "").Split('.'); int yer = System.Array.IndexOf(d, Oda.ben); if (yer < 0 || G.isAdi != null || G.icerde || Oyuncu.mod == Mod.Dusme) { hal = YOK; Arayuz.KisaMesaj("Ebelemeceye yetişemedin."); return; } Telefon.Kapat(); while (Arayuz.pencereler.Count > 0) Arayuz.pencereler[Arayuz.pencereler.Count - 1].Kapat(); if (Oyuncu.sirt != null || Birlikte.tasiyan != null) Birlikte.In(null); if (Oyuncu.mod == Mod.Motor) Oyuncu.In(true); if (!Isler.Baslat("ebe")) { hal = YOK; return; } Silah.Kaldir();
            l.Clear(); foreach (var id in d) { var a = Oda.Al(id); if (id == Oda.ben) l.Add(new Oyn { id = id, ad = "Sen", renk = Oda.RENK[Mathf.Clamp(Oda.renkNo, 0, 5)] }); else if (a != null) l.Add(new Oyn { id = id, a = a, ad = a.ad, renk = a.Renk }); }
            hal = OYUN; sn = SURE; sira = 0; cx = x; cz = z; donuk = 0; disari = false; ebe = null; iz = null; if (!ben_kurdu) { float a = yer * 6.2832f / d.Length; for (float r = yer == 0 ? 2 : 6; r > 0; r -= 1.5f) { float px = x + Mathf.Sin(a) * r, pz = z + Mathf.Cos(a) * r; if (r < 2 || Hayvanlar.Bos(px, pz, .4f)) { Oyuncu.Isinla(px, pz, a); break; } } } Ses.Cal("duduk"); Arayuz.Mesaj("Ebelemece başladı", "Ebe, dokunduğunu ebe yapar. Uzağa kaçan da ebe sayılır.", Ikon.kos, 4.5f, null); Ebe(d[0], null);
        }
        static void Ebe(string id, Arkadas kim)
        {
            ebe = id; Oyn k = l.Find(q => q.id == id); if (k == null) return; bool ben = Ben; donuk = ben ? 2.2f : 0; if (ben) { Ses.Cal("carp"); Kamera.sars = .25f; Kopru.Titret(90); Konusma.Balon(() => Oyuncu.Yer, "Bir… iki…", 1.9f); Arayuz.KisaMesaj(kim != null ? kim.ad + " seni ebeledi!" : "İlk ebe sensin!", 2); } else { Ses.Cal("sec", .7f); Arayuz.KisaMesaj(k.ad + " ebe! Kaç!", 1); }
        }
        static void Devret(string id) { sira++; Oda.Yolla("ebe", null, no, sira + "." + id); Ebe(id, null); }
        static void Temizle() { if (ok != null) ok.Acik = false; donuk = 0; if (Oyuncu.ozel == Poz.Sersem) Oyuncu.ozel = null; }
        static void Bit() { Oyn b = l.Find(k => k.a == null); hal = SON; sonT = 25; iz = null; odul = false; Temizle(); if (b != null) { b.kesin = true; if (Oda.Acik) Oda.Yolla("ebeson", null, Mathf.RoundToInt(b.sn * 100), no.ToString()); } Ses.Cal("duduk"); Isler.Bitir("ebe", 0); var p = sonuc = Arayuz.PencereAc("Ebelemece bitti", true, 440, () => sonuc = null); SonucYaz(p); }

        public static void Adim(float dt)
        {
            if (cagri != null && (bekle -= dt) <= 0) cagri.Kapat(); if (hal == YOK) return;
            if (hal == HAZIR) { bekle -= dt; if (G.isAdi != null || !Oda.Acik) { hal = YOK; Arayuz.KisaMesaj("Ebelemece düştü."); return; } if (ben_kurdu) { KuranAdim(); if (hal != HAZIR) return; } else if (bekle < 0) { hal = YOK; Arayuz.KisaMesaj("Ebelemece başlamadı."); return; } yazi.b = "Ebelemece"; yazi.a = ben_kurdu ? var.Count + 1 + " kişi hazır · " + (int)Mathf.Max(0, bekle) + " sn" : "Diğerleri bekleniyor"; Gosterge.gorev = yazi; return; }
            if (hal == SON) { if ((izT -= dt) <= 0) { izT = .4f; if (sonuc != null) SonucYaz(sonuc); } if ((sonT -= dt) <= 0) hal = YOK; if (sonuc == null && sonT < 20) hal = YOK; return; }
            sn -= dt; donuk = Mathf.Max(0, donuk - dt); if (Oyuncu.mod == Mod.Motor) { Oyuncu.In(true); Arayuz.KisaMesaj("Ebelemece yaya oynanır.", 2); } int kalan = 0; Oyn ilk = null, e = null; foreach (var k in l) { if (k.gitti || k.a != null && k.a.uzak) continue; kalan++; if (ilk == null) ilk = k; if (k.id == ebe) e = k; } if (kalan < 2 || sn <= 0) { Bit(); return; }
            if (e == null) { if (ilk.a == null) Devret(Oda.ben); }   // ebe odadan düştü: listedeki ilk kişi devralır
            else e.sn += dt; bool d = G.Uzak(cx, cz) > ALAN; if (d && !Ben) foreach (var k in l) if (k.a == null) k.sn += dt; if (d && !disari) Arayuz.KisaMesaj("Alanın dışındasın, ebe sayılıyorsun.", 2); disari = d; if (Ben) Oyuncu.ozel = donuk > 0 ? Poz.Sersem : Oyuncu.ozel == Poz.Sersem ? null : Oyuncu.ozel; else if (Oyuncu.ozel == Poz.Sersem) Oyuncu.ozel = null;
            if (Ben && donuk <= 0 && Oyuncu.mod == Mod.Yaya) { bool el = Girdi.Bas(Tus.Tokat); if (el) { Ses.Cal("iska", .5f); Oyuncu.n.parla = .1f; } Oyn y = null; float en = el ? DOKUN + .8f : DOKUN; foreach (var k in l) { if (k.a == null || k.gitti || !k.a.Ortada || k.a.uzak || Mathf.Abs(k.a.y - Oyuncu.y) > 1.8f) continue; float u = k.a.Uzak; if (u < en) { en = u; y = k; } } if (y != null) { Ses.Cal("tokat", .5f); Devret(y.id); } }
            if (hal != OYUN) return; Vector3 tepe = Ben ? Oyuncu.Yer : e?.a != null ? e.a.Ayak : default; ok.Acik = tepe != default; if (ok.Acik) { ok.Koy(tepe.x, tepe.y + 2.35f + Mathf.Sin(G.t * 5) * .08f, tepe.z, G.t * 2.4f); ok.Yaz(dt); }
            int an = Mathf.CeilToInt(sn); float benSn = 0; foreach (var k in l) if (k.a == null) benSn = k.sn; yazi.b = Ben ? "EBE SENSİN" : e != null ? "Ebe: " + e.ad : "Ebe aranıyor"; yazi.a = an / 60 + ":" + (an % 60).ToString("00") + " · ebeliğin " + (int)benSn + " sn"; Gosterge.gorev = yazi;
        }
        static void SonucYaz(Pencere p)
        {
            l.Sort((x, y) => x.gitti != y.gitti ? x.gitti ? 1 : -1 : x.sn.CompareTo(y.sn)); bool bek = false; var b = new StringBuilder(); foreach (var k in l) { if (!k.kesin && !k.gitti && sonT > 21) bek = true; b.Append(k.id).Append(k.kesin).Append(k.gitti).Append((int)(k.sn * 10)); } b.Append(bek); string s = b.ToString(); if (s == iz) return; iz = s; int yer = 1 + l.FindIndex(k => k.a == null);
            p.Bosalt(); if (!Arayuz.kisa) Arayuz.Metin(p.ic, bek ? "Süreler toplanıyor" : yer == 1 ? "En çevik sensin" : yer == l.Count ? "Ebeliğe alıştın" : yer + ". oldun", 27, Arayuz.CAY2, Arayuz.baslik); var sat = new List<Satir>(); for (int i = 0; i < l.Count; i++) { var k = l[i]; sat.Add(new Satir { ikon = i == 0 ? Ikon.kupa : Ikon.kos, ad = i + 1 + ". " + k.ad, f = k.gitti ? "ayrıldı" : (int)k.sn + " sn ebe", fRenk = k.a == null ? Arayuz.CAY2 : Arayuz.MUR }); } Arayuz.Liste(p.ic, sat); Arayuz.Dugme(p.ic, "Devam", p.Kapat, Dt.Ana); p.Yenile();
            if (!bek && !odul) { odul = true; if (yer == 1 && l.Count > 1) { Ses.Cal("alkis"); Yaris.Konfeti(Oyuncu.Yer); if (G.Soguk("dostebe") <= 0) { G.Sogut("dostebe", 12); G.Itibar(8, "Ebelemece birinciliği"); } } }
        }
        static bool odul;
    }
}
