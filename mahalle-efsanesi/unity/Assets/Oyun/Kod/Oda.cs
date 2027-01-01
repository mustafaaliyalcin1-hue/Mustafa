using System;
using System.Collections.Generic;
using System.Text;
using UnityEngine;

namespace Mahalle
{

    // ---- Ağdan geçen paket: o anlık durum (saniyede 10), b ağır değişen bilgi (saniyede 1), u sekmesi arkada. JsonUtility okur, elle yazılır.
    [Serializable] public class OdaOlay { public int n, x; public string t, h, s; }   // n: sıra · t: tür · h: kime (boş: herkese) · x, s: veri
    [Serializable] public class OdaHizli { public int[] p, w; public string y; public OdaOlay[] e; }
    [Serializable] public class OdaYavas { public string ad, st; public int k, r; public int[] g, m; }
    [Serializable] public class OdaPaket { public OdaHizli o; public OdaYavas b; public int u; }
    public enum OdaMod { Yaya, Motor, Dusme, Yolcu, Icerde }

    /// Odadaki bir arkadaş: ağdan gelen durumu biraz geriden, yumuşatarak yürütür.
    public sealed class Arkadas
    {
        public const int T = 0, MOD = 1, X = 2, Y = 3, Z = 4, YON = 5, VX = 6, VZ = 7, DON = 8, TEKER = 9, YATIS = 10, BIT = 11, POZ = 12, PQ = 13, PY = 14, MX = 15, MZ = 16, MYON = 17, BOY = 18;   // paketteki p dizisi
        public const int TEPSI = 1, DRIFT = 2, HAVADA = 4, MOLA = 8, DOLU = 16, YARISTA = 32, SELAM = 64, YATIK = 128, MOTORVAR = 256;   // BIT alanı
        public readonly string id; public string ad = "Biri", binili; public int renkNo, rutbe, bit, poz, sonOlay, surum; public bool uzak, tanindi, yerVar; public OdaYavas b; public int[] w;   // tanindi: adı ve görünüşü geldi · surum: görünüş değiştikçe artar · w: yarış
        public OdaMod mod; public float x, y, z, yon, vx, vz, don, teker, yatis, pq, py, mx, mz, myon;
        struct An { public double t; public int[] p; }
        const int N = 20; readonly An[] a = new An[N]; int bas, say; double kay; float oyn = .03f, gec = .14f;   // kay: saat farkı + en kısa yol süresi · oyn: gecikme oynaması
        public Arkadas(string id) { this.id = id; }
        public Color32 Renk => Oda.RENK[Mathf.Clamp(renkNo, 0, Oda.RENK.Length - 1)]; public Vector3 Ayak => new Vector3(x, y, z); public bool Var(int b) => (bit & b) != 0;
        /// Mahallede ve görülebilir (evinde değil).
        public bool Ortada => tanindi && yerVar && mod != OdaMod.Icerde; public float Uzak => G.Uzak(x, z); public float Hiz => Harita.Hip(vx, vz);
        ref An Son(int i) => ref a[(bas - i + N * 2) % N];
        void Koy(double t, int[] p) { bas = (bas + 1) % N; a[bas] = new An { t = t, p = p }; if (say < N) say++; }

