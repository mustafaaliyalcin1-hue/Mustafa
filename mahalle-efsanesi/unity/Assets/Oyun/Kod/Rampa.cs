using System.Collections.Generic;
using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    [System.Serializable] public class KRampa { public float[] rekor = new float[8]; public int odul; public bool usta; }   // odul: hedefi geçilen rampalar (bit)

    /// Uçuş rampaları: motorla ya da Tofaş'la hızlan, uçtuğun mesafe ölçülür. Rekor ve hedef her rampada ayrıdır.
    public static class Rampa
    {
        /// x,z: rampanın ucu (dudak) · yon: gidiş yönü (0 kuzey, 90 doğu…) · L uzunluk · H yükseklik · W genişlik
        public sealed class R { public string ad; public float x, z, L, H, W, hedef; public int yon, odul; public float dx, dz, taban; }
        public static readonly R[] LISTE = {
            new R { ad = "Acemi Rampası", x = 392, z = 24, yon = 90, L = 6, H = 1.2f, W = 4, hedef = 8, odul = 60 }, new R { ad = "Cadde Aşan", x = 420, z = 36, yon = 90, L = 7.5f, H = 2.4f, W = 5, hedef = 20, odul = 200 },
            new R { ad = "Dönüş Bileti", x = 444, z = 45, yon = -90, L = 7, H = 2.2f, W = 4.6f, hedef = 18, odul = 200 }, new R { ad = "Deniz Uçuşu", x = 366, z = 127.5f, yon = 0, L = 7.5f, H = 2.4f, W = 5, hedef = 24, odul = 250 } };
        static bool hazir; static KRampa K => G.k.rampa;
        static void Hazirla() { if (hazir) return; hazir = true; foreach (var r in LISTE) { r.dx = Mathf.Round(Mathf.Sin(r.yon * Mathf.Deg2Rad)); r.dz = Mathf.Round(Mathf.Cos(r.yon * Mathf.Deg2Rad)); r.taban = Yuk(r.x - r.dx * r.L, r.z - r.dz * r.L); } }

        /// Rampanın zemine eklediği yükseklik (rampa yoksa 0).
        public static float Ek(float x, float z)
        {
            if (z < 20 || x < 360 || x > 455) return 0; Hazirla(); for (int i = 0; i < LISTE.Length; i++)
            {
                var r = LISTE[i]; float ax = x - r.x, az = z - r.z, u = r.L + ax * r.dx + az * r.dz, y = Mathf.Abs(ax * r.dz - az * r.dx); if (u < 0 || u > r.L || y > r.W / 2) continue; return Mathf.Max(0, r.taban + r.H * u / r.L + .05f - Yuk(x, z));
            }
            return 0;
        }
        public static float Yer(float x, float z) => Yuk(x, z) + Ek(x, z);

        /// Tahta rampaların kendisi; dünya kurulurken bir kez çağrılır.
        public static void Dunya()
        {
            Hazirla(); foreach (var r in LISTE)
            {
                var y = Mahalle.Dunya.Y(r.x, r.z); float a = r.yon * Mathf.Deg2Rad, e = Mathf.Atan2(r.H, r.L), u = Hip(r.H, r.L); Vector3 V(float x, float yy, float z) => new Vector3(x, yy, z); y.At(r.x, r.taban, r.z, a, () =>
                {
                    int n = Mathf.RoundToInt(u / .5f); for (int i = 0; i < n; i++) { float q = (i + .5f) / n; y.Kutu(0, r.H * q - .02f, -r.L * (1 - q), r.W, .08f, u / n * .94f, i >= n - 2 ? 0xd8432f : i % 2 == 0 ? 0xb98550 : 0xa87444, new Ay { don = V(-e, 0, 0) }); }
                    foreach (int s in new[] { 1, -1 }) { float X = s * r.W / 2; y.Uc(V(X, 0, 0), V(X, r.H - .08f, 0), V(X, 0, -r.L), 0x6b4a30); y.Uc(V(X, 0, -r.L), V(X, r.H - .08f, 0), V(X, 0, 0), 0x6b4a30); for (int i = 1; i <= 4; i++) y.Boru(X * 1.01f, 0, -r.L * (1 - i / 4f), X * 1.01f, r.H * i / 4f, -r.L * (1 - i / 4f), .07f, 0x8a5c38); y.Boru(X, .02f, -r.L, X, r.H, 0, .05f, 0xf2b91f); }
                    y.Dort(V(r.W / 2, -.6f, .01f), V(-r.W / 2, -.6f, .01f), V(-r.W / 2, r.H - .05f, .01f), V(r.W / 2, r.H - .05f, .01f), 0x4a3524, 0x6b4a30); y.Dort(V(-r.W / 2, -.6f, .01f), V(r.W / 2, -.6f, .01f), V(r.W / 2, r.H - .05f, .01f), V(-r.W / 2, r.H - .05f, .01f), 0x4a3524, 0x6b4a30);
                    foreach (int s in new[] { 1, -1 }) { y.Boru(s * (r.W / 2 + .35f), -.5f, -r.L - 1, s * (r.W / 2 + .35f), 2.4f, -r.L - 1, .05f, 0xf4efe2); y.salin = .1f; y.Dort(V(s * (r.W / 2 + .35f), 2.4f, -r.L - 1), V(s * (r.W / 2 + 1.35f), 2.2f, -r.L - 1), V(s * (r.W / 2 + 1.35f), 1.8f, -r.L - 1), V(s * (r.W / 2 + .35f), 1.7f, -r.L - 1), 0xf2b91f); y.Dort(V(s * (r.W / 2 + .35f), 1.7f, -r.L - 1), V(s * (r.W / 2 + 1.35f), 1.8f, -r.L - 1), V(s * (r.W / 2 + 1.35f), 2.2f, -r.L - 1), V(s * (r.W / 2 + .35f), 2.4f, -r.L - 1), 0xf2b91f); y.salin = 0; }
                });
                // yandan ve arkadan duvar gibidir: yükselen basamaklar (üstündeyken engel sayılmaz)
                int k = Mathf.CeilToInt(r.H / .25f); for (int i = 1; i < k; i++) { float b = -r.L * (1 - i / (float)k), c = -r.L * (1 - (i + 1f) / k), px = r.dx * b, pz = r.dz * b, qx = r.dx * c, qz = r.dz * c, wx = Mathf.Abs(r.dz) * (r.W / 2 - .1f), wz = Mathf.Abs(r.dx) * (r.W / 2 - .1f); KutuEkle(r.x + Mathf.Min(px, qx) - wx, r.z + Mathf.Min(pz, qz) - wz, r.x + Mathf.Max(px, qx) + wx, r.z + Mathf.Max(pz, qz) + wz, r.taban + r.H * i / k - .12f); }
                Tabela_(r);
            }
        }
        static void Tabela_(R r) { float s = r.W / 2 + 1.5f, bx = r.x - r.dx * (r.L + 1.4f) + r.dz * s, bz = r.z - r.dz * (r.L + 1.4f) - r.dx * s, h = Zemin(bx, bz), a = r.yon * Mathf.Deg2Rad + Mathf.PI; Mahalle.Dunya.Y(bx, bz).Silindir(bx, h + .7f, bz, .05f, .05f, 1.4f, 6, 0x50565e); Mahalle.Dunya.Tabela(r.ad.ToUpper(new System.Globalization.CultureInfo("tr-TR")), 0x1c1f26, 0xf2b91f, "Hedef " + r.hedef.ToString("0") + " metre", bx, h + 1.6f, bz, 2.6f, .75f, a); DaireEkle(bx, bz, .1f, h + 1.8f); }

        // ---- Uçuş ölçümü
        static int ucan = -1; static float ucX, ucZ;
        /// Motor rampanın ucundan havalandı.
        public static void Kalkti(float x, float z) { Hazirla(); ucan = -1; float e = 9; for (int i = 0; i < LISTE.Length; i++) { float u = Hip(x - LISTE[i].x, z - LISTE[i].z); if (u < e) { e = u; ucan = i; } } if (ucan >= 0) { ucX = LISTE[ucan].x; ucZ = LISTE[ucan].z; Ses.Cal("alkis", .35f); } }
        /// Yere (ya da suya) indi: mesafe yazılır. duzgun değilse rekor sayılmaz.
        public static void Indi(float x, float z, bool duzgun)
        {
            if (ucan < 0) return; int n = ucan; ucan = -1; var r = LISTE[n]; float m = Hip(x - ucX, z - ucZ); if (m < 3 || !G.basladi) return; sonM = m; sonR = n; if (!duzgun) { Gosterge.NumaraYaz(G.Ondalik(m) + " metre uçtun", "Ama iniş sayılmaz: motor bir yana, sen bir yana"); return; }
            bool rek = m > K.rekor[n]; float eski = K.rekor[n]; if (rek) K.rekor[n] = m; bool hedef = m >= r.hedef && (K.odul >> n & 1) == 0; string alt = (hedef ? "Hedef tamam, +" + G.Tl(r.odul) : rek && eski > 0 ? "Yeni rekor! Eskisi " + G.Ondalik(eski) + " m" : m < r.hedef ? "Hedefe " + G.Ondalik(r.hedef - m) + " m kaldı, daha hızlı gel" : "Rekorun " + G.Ondalik(K.rekor[n]) + " m");
            Gosterge.NumaraYaz(r.ad + " · " + G.Ondalik(m) + " metre", alt); if (hedef) { K.odul |= 1 << n; G.Para(r.odul, r.ad); G.Itibar(6, r.ad); Ses.Cal("para"); Yaris.Konfeti(new Vector3(x, Zemin(x, z) + 1, z)); if (!K.usta && K.odul == (1 << LISTE.Length) - 1) { K.usta = true; G.Para(1000, "Uçan Abi"); G.Itibar(20, "Uçan Abi"); Ses.Cal("unvan"); G.Bildir("Uçan Abi", "Bütün rampalar tamam. Yer çekimi senden özür diledi.", Ikon.odul); } } else if (rek) G.Itibar(2, r.ad);
            Ses.Cal(hedef || rek ? "alkis" : "iyi"); Kopru.Titret(40); Olay.Yay("rampa", m); G.Kaydet();
        }
        static float sonM; static int sonR = -1;
        public static void Kur() { Test.Deger("rampam", () => sonM); Test.Deger("rampano", () => sonR); Olay.Dinle("oyunBasladi", () => ucan = -1); }
    }
}
