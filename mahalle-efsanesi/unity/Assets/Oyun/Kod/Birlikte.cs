using System.Collections.Generic;
using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    /// Odadaki arkadaşlarla yapılanlar: hazır sözler, korna, harçlık gönderme, motorun arkasına binme, yanına gitme.
    public static class Birlikte
    {
        public static readonly (string yazi, string ik)[] SOZ = { ("Selam millet!", Ikon.el), ("Buraya gel", Ikon.hedef), ("Bekle, geliyorum", Ikon.kos), ("Atla arkaya, gidiyoruz", Ikon.motor), ("Yarış var mı?", Ikon.bayrak), ("Helal olsun!", Ikon.kupa), ("Taksit yaklaştı, harçlık lazım", Ikon.para), ("Çaylar benden", Ikon.cay) };
        public static readonly int[] HARCLIK = { 50, 100, 250 };   // hazır düğmeler; elle yazılan tutarın üst sınırı yok

        /// Arkasına bindiğim arkadaş; yoksa null.
        public static Arkadas tasiyan; static float kopT, hizS; static Nokta nokta; static Arkadas yakin; static string yakinYazi; static Arkadas yolcum;
        sealed class Para { public int n, miktar; public Arkadas a; public double son; } static readonly List<Para> bekleyen = new List<Para>();

        public static void Kur()
        {
            Oda.geldi += Geldi; Oda.yazildi += Tutar; Oda.gitti += a => { if (tasiyan == a) In(a.ad + " gidince arkasında kimse kalmadı, sen kaldın."); if (yolcum == a) yolcum = null; for (int i = bekleyen.Count - 1; i >= 0; i--) if (bekleyen[i].a == a) Iade(i); };
            Olay.Dinle("korna", () => { if (Oda.Acik) Oda.Yolla("korna"); }); Olay.Dinle("oyunBasladi", () => { tasiyan = null; yolcum = null; bekleyen.Clear(); });
            nokta = Kisiler.NoktaEkle(new Nokta { x = 9999, z = 9999, r = 2.3f, yazi = () => yakin != null && Oyuncu.sirt == null && G.isAdi == null ? yakinYazi : null, fn = () => { if (yakin != null) Bin(yakin); } });
        }

        // ---- Sözler
        static float sozT;
        public static void Soyle(int i)
        {
            if (i < 0 || i >= SOZ.Length || !Oda.Acik || sozT > 0) return; sozT = .8f; Oda.Yolla("soz", null, i + 1); Konusma.Balon(() => Oyuncu.Yer, SOZ[i].yazi, 3); Ses.Mirilti(Tohum(Oda.ben), .7f); if (i != 0 && i != 5) return;
            if (Oyuncu.mod == Mod.Motor) Oyuncu.SelamVer(); else if (Oyuncu.ozel == null && Oyuncu.sirt == null && G.OyuncuOzgur && G.isAdi == null && Oyuncu.mod == Mod.Yaya) { poz = i == 0 ? Poz.El : Poz.Dans; pozT = i == 0 ? 1.8f : 2.6f; Oyuncu.ozel = poz; Oyuncu.ozelAyar = default; }
        }
        static Poz poz; static float pozT; static int Tohum(string s) { int h = 17; foreach (char c in s) h = h * 31 + c; return h & 0xffff; }

        // ---- Gelen olaylar
        static void Geldi(Arkadas a, OdaOlay o)
        {
            if (!G.basladi) { if (o.t == "para") Oda.Yolla("parayok", a.id, o.n); return; }
            switch (o.t)
            {
                case "soz": { int i = o.x - 1; if (i < 0 || i >= SOZ.Length || !a.tanindi) return; if (a.Ortada && !G.icerde && a.Uzak < 26) { Konusma.Balon(() => a.Ayak, SOZ[i].yazi, 3.4f); Ses.Mirilti(Tohum(a.id), .7f); } else { Arayuz.KisaMesaj(a.ad + ": " + SOZ[i].yazi); Ses.Cal("sec"); } return; }
                case "yumruk": Kavga.DostVurdu(a, o.x == 2 ? 2 : 1); return;
                case "ates": Silah.DostAtes(a, o.x, o.s); return;
                case "mermi": Silah.DostVurdu(a, o.x); return;
                case "nakavt": Arayuz.KisaMesaj(a.ad + " yere serildi.", 1); Ses.Cal("alkis", .7f); return;
                case "korna": if (a.Ortada && !G.icerde) Ses.Cal("korna", 1, a.Ayak + Vector3.up); return;
                case "para":
                    {
                        if (o.x <= 0 || (long)G.k.para + o.x > int.MaxValue) { Oda.Yolla("parayok", a.id, o.n); return; }   // sınır yok; yalnız kasanın alabildiği en büyük sayı
                        G.Para(o.x, a.ad + " yolladı"); G.Bildir(a.ad + " " + G.Tl(o.x) + " yolladı", o.x >= 1000 ? "\"Hesabına baktın mı? Bak bir.\"" : "\"Taksite koy, çekirdeğe değil.\"", Ikon.hediye); Ses.Cal("iyi"); Oda.Yolla("paraok", a.id, o.n); return;
                    }
                case "paraok": case "parayok": for (int i = 0; i < bekleyen.Count; i++) if (bekleyen[i].n == o.x && bekleyen[i].a == a) { if (o.t == "parayok") Iade(i); else { Arayuz.KisaMesaj(a.ad + " " + G.Tl(bekleyen[i].miktar) + " aldı.", 1); bekleyen.RemoveAt(i); } return; } return;
            }
        }

        // ---- Para gönderme: hazır harçlık ya da elle yazılan tutar
        public static bool ParaVer(Arkadas a, int miktar)
        {
            if (!Oda.Acik || !G.basladi || miktar <= 0) return false; if (!Oda.kisiler.Contains(a)) { Arayuz.KisaMesaj(a.ad + " odadan çıktı, para cebinde kaldı."); return false; } if (G.k.para < miktar) { Arayuz.KisaMesaj("Cebinde o kadar yok. Gönlün zengin ama.", 2); return false; }
            G.Para(-miktar, a.ad + " hesabına"); bekleyen.Add(new Para { n = Oda.Yolla("para", a.id, miktar), miktar = miktar, a = a, son = Oda.Simdi + 9 }); Ses.Cal("para"); return true;
        }
        static System.Action<int> tutarIs;
        /// Tutarı sayfadaki yazı penceresinde sorar, yollanırsa bitti(tutar) çağrılır.
        public static void TutarSor(Arkadas a, System.Action<int> bitti) { tutarIs = n => { if (ParaVer(a, n)) bitti?.Invoke(n); }; Kopru.YaziAc("tutar", G.k.para.ToString()); }
        static void Tutar(string tur, string deger) { var f = tutarIs; tutarIs = null; if (f == null || tur != "tutar" || !G.basladi) return; f(int.TryParse(deger, out int n) ? n : int.MaxValue); }
        static void Iade(int i) { var p = bekleyen[i]; bekleyen.RemoveAt(i); if (!G.basladi) return; G.Para(p.miktar, "Geri dönen para"); Arayuz.KisaMesaj(G.Tl(p.miktar) + " geri döndü, " + p.a.ad + " alamadı."); }

        // ---- Yanına gitme
        /// Arkadaşın yanına götürülemiyorsa nedeni, yoksa null.
        public static string GitEngel(Arkadas a) => !a.Ortada ? "Evinde, kapıyı açmıyor" : G.isAdi != null ? "İşin var, önce onu bitir" : G.icerde ? "Önce evden çık" : G.k.zabita.yildiz > 0 ? "Zabıta peşindeyken olmaz" : null;
        public static void Git(Arkadas a)
        {
            var e = GitEngel(a); if (e != null) { Arayuz.KisaMesaj(e, 2); return; } if (tasiyan != null) In(null);
            Oyun.Baslat(Arayuz.Perde(a.ad + " neredeyse", YerAdi(a.x, a.z), .5f, () =>
            {
                float s = Mathf.Sin(a.yon), c = Mathf.Cos(a.yon), x = a.x + c * 1.9f - s * .6f, z = a.z - s * 1.9f - c * .6f; if (YolUzak(x, z) > 3.4f && YolUzak(a.x - c * 1.9f, a.z + s * 1.9f) < YolUzak(x, z)) { x = a.x - c * 1.9f; z = a.z + s * 1.9f; } for (int i = 0; i < 4; i++) Carp(ref x, ref z, .5f, Zemin(x, z) + .3f);
                bool mo = Oyuncu.mod == Mod.Motor; Oyuncu.Isinla(x, z, a.yon); if (mo && Motor.Var) { Motor.Getir(x, z, a.yon); Oyuncu.Bin(); }
            }));
        }

        // ---- Arkaya binme
        static bool KoltukBos(Arkadas a) { if (a.Var(Arkadas.DOLU)) return false; foreach (var b in Oda.kisiler) if (b.mod == OdaMod.Yolcu && b.binili == a.id) return false; return true; }
        public static void Bin(Arkadas a)
        {
            if (tasiyan != null || Oyuncu.mod != Mod.Yaya || G.isAdi != null || !KoltukBos(a)) return; tasiyan = a; kopT = 0; hizS = 0; if (Oyuncu.ozel != null && pozT > 0) Oyuncu.ozel = null; pozT = 0; Ses.Cal("sec"); Oyuncu.sirtAraba = Dost.Al(a)?.Araba ?? false; Arayuz.KisaMesaj(a.ad + (Oyuncu.sirtAraba ? " sürüyor. Radyoya dokunma." : " sürüyor. Sıkı tutun."));
            Oyuncu.SirtaBin(() => Dost.Al(a) is Dost d && d.Koltuk(out var p, out var q) ? (p, q) : (Oyuncu.n.t.position, Oyuncu.n.t.rotation));
        }
        /// Arkadaşın motorundan iner; neden yazılır.
        public static void In(string neden) { if (tasiyan == null) return; tasiyan = null; Oyuncu.SirttanIn(); if (neden != null) Arayuz.KisaMesaj(neden); }

        /// Oyuncu.Adim'dan önce, dünya akarken her karede.
        public static void Adim(float dt)
        {
            if (sozT > 0) sozT -= dt; if (pozT > 0) { pozT -= dt; bool bizim = Oyuncu.ozel == poz; if (pozT <= 0 || Girdi.yon.sqrMagnitude > .04f || Oyuncu.mod != Mod.Yaya || !bizim) { pozT = 0; if (bizim) Oyuncu.ozel = null; } }
            if (tasiyan != null && Oyuncu.sirt == null) tasiyan = null;   // düşme, ışınlanma, sahne indirdi
            if (!Oda.Acik) { nokta.x = 9999; yakin = null; return; } for (int i = bekleyen.Count - 1; i >= 0; i--) if (bekleyen[i].son < Oda.Simdi) Iade(i);
            if (tasiyan != null)
            {
                var a = tasiyan; hizS = Mathf.Max(hizS * (1 - dt * 3), a.Hiz); bool baska = false; foreach (var b in Oda.kisiler) if (b.mod == OdaMod.Yolcu && b.binili == a.id && string.CompareOrdinal(b.id, Oda.ben) < 0) baska = true; kopT = a.mod == OdaMod.Motor ? 0 : kopT + dt;
                if (a.mod == OdaMod.Dusme) { float s = Mathf.Sin(a.yon), c = Mathf.Cos(a.yon); tasiyan = null; Oyuncu.sirt = null; Oyuncu.Dus(s * hizS * .7f + c, c * hizS * .7f - s, "yolcu"); }
                else if (kopT > .5f) In(a.ad + " indi, sen de indin."); else if (a.Var(Arkadas.YARISTA)) In("Yarışa yolcu almıyorlar."); else if (a.Var(Arkadas.DOLU) || baska) In("Koltuk kapıldı."); else if (G.OyuncuOzgur && Girdi.Bas(Tus.Bin)) { if (a.Hiz > 5) Arayuz.KisaMesaj("Önce yavaşlasın, uçmayalım."); else In(null); }
            }
            Arkadas y = null; foreach (var b in Oda.kisiler) if (b.mod == OdaMod.Yolcu && b.binili == Oda.ben && Oyuncu.mod == Mod.Motor) { y = b; break; } if (y != yolcum) { if (y != null) { Arayuz.KisaMesaj(y.ad + (Motor.Araba ? " yanına bindi." : " arkana bindi.")); Ses.Cal("sec"); } yolcum = y; }
            Arkadas en = null; float eu = 2.6f; if (tasiyan == null && Oyuncu.mod == Mod.Yaya && !G.icerde) foreach (var b in Oda.kisiler) { if (b.mod != OdaMod.Motor || !b.Ortada || b.Hiz > 1.6f || b.Uzak > eu || !KoltukBos(b)) continue; en = b; eu = b.Uzak; }
            if (en != yakin) { yakin = en; yakinYazi = en == null ? null : (Dost.Al(en)?.Araba == true ? "Yanına bin: " : "Arkasına bin: ") + en.ad; } nokta.x = en != null ? en.x : 9999; nokta.z = en != null ? en.z : 9999;
        }
    }
}