        public void Al(int[] p, double simdi)
        {
            if (p == null || p.Length < BOY || Math.Abs(p[X]) > 60000 || Math.Abs(p[Z]) > 60000 || Math.Abs(p[Y]) > 20000) return; double t = p[T] * .001, fark = simdi - t;
            if (say > 0) { double e = t - Son(0).t; if (e <= 0 && e > -5) return; var q = Son(0).p; if (e < 0 || Harita.Hip(p[X] - q[X], p[Z] - q[Z]) > 1400) say = 0; else if (e > .3) Koy(t - .1, q); }   // geri kalan paket · ışınlandı · uzun durgunluktan sonra yavaş kaymasın
            if (say == 0) { kay = fark; oyn = .03f; } else if (fark < kay) kay = fark; else { oyn = Mathf.Max(oyn * .985f, Mathf.Min(.4f, (float)(fark - kay))); kay += (fark - kay) * .01; }
            Koy(t, p);
        }
        static float Ara(float a, float b, float va, float vb, float u) { float u2 = u * u, u3 = u2 * u; return a * (2 * u3 - 3 * u2 + 1) + va * (u3 - 2 * u2 + u) + b * (3 * u2 - 2 * u3) + vb * (u3 - u2); }
        public void Yurut(double simdi, float dt)
        {
            if (say == 0) return; gec += (Mathf.Clamp(.11f + oyn * 1.2f, .12f, .45f) - gec) * Mathf.Min(1, dt * 2); double t = simdi - kay - gec; int i = 0; while (i < say - 1 && Son(i).t > t) i++;
            var A = Son(i); var B = i > 0 ? Son(i - 1) : A; double h = B.t - A.t; float u = h > 0 ? Mathf.Clamp01((float)((t - A.t) / h)) : 0, H = (float)h, k = .01f, on = i == 0 ? Mathf.Clamp((float)(t - A.t), 0, .3f) : 0; int[] p = A.p, q = B.p;
            x = Ara(p[X] * k, q[X] * k, p[VX] * k * H, q[VX] * k * H, u); z = Ara(p[Z] * k, q[Z] * k, p[VZ] * k * H, q[VZ] * k * H, u); if (on > 0) { x += p[VX] * k * on; z += p[VZ] * k * on; }
            y = Mathf.Lerp(p[Y], q[Y], u) * k; vx = Mathf.Lerp(p[VX], q[VX], u) * k; vz = Mathf.Lerp(p[VZ], q[VZ], u) * k; yon = p[YON] * .001f + Harita.AciFark(p[YON] * .001f, q[YON] * .001f) * u;
            don = Mathf.Clamp(Mathf.Lerp(p[DON], q[DON], u) * k, -1.2f, 1.2f); teker = Mathf.Clamp(Mathf.Lerp(p[TEKER], q[TEKER], u) * .001f, 0, 1.5f); yatis = Mathf.Clamp(Mathf.Lerp(p[YATIS], q[YATIS], u) * .001f, -1.3f, 1.3f);
            var s = u < .5f ? p : q; mod = (OdaMod)Mathf.Clamp(s[MOD], 0, 4); bit = s[BIT]; poz = Mathf.Clamp(s[POZ], 0, (int)Poz.Asili + 1); pq = s[PQ] * k; py = s[PY] * k; mx = s[MX] * k; mz = s[MZ] * k; myon = s[MYON] * .001f; yerVar = true;
        }
    }

    /// Çevrim içi oda: bağlantı, paketler, olaylar, içeridekiler. Kendi sunucumuz yok; paketleri sayfadaki oda.js herkese açık sunuculardan taşır.
    /// Paylaşılan yalnızca kişiler ve yaptıklarıdır: para, saat, trafik, yayalar herkesin kendi mahallesinde kalır.
    public static class Oda
    {
        public enum Hal { Kapali, Bagleniyor, Acik }
        public static Hal hal; public static string kod = "", ben = "", hata; public static int hat, renkNo, degisim; public static readonly List<Arkadas> kisiler = new List<Arkadas>();   // degisim: ekranlar yenilensin diye artar
        public static event Action<Arkadas, OdaOlay> geldi; public static event Action<string, string> yazildi; public static event Action<Arkadas> gitti;   // yazildi: sayfadaki pencerenin cevabı (nick, kod, yok)
        public static bool Acik => hal == Hal.Acik; public const int ENCOK = 6; const string HARF = "ABCDEFGHJKMNPRSTUVYZ23456789"; const float OLAY_SN = 2.5f, ARA = .1f;
        public static readonly Color32[] RENK = { Arayuz.H(0xb23a1a), Arayuz.H(0x1f6f86), Arayuz.H(0x2f7a48), Arayuz.H(0x7a3f9c), Arayuz.H(0x8f6400), Arayuz.H(0xb03468) };
        public static string Ad => string.IsNullOrEmpty(G.ayar.ad) ? "Abi" : G.ayar.ad;
        public static double Simdi => Test.betik ? Time.timeAsDouble : Time.realtimeSinceStartupAsDouble;   // denemeler hızlandırılmış saatle koşar
        public static Arkadas Al(string id) { for (int i = 0; i < kisiler.Count; i++) if (kisiler[i].id == id) return kisiler[i]; return null; }
        /// Yazılan metinden ya da yapıştırılan bağlantıdan 8 haneli kodu çıkarır; olmuyorsa null.
        public static string KodDuzelt(string s) { if (s == null) return null; int i = s.IndexOf("oda=", StringComparison.OrdinalIgnoreCase); if (i >= 0) { s = s.Substring(i + 4); i = s.IndexOfAny(new[] { '&', '#' }); if (i >= 0) s = s.Substring(0, i); } var b = new StringBuilder(); foreach (char c in s.ToUpperInvariant()) if (HARF.IndexOf(c) >= 0 && b.Length < 8) b.Append(c); return b.Length == 8 ? b.ToString() : null; }
        public static string KodUret() { var g = new byte[16]; Array.Copy(Guid.NewGuid().ToByteArray(), g, 16); var h = Guid.NewGuid().ToByteArray(); var s = new char[8]; for (int i = 0; i < 8; i++) s[i] = HARF[(g[i] * 256 + h[i]) % HARF.Length]; return new string(s); }

