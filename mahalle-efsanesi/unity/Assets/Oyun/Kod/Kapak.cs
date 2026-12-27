using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    /// Mahalleye saklanmış yirmi gazoz kapağı. Her biri 10 TL; beşte bir ek ödül, yirmincide büyük ikramiye.
    public static class Kapak
    {
        public static readonly Vector2[] L = { new Vector2(28, 32.6f), new Vector2(12.6f, 50.4f), new Vector2(27, 166), new Vector2(-122, 118.6f), new Vector2(-37.5f, -97.5f), new Vector2(30, -143.4f), new Vector2(170, -143.6f), new Vector2(-122, -92), new Vector2(210, 36), new Vector2(158.6f, 13.6f), new Vector2(288, 101), new Vector2(357.6f, 71.4f), new Vector2(420.6f, 103), new Vector2(486.4f, 47), new Vector2(476, -58), new Vector2(398, -122), new Vector2(272, -92), new Vector2(-80, 43), new Vector2(112.4f, 60), new Vector2(334, 40) };
        static readonly int[] EK = { 50, 100, 150, 500 }; static readonly Nesne[] n = new Nesne[4]; static Mesh ag; static float t, araT; static int yakin = -1; static float yakinU; static KEglence K => G.k.eglence;
        public static int Sayi => K.kapak.Count; public static bool Bitti => Sayi >= L.Length;

        public static void Kur()
        {
            for (int i = 0; i < L.Length; i++) L[i] = Bos(L[i]); var y = new Yapi { kemik = 0, parlak = .7f }; y.Silindir(0, 0, 0, .2f, .23f, .07f, 21, 0xd8302a, new Ay { ust = 0xf6d24a }); for (int i = 0; i < 21; i++) { float a = i * TAU / 21; y.Kure(Mathf.Sin(a) * .225f, -.03f, Mathf.Cos(a) * .225f, .022f, .035f, .022f, 0xb3261e, new Ay { s = 5, t = 3 }); } y.Isik(.5f, 0); y.Silindir(0, .04f, 0, .12f, .12f, .012f, 5, 0xfff3d6); y.Isik(0, 0); y.Silindir(0, -.04f, 0, .19f, .19f, .01f, 16, 0xe8e0cc); ag = y.Ag("Kapak", .5f); for (int i = 0; i < n.Length; i++) n[i] = new Nesne("Kapak", ag) { Acik = false };
            Test.Deger("kapak", () => Sayi); Test.Ekle("kapakgit", a => { int i = a.Length > 1 ? int.Parse(a[1]) : YakinNo(); if (i >= 0) Oyuncu.Isinla(L[i].x, L[i].y, 0); }); Test.Ekle("ulasim", a => Ulasim()); Test.Deger("ulasilmaz", () => kotuSay);
        }
        /// Verilen noktaya en yakın, bir şeye çarpmayan yer.
        internal static Vector2 Bos(Vector2 p) { for (int q = 0; q < 160; q++) { float a = q * 2.4f, u = .3f * Mathf.Sqrt(q) * 1.6f, x = p.x + Mathf.Sin(a) * u, z = p.y + Mathf.Cos(a) * u, x0 = x, z0 = z; if (Carp(ref x, ref z, .55f) == default && x == x0 && z == z0) return new Vector2(x, z); } return p; }
        static int YakinNo() { int en = -1; float eu = 1e9f; for (int i = 0; i < L.Length; i++) if (!K.kapak.Contains(i)) { float u = G.Uzak(L[i].x, L[i].y); if (u < eu) { eu = u; en = i; } } yakinU = eu; return en; }
        /// En yakın kapağa yol çizer (kahve falı).
        public static void Ipucu() { int i = YakinNo(); if (i < 0) return; Hedef.Koy(L[i].x, L[i].y, "Gazoz kapağı", true); Arayuz.Mesaj("Fincandan bir yer çıktı", "Gazoz kapağı: " + YerAdi(L[i].x, L[i].y) + ". Yol haritada.", Ikon.gazoz, 5, null); }
        public static string Durum { get { if (Bitti) return "Yirmisi de sende. Gazozu kim içti, bilinmiyor."; int i = YakinNo(); return Sayi + "/" + L.Length + " bulundu. En yakını: " + YerAdi(L[i].x, L[i].y) + "."; } }

        public static void Adim(float dt)
        {
            t += dt; if ((araT -= dt) <= 0) { araT = .5f; yakin = G.icerde ? -1 : YakinNo(); } bool g = yakin >= 0 && yakinU < 70; n[0].Acik = g; if (!g) return; var p = L[yakin]; float u = G.Uzak(p.x, p.y), h = Zemin(p.x, p.y) + .55f + Mathf.Sin(t * 2.2f) * .09f; if (n[0].t != null) { n[0].t.SetPositionAndRotation(new Vector3(p.x, h, p.y), Quaternion.Euler(68, t * 130, 0)); n[0].Yaz(dt); }
            if (u < 26 && Random.value < dt * 4) Oyun.parca.Ekle(new Vector3(p.x + G.Ras(-.3f, .3f), h + G.Ras(-.2f, .3f), p.y + G.Ras(-.3f, .3f)), Vector3.up * .5f, .8f, .09f, .02f, new Color32(255, 224, 120, 255), .95f, 0, 2); if (u > (Oyuncu.mod == Mod.Motor ? 2.4f : 1.25f) || G.mesgul > 0) return; Al(yakin);
        }
        static void Al(int i)
        {
            if (K.kapak.Contains(i)) return; K.kapak.Add(i); araT = 0; n[0].Acik = false; int s = Sayi; Ses.Cal("misket", 1.1f); Ses.Cal("para", .7f); Kopru.Titret(35); for (int q = 0; q < 14; q++) Oyun.parca.Ekle(new Vector3(L[i].x, Zemin(L[i].x, L[i].y) + .6f, L[i].y), new Vector3(G.Ras(-1.4f, 1.4f), G.Ras(1f, 2.6f), G.Ras(-1.4f, 1.4f)), .8f, .08f, .02f, new Color32(255, 222, 110, 255), .95f, 4, 2);
            int ek = s % 5 == 0 ? EK[s / 5 - 1] : 0; G.Para(10 + ek, "Gazoz kapağı"); G.Itibar(1, "Gazoz kapağı"); if (Hedef.var && Hedef.ad == "Gazoz kapağı") Hedef.Sil(); if (s == L.Length) { Arayuz.Mesaj("Yirmi kapak tamam!", "Gazozcu ağladı, 500 TL ikramiye verdi. Kapakları geri istemedi.", Ikon.odul, 6, Arayuz.YES); Ses.Cal("alkis"); } else Arayuz.Mesaj("Gazoz kapağı " + s + "/" + L.Length, ek > 0 ? "Beşlik tamam: " + ek + " TL ek ödül." : G.Sec("Biri bunu saklamış, biri de bulmuş.", "Altında \"tekrar dene\" yazıyor.", "Mahallenin en küçük hazinesi."), Ikon.gazoz, 3.5f, Arayuz.YES); G.Kaydet();
        }
        /// Deneme: oyuncunun doğduğu yerden yürüyerek her kapağa ve her oyuna varılıyor mu (1 m'lik ızgarada yayılma).
        static void Ulasim()
        {
            const int X0 = -136, X1 = 506, Z0 = -158, Z1 = 446; int W = X1 - X0, H = Z1 - Z0; var gor = new bool[W * H]; var k = new System.Collections.Generic.Queue<int>(); int b = (int)(G.k.ox - X0) + (int)(G.k.oz - Z0) * W; gor[b] = true; k.Enqueue(b); while (k.Count > 0) { int q = k.Dequeue(), cx = q % W, cz = q / W; for (int e = 0; e < 4; e++) { int nx = cx + (e == 0 ? 1 : e == 1 ? -1 : 0), nz = cz + (e == 2 ? 1 : e == 3 ? -1 : 0); if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue; int m = nx + nz * W; if (gor[m]) continue; float x = nx + X0, z = nz + Z0, a = x, c = z; Carp(ref a, ref c, .3f); if (Hip(a - x, c - z) > .75f || z > 122.5f && Mathf.Abs(x - ISKELE_X) > 2.6f && Zemin(x, z) < DENIZ + .15f) continue; gor[m] = true; k.Enqueue(m); } }
            int kotu = 0; void Bak(string ad, float x, float z) { bool ok = false; for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { int q = Mathf.RoundToInt(x - X0) + i + (Mathf.RoundToInt(z - Z0) + j) * W; if (q >= 0 && q < gor.Length && gor[q]) ok = true; } if (!ok) { kotu++; Debug.Log("[ulasim] varılamıyor: " + ad + " " + x + " " + z); } }
            for (int i = 0; i < L.Length; i++) Bak("kapak " + i, L[i].x, L[i].y); foreach (var o in Eglence.L) { Bak(o.id, o.x, o.z); if (o is Saklambac sk && !sk.Aktif) for (int i = 0; i < 40; i++) foreach (var q in sk.Sakla()) Bak("saklanan", q.x, q.z); } for (int i = 0; i < Duvar.YER.Length; i++) Bak("duvar " + i, Duvar.YER[i].x + Mathf.Sin(Duvar.YER[i].yon) * 1.1f, Duvar.YER[i].z + Mathf.Cos(Duvar.YER[i].yon) * 1.1f); Bak("fal", Fal.X, Fal.Z + .9f); Debug.Log("[ulasim] varılamayan: " + kotu); kotuSay = kotu;
        }
        static int kotuSay = -1;
    }
}
