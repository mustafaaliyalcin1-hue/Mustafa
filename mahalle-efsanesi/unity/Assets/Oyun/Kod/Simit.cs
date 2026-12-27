using System.Collections.Generic;
using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    /// Simit tablası: tabla başında, bağır, duyan müşteri durup bekler. Simit soğudukça fiyatı düşer.
    public sealed class Simit : Oyuncak
    {
        const int N = 12; const float SURE = 130; sealed class Mus { public Yaya y; public float t; }
        static readonly string[] BAG = { "Taze simiiit!", "Sıcak sıcak, çıtır çıtır!", "Gevrek simit, borçsuz simit!", "Simidin ortası bedava!", "Susamı saymadım, çok!" }, AL = { "Bir tane versene.", "Simitçi! Bekle!", "Bana çıtırından.", "Oh, tam zamanında." }, SAG = { "Eline sağlık.", "Ortasını nerede bıraktın?", "Üstü kalsın.", "Çayı da olsaydı." }, GITTI = { "Geç kaldın, tok oldum.", "Neyse, yarın." };
        Nesne tabla; readonly List<Mus> mus = new List<Mus>(); readonly List<Yaya> alan = new List<Yaya>(); int kalan, para; float sn, bagT, oneT;
        public Simit() { id = "simit"; ad = "Simit tablası"; alt = "Hamur Akşam Fırını'nın önünde. Bağır, sat, bitir."; ikon = Ikon.simit; basla = "Simit tablasını al"; x = 77.4f; z = 6.3f; yon = 0; gezer = true; duzen = 'v'; dugme = "Bağır"; dugmeIkon = Ikon.korna; yarim = "Tablayı bıraktın. Kasa senin, kalan simitler martıların."; }
        public override void Kur()
        {
            var y = new Yapi { kemik = 0 }; y.Silindir(0, 0, 0, .46f, .43f, .05f, 22, 0x9a6236, new Ay { ust = 0xc79a5c }); y.Simit(0, .03f, 0, .45f, .022f, .022f, 22, 5, 0x7a4a26); y.Silindir(0, -.05f, 0, .15f, .17f, .06f, 12, 0xd8432f); for (int i = 0; i < N; i++) { y.kemik = 1 + i; y.Simit(0, .035f, 0, .092f, .034f, .032f, 14, 6, i % 3 == 0 ? 0xb5702c : 0xc98238); for (int e = 0; e < 7; e++) { float a = e * .9f; y.Kure(Mathf.Sin(a) * .092f, .066f, Mathf.Cos(a) * .092f, .009f, .006f, .009f, 0xf6e6c0, new Ay { s = 4, t = 3 }); } } tabla = new Nesne("SimitTabla", y.Ag("SimitTabla", .5f));
            for (int i = 0; i < N; i++) { float a = i * TAU / 8; tabla.m[1 + i] = i < 8 ? Matrix4x4.Translate(new Vector3(Mathf.Sin(a) * .3f, 0, Mathf.Cos(a) * .3f)) : Matrix4x4.Translate(new Vector3(i % 2 == 0 ? .09f : -.09f, .012f + (i - 8) * .012f, i < 10 ? .08f : -.08f)); } Test.Deger("simitkalan", () => kalan); Test.Deger("simitmusteri", () => mus.Count);
        }
        readonly Matrix4x4[] yer = new Matrix4x4[N];
        public override void Dunya(float dt)
        {
            if (Aktif) return; tabla.Acik = Gor(x, z, 60); if (!tabla.Acik) return; for (int i = 0; i < N; i++) if (tabla.m[1 + i] == Matrix4x4.zero) tabla.m[1 + i] = yer[i]; else yer[i] = tabla.m[1 + i]; tabla.Koy(x + .1f, Zemin(x, z - .9f) + 1.02f, z - 1.05f, 0); tabla.Yaz(dt);
        }
        protected override void Basladi() { kalan = N; para = 0; sn = SURE; bagT = oneT = 0; mus.Clear(); alan.Clear(); Arayuz.Mesaj("Tabla başında", "Sokakta dolaş, " + Tusu + " ile bağır. El kaldıran müşteriye yanaş.", ikon, 5.5f, null); }
        protected override void Kapandi() { if (para > 0) { G.Para(para, "Simit tablası"); Q.sayi += N - kalan; para = 0; } foreach (var m in mus) if (m.y.hal == Yayalar.Hal.Dur) m.y.sure = .3f; mus.Clear(); tabla.Acik = false; }
        protected override void Oyna(float dt)
        {
            sn -= dt; bagT -= dt; oneT -= dt; bool sicak = sn > SURE * .55f; int fiyat = sicak ? 15 : sn > SURE * .25f ? 11 : 8; Yaz("Simit · " + kalan + " kaldı", (sicak ? "Sıcak" : sn > SURE * .25f ? "Ilık" : "Soğudu") + ", tanesi " + fiyat + " TL · Kasa " + para); Cubuk(Mathf.CeilToInt(Mathf.Max(0, sn)) + " sn", sn / SURE, sicak ? Arayuz.CAY : Arayuz.SARI);
            if ((Bas() || oto && bagT < -1) && bagT <= 0) { bagT = 2.4f; Oyuncu.SelamVer(); Ses.Cal("hey", .9f); Konusma.Balon(() => Oyuncu.Yer + Vector3.up * .25f, G.Sec(BAG), 1.7f); int kac = 0; foreach (var p in Yayalar.hepsi) { if (!p.acik || p.hal != Yayalar.Hal.Yuru || p.soh != null || p.nok != null || alan.Contains(p) || mus.Count >= 4 || G.Uzak(p.x, p.z) > 26 || Random.value > .85f) continue; p.hal = Yayalar.Hal.Dur; p.sure = 13; p.jest = 0; mus.Add(new Mus { y = p, t = 12 }); Konusma.Balon(() => p.Yer, G.Sec(AL), 2); if (++kac == 2) break; } if (kac == 0 && oneT <= 0) { oneT = 7; Arayuz.KisaMesaj("Burada kimse aç değil. Kalabalığa doğru yürü.", 0); } }
            for (int i = mus.Count - 1; i >= 0; i--)
            {
                var m = mus[i]; var p = m.y; m.t -= dt; if (!p.acik || p.hal != Yayalar.Hal.Dur) { mus.RemoveAt(i); continue; } p.yon += AciFark(p.yon, Mathf.Atan2(Oyuncu.x - p.x, Oyuncu.z - p.z)) * Mathf.Min(1, dt * 6); if (Random.value < dt * 5) Oyun.parca.Ekle(p.Yer + Vector3.up * 2.25f, Vector3.up * .25f, .5f, .16f, .1f, new Color32(255, 200, 60, 255), .9f, 0, 2);
                if (G.Uzak(p.x, p.z) < (oto ? 27 : 1.9f)) { mus.RemoveAt(i); alan.Add(p); p.sure = .9f; kalan--; int bah = Random.value < .25f ? 5 : 0; para += fiyat + bah; if (tabla.m[1 + kalan] != Matrix4x4.zero) yer[kalan] = tabla.m[1 + kalan]; tabla.m[1 + kalan] = Matrix4x4.zero; Ses.Cal("para", .9f); Kopru.Titret(20); Konusma.Balon(() => p.Yer, bah > 0 ? "Üstü kalsın." : G.Sec(SAG), 1.5f); if (kalan == 0) { Son(true); return; } } else if (m.t <= 0) { mus.RemoveAt(i); p.sure = .2f; Konusma.Balon(() => p.Yer, G.Sec(GITTI), 1.6f); }
            }
            Oyuncu.ozel = Poz.Tabla; Oyuncu.ozelAyar = new PozAyar { hiz = Oyuncu.havada ? .6f : Oyuncu.hiz }; var n = Oyuncu.n.t; var tp = n.TransformPoint(new Vector3(0, 1.98f + Mathf.Abs(Mathf.Cos(Oyuncu.s.faz)) * .03f * Mathf.Min(1, Oyuncu.hiz), 0)); tabla.Acik = !Kamera.BirinciSahis; tabla.Koy(tp.x, tp.y, tp.z, Oyuncu.yon); tabla.Yaz(dt); if (sn <= 0) Son(false);
        }
        void Son(bool bitti) { int s = N - kalan, kasa = para; para = 0; Q.sayi += s; Rekor(kasa); Bitir(kasa, bitti ? 6 : s >= 6 ? 3 : 1, bitti ? "Tabla bitti!" : s + " simit sattın", bitti ? "Fırıncı Hamdi gözyaşını hamura sildi." : s == 0 ? "Bağırmadan simit satılmıyor, denendi." : "Kalanı martılara attın. Onlar müşteri değil, ortak.", s >= 4); }
    }
}