        // ---- Girme, ayrılma
        public static void Gir(string k)
        {
            k = KodDuzelt(k); if (k == null) { hata = "Kod 8 harf ve rakam olmalı."; degisim++; return; } if (hal != Hal.Kapali) Ayril(); kod = k; hata = null; hal = Hal.Bagleniyor; Sifirla(); Kopru.OdaKomut("gir", k); degisim++;
        }
        public static void Ayril() { if (hal == Hal.Kapali) return; hal = Hal.Kapali; Kopru.OdaKomut("ayril", ""); Bosalt(); degisim++; Olay.Yay("odaBitti"); }
        static void Sifirla() { Bosalt(); olaylar.Clear(); olayNo = 0; yavasSon = null; yavasT = 0; gonderT = 0; renkNo = 0; hat = 0; yayinda = false; }
        static void Bosalt() { for (int i = kisiler.Count - 1; i >= 0; i--) Cikar(kisiler[i]); hat = 0; kopukT = 0; }
        static void Cikar(Arkadas a) { kisiler.Remove(a); gitti?.Invoke(a); }

        // ---- Olaylar: tek seferlik haberler. Hat paket düşürebildiği için birkaç saniye boyunca her pakette yinelenir, alan bir kez işler.
        sealed class Giden { public string m; public double son; } static readonly List<Giden> olaylar = new List<Giden>(); static int olayNo;
        /// tur: soz korna para paraok parayok yaris yarisret yarisbas ebecagri eberet ebevar ebebas ebe ebeson · kime: tek kişi ya da null (herkes). Dönen: olayın sırası.
        public static int Yolla(string tur, string kime = null, int x = 0, string s = null)
        {
            if (!Acik) return 0; int n = ++olayNo; var b = new StringBuilder("{\"n\":").Append(n).Append(",\"t\":\"").Append(tur).Append('"'); if (kime != null) b.Append(",\"h\":\"").Append(kime).Append('"'); if (x != 0) b.Append(",\"x\":").Append(x); if (s != null) b.Append(",\"s\":\"").Append(s).Append('"');
            if (olaylar.Count >= 12) olaylar.RemoveAt(0); olaylar.Add(new Giden { m = b.Append('}').ToString(), son = Simdi + OLAY_SN }); gonderT = 0; return n;
        }

