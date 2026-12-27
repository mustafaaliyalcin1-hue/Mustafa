using System.Collections.Generic;
using System.Globalization;
using UnityEngine;

namespace Mahalle
{
    /// Deneme: odadaki sahte arkadaşlar. Gerçek paketlerin aynısını yollar; yayında kimse çağırmaz.
    public static class OdaTest
    {
        sealed class Sahte { public string id, ad, y; public int k, mod, bit, n, poz, tip; public float x, z, yon, v, don, mx, mz, yarisV; public int[] w; public string e; public double eSon; public float s; public int ustRenk; }
        static readonly List<Sahte> l = new List<Sahte>(); static float t; static double saat;
        static Sahte Bul(string id) => l.Find(q => q.id == id); static float F(string s) => float.Parse(s, CultureInfo.InvariantCulture);
        public static void Kur()
        {
            Test.Ekle("odagir", a => { if (string.IsNullOrEmpty(G.ayar.ad)) G.ayar.ad = "Deneme"; Oda.Gir("ABCDEFGH"); }); Test.Ekle("odacik", a => Oda.Ayril()); Test.Ekle("odaac", a => OdaEkran.Ac()); Test.Ekle("adsil", a => G.ayar.ad = "");
            // dost ekle <id> <ad> <renk> · yer <id> <mod> <ileri> <sağ> <yön farkı> <hız> <dönüş> (oyuncuya göre) · bin <id> [kime] · olay <id> <tür> <sayı> [yazı] · bit <id> <n> · poz <id> <n> · yaris <id> <hız> · sil <id>
            Test.Ekle("dost", a =>
            {
                if (a[1] == "ekle") { l.Add(new Sahte { id = a[2], ad = a[3], k = int.Parse(a[4]), x = Oyuncu.x, z = Oyuncu.z }); return; } var q = Bul(a[2]); if (q == null) { Debug.LogError("[test] böyle dost yok " + a[2]); return; }
                switch (a[1])
                {
                    case "yer": { float s = Mathf.Sin(Oyuncu.yon), c = Mathf.Cos(Oyuncu.yon), il = F(a[4]), sa = F(a[5]); q.mod = int.Parse(a[3]); q.x = Oyuncu.x + s * il + c * sa; q.z = Oyuncu.z + c * il - s * sa; q.yon = Oyuncu.yon + F(a[6]); q.v = F(a[7]); q.don = a.Length > 8 ? F(a[8]) : 0; q.mx = q.x + 1.3f; q.mz = q.z; q.y = null; break; }
                    case "bin": q.mod = 3; q.y = a.Length > 3 ? a[3] : Oda.ben; break; case "bit": q.bit = int.Parse(a[3]); break; case "arac": q.tip = int.Parse(a[3]); break; case "poz": q.poz = int.Parse(a[3]) + 1; break; case "yaris": q.yarisV = F(a[3]); break;
                    case "olay": Olay(q, a[3], int.Parse(a[4]), a.Length > 5 ? a[5] : null); break; case "sil": Kopru_(string.Concat("g|", q.id, "|1")); l.Remove(q); break; case "kop": Kopru_(string.Concat("g|", q.id, "|0")); l.Remove(q); break;
                }
            });
            Test.Ekle("odakur", a => OdaEkran.Kurdur()); Test.Ekle("odadavet", a => Kopru.YaziAc("davet", Oda.kod)); Test.Ekle("odadavetgir", a => OdaEkran.DavetGir()); Test.Ekle("odaoyuna", a => { OdaEkran.Kapat(); Acilis.OyunaGir(); }); Test.Ekle("odavarim", a => OdaYaris.Kabul());
            Test.Ekle("odasoz", a => Birlikte.Soyle(int.Parse(a[1]))); Test.Ekle("odaver", a => Birlikte.ParaVer(a[1] == "?" ? Oda.kisiler[0] : Oda.Al(a[1]), int.Parse(a[2]))); Test.Ekle("odabin", a => Birlikte.Bin(Oda.Al(a[1]))); Test.Ekle("odain", a => Birlikte.In(null)); Test.Ekle("odayaris", a => OdaYaris.Cagir(a[1])); Test.Ekle("odagit", a => Birlikte.Git(Oda.Al(a[1])));
            Test.Deger("oda_hal", () => (int)Oda.hal); Test.Deger("oda_kisi", () => Oda.kisiler.Count); Test.Deger("oda_renk", () => Oda.renkNo); Test.Deger("sirt", () => Oyuncu.sirt != null ? 1 : 0); Test.Deger("yolcu", () => Motor.YolcuVar ? 1 : 0);
            Test.Deger("dost_x", () => Oda.kisiler.Count > 0 ? Oda.kisiler[0].x : 0); Test.Deger("dost_z", () => Oda.kisiler.Count > 0 ? Oda.kisiler[0].z : 0); Test.Deger("dost_u", () => Oda.kisiler.Count > 0 ? Oda.kisiler[0].Uzak : -1); Test.Deger("dost_mod", () => Oda.kisiler.Count > 0 ? (int)Oda.kisiler[0].mod : -1); Test.Deger("dost_v", () => Oda.kisiler.Count > 0 ? Oda.kisiler[0].Hiz : -1); Test.Deger("yaris_kisi", () => OdaYaris.Kisi);
        }
#if UNITY_WEBGL && !UNITY_EDITOR
        static void Kopru_(string s) { } static void Olay(Sahte q, string t, int x, string s) { }
        public static void Adim(float dt) { }
#else
        static void Kopru_(string s) => Kopru.odaKuyruk.Enqueue(s);
        static void Olay(Sahte q, string tur, int x, string s) { q.e = $"[{{\"n\":{++q.n},\"t\":\"{tur}\",\"h\":\"\",\"x\":{x}{(s != null ? ",\"s\":\"" + s + "\"" : "")}}}]"; q.eSon = saat + 2; }
        public static void Adim(float dt)
        {
            if (l.Count == 0 || !Oda.Acik) return; saat += Time.deltaTime; foreach (var q in l) { float d = Time.deltaTime; q.yon += q.don * d; q.x += Mathf.Sin(q.yon) * q.v * d; q.z += Mathf.Cos(q.yon) * q.v * d; } if ((t -= Time.deltaTime) > 0) return; t = .1f; var ben = string.IsNullOrEmpty(Kopru.sonDurum) ? null : JsonUtility.FromJson<OdaHizli>(Kopru.sonDurum); int R(float v, float k) => Mathf.RoundToInt(v * k);
            foreach (var q in l)
            {
                if (ben?.e != null) foreach (var e in ben.e)
                {
                    if (e.t == "yaris" && q.yarisV > 0 && (q.w == null || q.w[0] != e.x)) q.w = new[] { e.x, 1, 0, 0 }; if (e.t == "yarisbas" && q.w != null && q.w[0] == e.x && q.w[1] == 1) { q.w[1] = 2; q.s = -q.yarisV * 6; }
                    if (e.t == "ebecagri" && q.yarisV > 0) Olay(q, "ebevar", e.x, null); if (e.t == "para" && e.h == q.id) Olay(q, q.yarisV < 0 ? "parayok" : "paraok", e.n, null);
                }
                if (q.w != null && q.w[1] == 2) { q.s += q.yarisV * .1f; q.w[2] = R(Mathf.Max(0, q.s), 10); var tr = Yaris.tur; if (tr != null) { q.mod = 1; var p = tr.Nokta(Mathf.Max(1, q.s), out _); q.x = p.x; q.z = p.y; q.yon = tr.Aci(Mathf.Max(1, q.s)); q.v = q.s > 0 ? q.yarisV : 0; if (q.s >= tr.bitis) { q.w[1] = 3; q.w[3] = R(tr.bitis / q.yarisV, 100); q.v = 0; } } }
                bool mo = q.mod == 1; float y = Harita.Zemin(q.x, q.z); int[] pp = { (int)(saat * 1000), q.mod, R(q.x, 100), R(y, 100), R(q.z, 100), R(q.yon, 1000), R(Mathf.Sin(q.yon) * q.v, 100), R(Mathf.Cos(q.yon) * q.v, 100), R(q.don, 60), 0, R(mo ? Mathf.Atan(q.v * q.don / 9.8f) : 0, 1000), q.bit | Arkadas.MOTORVAR, q.poz, 0, 0, R(q.mx, 100), R(q.mz, 100), 0 };
                string m = $"{{\"o\":{{\"p\":[{string.Join(",", pp)}]{(q.y != null ? ",\"y\":\"" + q.y + "\"" : "")}{(q.w != null ? ",\"w\":[" + string.Join(",", q.w) + "]" : "")}{(q.e != null && saat < q.eSon ? ",\"e\":" + q.e : "")}}},\"b\":{{\"ad\":\"{q.ad}\",\"st\":\"{(q.k % 2 == 0 ? "dik" : "kivircik")}\",\"k\":{q.k},\"r\":{q.k % 3},\"g\":[{0x20140e},{q.k % 4},0,{0x8e2f2b}],\"m\":[1,{0x2255aa + q.k * 0x331100},{q.k % 4},1,1,1,{q.k % 4},0,{q.tip}]}}}}"; Kopru_("m|" + q.id + "|" + m);
            }
        }
#endif
    }
}