        // ---- Her kare
        static float gonderT, yavasT, kopukT; static string yavasSon; static bool yayinda, koptu; static readonly StringBuilder sb = new StringBuilder(512); static readonly int[] ep = new int[Arkadas.BOY];
        public static void Adim(float dt)
        {
            OdaTest.Adim(dt); for (int i = Kopru.OdaSay(); i > 0; i--) { var s = Kopru.OdaAl(); if (!string.IsNullOrEmpty(s)) try { Isle(s); } catch (Exception e) { Debug.LogWarning("[oda] bozuk paket: " + e.Message); } }
            if (hal != Hal.Acik) return; double t = Simdi; for (int i = 0; i < kisiler.Count; i++) kisiler[i].Yurut(t, dt);
            kopukT = hat == 0 ? kopukT + dt : 0; if (kopukT > 4 && !koptu) { koptu = true; degisim++; Arayuz.KisaMesaj("Hat koptu, yeniden bağlanıyor.", 2); } else if (hat > 0 && koptu) { koptu = false; degisim++; Arayuz.KisaMesaj("Hat geri geldi.", 1); }
            if (!G.basladi) { if (yayinda) { yayinda = false; Kopru.OdaDurum("", ""); } return; }
            for (int i = olaylar.Count - 1; i >= 0; i--) if (olaylar[i].son < t) olaylar.RemoveAt(i); if ((gonderT -= dt) > 0) return; gonderT = Durum() || olaylar.Count > 0 ? ARA : .3f; string y = ""; if ((yavasT -= gonderT) <= 0) { yavasT = 1; y = Yavas(); if (y == yavasSon) y = ""; else yavasSon = y; } yayinda = true; Kopru.OdaDurum(sb.ToString(), y);
        }
        static int R(float v, float k) => Mathf.RoundToInt(v * k); static float Duz(float a) => Mathf.Repeat(a + Mathf.PI, Harita.TAU) - Mathf.PI;
        /// Anlık durumu sb'ye yazar; kıpırdıyorsa true.
        static bool Durum()
        {
            bool mo = Oyuncu.mod == Mod.Motor, dur = G.duraklat > 0; var tasiyan = Birlikte.tasiyan; int bit = (G.isAdi == "cay" ? Arkadas.TEPSI : 0) | (mo && Motor.drift ? Arkadas.DRIFT : 0) | ((mo ? Motor.havada : Oyuncu.havada) ? Arkadas.HAVADA : 0) | (dur ? Arkadas.MOLA : 0) | (IsTaksi.yolcuVar || Motor.YolcuVar || Yaris.aktif ? Arkadas.DOLU : 0) | (Yaris.aktif ? Arkadas.YARISTA : 0) | (Oyuncu.SelamVar ? Arkadas.SELAM : 0) | (Motor.yatik ? Arkadas.YATIK : 0) | (Motor.Var ? Arkadas.MOTORVAR : 0);
            var mod = G.icerde ? OdaMod.Icerde : tasiyan != null ? OdaMod.Yolcu : mo ? OdaMod.Motor : Oyuncu.mod == Mod.Dusme ? OdaMod.Dusme : OdaMod.Yaya; float vx = dur ? 0 : mo ? Motor.vx : Oyuncu.vx, vz = dur ? 0 : mo ? Motor.vz : Oyuncu.vz; sb.Clear(); sb.Append("{\"p\":["); bool oynadi = false;
            void P(int i, int v) { if (i > 0) { sb.Append(','); if (ep[i] != v) { ep[i] = v; oynadi = true; } } sb.Append(v); }
            P(0, (int)(Simdi * 1000)); P(1, (int)mod); P(2, R(mo ? Motor.x : Oyuncu.x, 100)); P(3, R(mo ? Motor.y : Oyuncu.y, 100)); P(4, R(mo ? Motor.z : Oyuncu.z, 100)); P(5, R(Duz(mo ? Motor.yon : Oyuncu.yon), 1000)); P(6, R(vx, 100)); P(7, R(vz, 100)); P(8, mo ? R(Motor.don, 100) : 0); P(9, mo ? R(Motor.teker, 1000) : 0); P(10, mo ? R(Motor.yatis, 1000) : 0); P(11, bit);
            P(12, tasiyan == null && Oyuncu.ozel != null ? (int)(Oyuncu.ozel == Poz.Bilek ? Poz.Otur : Oyuncu.ozel.Value) + 1 : 0); P(13, R(Oyuncu.ozelAyar.q, 100)); P(14, R(Oyuncu.ozelAyar.y, 100)); P(15, R(Motor.x, 100)); P(16, R(Motor.z, 100)); P(17, R(Duz(Motor.yon), 1000)); sb.Append(']');
            if (tasiyan != null) sb.Append(",\"y\":\"").Append(tasiyan.id).Append('"'); OdaYaris.Yaz(sb);
            if (olaylar.Count > 0) { sb.Append(",\"e\":["); for (int i = 0; i < olaylar.Count; i++) { if (i > 0) sb.Append(','); sb.Append(olaylar[i].m); } sb.Append(']'); } sb.Append('}'); return oynadi;
        }
        static string Yavas() { var g = G.k.gor; var m = G.k.motor; return $"{{\"ad\":\"{Temiz(Ad)}\",\"st\":\"{Temiz(g.sacTip)}\",\"k\":{renkNo},\"r\":{G.Rutbe(G.k.itibar)},\"g\":[{g.sac},{g.biyik},{g.sakal},{g.ust},{Kopek.Tur},{g.sapka},{g.gozluk},{g.tip},{g.alt},{g.taki}],\"m\":[{(Motor.Var ? 1 : 0)},{m.renk},{m.hiz},{m.fren},{m.lastik},{m.egzoz},{m.neon},{m.korna},{m.tip}]}}"; }
        /// Görünüş, köpek gibi seyrek değişen bilgiler hemen yeniden yollanır.
        public static void Duyur() => yavasT = 0;
        /// Ağdan gelen ya da giden kısa yazı: biçim işaretleri atılır, en çok 12 harf.
        public static string Temiz(string s) { if (string.IsNullOrEmpty(s)) return ""; var b = new StringBuilder(); foreach (char c in s) if (c >= ' ' && "<>\"\\|{}".IndexOf(c) < 0 && b.Length < 12) b.Append(c); return b.ToString().Trim(); }

        // ---- Gelenler (satır biçimi oda.js'in sonunda)
        static void Isle(string s)
        {
            int i = s.IndexOf('|', 2); string bir = i < 0 ? s.Substring(2) : s.Substring(2, i - 2), iki = i < 0 ? "" : s.Substring(i + 1);
            switch (s[0])
            {
                case 'd': Dostlar.Durum(s.Substring(2)); return; case 'e': Dostlar.Haber(bir, iki); return; case 'v': Dostlar.Gelen(bir, iki); return;
                case 'y': Kopru.YaziKapandi(); yazildi?.Invoke(bir, iki); return;
                case 'a': if (hal == Hal.Kapali) return; hal = Hal.Acik; ben = bir; kod = iki; koptu = false; G.ayar.oda = kod; G.AyarYaz(); degisim++; Olay.Yay("odaAcildi"); return;
                case 'x': if (hal == Hal.Kapali) return; hal = Hal.Kapali; Bosalt(); hata = bir == "dolu" ? "Oda dolu. En çok " + ENCOK + " kişi." : bir == "baglanti" ? "Bağlanamadı. İnternetini yoklayıp yeniden dene." : bir == "kod" ? "Bu kod olmadı. 8 harf ve rakam olmalı." : "Oda açılamadı, yeniden dene."; degisim++; if (G.basladi) Arayuz.KisaMesaj(hata, 2); Olay.Yay("odaBitti"); return;
                case 'b': int.TryParse(bir, out hat); return;
                case 'g': { var a = Al(bir); if (a == null) return; Cikar(a); degisim++; if (a.tanindi && G.basladi) Arayuz.KisaMesaj(iki == "1" ? a.ad + " mahalleden ayrıldı." : a.ad + " koptu, dönerse görürsün."); return; }
                case 'm': Paket(bir, iki); return;
            }
        }
        static void Paket(string id, string json)
        {
            if (hal != Hal.Acik) return; var q = JsonUtility.FromJson<OdaPaket>(json); if (q?.o == null || id == ben) return; var a = Al(id); bool yeni = a == null; if (yeni) { if (kisiler.Count >= ENCOK - 1) return; a = new Arkadas(id); kisiler.Add(a); }
            a.uzak = q.u == 1; a.Al(q.o.p, Simdi); a.binili = string.IsNullOrEmpty(q.o.y) ? null : q.o.y; a.w = q.o.w != null && q.o.w.Length >= 4 ? q.o.w : null; var b = q.b;
            if (b != null && !string.IsNullOrEmpty(b.ad) && b.g != null && b.g.Length >= 4 && b.m != null && b.m.Length >= 8 && !Ayni(a.b, b))
            {
                b.ad = Temiz(b.ad); if (b.ad == "") b.ad = "Biri"; a.b = b; a.ad = b.ad; a.renkNo = b.k; a.rutbe = Mathf.Clamp(b.r, 0, G.RUTBE.Length - 1); a.surum++; degisim++; if (!a.tanindi) { a.tanindi = true; if (G.basladi) { Arayuz.KisaMesaj(a.ad + " mahallede.", 1); Ses.Cal("sec"); } } RenkSec();
            }
            var e = q.o.e; if (e == null) return; int son = a.sonOlay; for (int i = 0; i < e.Length; i++) { var o = e[i]; if (o == null || o.n <= a.sonOlay) continue; son = Mathf.Max(son, o.n); if (yeni && o.h != ben) continue; if (string.IsNullOrEmpty(o.h) || o.h == ben) try { geldi?.Invoke(a, o); } catch (Exception x) { Debug.LogException(x); } } a.sonOlay = son;
        }
        static bool Ayni(OdaYavas a, OdaYavas b) { if (a == null || a.ad != b.ad || a.st != b.st || a.k != b.k || a.r != b.r) return false; if (a.g.Length != b.g.Length) return false; for (int i = 0; i < b.g.Length && i < 12; i++) if (a.g[i] != b.g[i]) return false; if (a.m.Length != b.m.Length) return false; for (int i = 0; i < b.m.Length && i < 9; i++) if (a.m[i] != b.m[i]) return false; return true; }
        /// Renkler ayrı olsun: aynı rengi taşıyan iki kişiden kimliği büyük olan boş bir renge geçer.
        static void RenkSec()
        {
            bool cakis = false; foreach (var a in kisiler) if (a.tanindi && a.renkNo == renkNo && string.CompareOrdinal(a.id, ben) < 0) cakis = true; if (!cakis) return;
            for (int r = 0; r < RENK.Length; r++) { bool dolu = false; foreach (var a in kisiler) if (a.tanindi && a.renkNo == r) dolu = true; if (!dolu) { renkNo = r; yavasT = 0; degisim++; return; } }
        }
    }
}
