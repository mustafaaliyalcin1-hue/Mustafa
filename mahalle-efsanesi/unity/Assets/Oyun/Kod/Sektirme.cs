using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    /// Ayakta top sektirme: top ayağına inince bas. Zamanlama kötüyse top alçalır, gittikçe hızlanır.
    public sealed class TopSektir : Oyuncak
    {
        Nesne top; float ty, tv, hizK, yan, yanV, vurT; int say; bool basladi, solAyak; Quaternion don = Quaternion.identity;
        public TopSektir() { id = "sektir"; ad = "Top sektirme"; alt = "Halı sahanın önünde. Top ayağına inince bas."; ikon = Ikon.top; basla = "Top sektir"; x = -90; z = 19.4f; yon = Mathf.PI; dugme = "Sektir"; dugmeIkon = Ikon.top; }
        public override void Kur()
        {
            var y = new Yapi { kemik = 0, parlak = .2f }; y.Kure(0, 0, 0, .125f, .125f, .125f, 0xf6f4ee, new Ay { s = 14, t = 10 }); for (int i = 0; i < 12; i++) { float a = Mathf.Acos(1 - 2 * (i + .5f) / 12), b = i * 2.4f; var n = new Vector3(Mathf.Sin(a) * Mathf.Cos(b), Mathf.Cos(a), Mathf.Sin(a) * Mathf.Sin(b)); y.Kure(n.x * .09f, n.y * .09f, n.z * .09f, .046f, .046f, .046f, 0x22252b, new Ay { s = 6, t = 5 }); } top = new Nesne("SektirTop", y.Ag("SektirTop", .5f));
        }
        public override void Dunya(float dt) { top.Acik = Gor(x, z, 70); if (!top.Acik) return; if (!Aktif) { top.Koy(x + .5f, Zemin(x + .5f, z - .5f) + .125f, z - .5f, .4f); top.m[0] = Matrix4x4.identity; } top.Yaz(dt); }
        protected override void Basladi() { say = 0; ty = 1.1f; tv = 0; hizK = 1; yan = yanV = 0; vurT = 9; basladi = false; Arayuz.Mesaj("Top sektirme", "Top ayak hizasına inince " + Tusu + ". Erken ya da geç vurursan yarım seker.", ikon, 5, null); }
        protected override void Oyna(float dt)
        {
            const float AYAK = .42f; bool bas = Bas(), dur = say >= (oto ? 12 : 100); float g = 8.2f * hizK * hizK; vurT += dt; if (!basladi) { ty = 1.1f + Mathf.Sin(t * 4) * .03f; if (t > .9f) { basladi = true; Ses.Cal("duduk", .5f); } } else { tv -= g * dt; ty += tv * dt; yan += yanV * dt; }
            if (oto) bas = !dur && basladi && tv < 0 && ty < AYAK + .1f; float f = Mathf.Abs(ty - AYAK);
            if (say >= 100) bas = false; if (bas && basladi && tv < .5f && vurT > .16f)
            {
                vurT = 0; solAyak = !solAyak; if (f < .42f) { say++; float k = f < .13f ? 1 : f < .27f ? .86f : .7f; tv = Mathf.Sqrt(2 * g * 1.18f) * k; yanV = -yan * 1.1f; hizK = 1 + Mathf.Min(say, 70) * .0125f; Ses.Cal("topSek", .7f); Kopru.Titret(12); if (f < .13f && say % 5 == 0) Konusma.Balon(() => Oyuncu.Yer - Vector3.up * .3f, G.Sec("Tertemiz!", "Bilek!", "Yapıştı!"), .8f); if (say % 10 == 0) { Ses.Cal("tezahurat", .8f); Arayuz.KisaMesaj(say + "! Durma!", 1); } } else Ses.Cal("iska", .6f);
            }
            don = Quaternion.AngleAxis(dt * 260, new Vector3(1, .3f, 0)) * don; Oyuncu.ozel = Poz.Sektir; Oyuncu.ozelAyar = new PozAyar { q = Mathf.Clamp01(1 - vurT / .32f), sol = solAyak }; float h = Oyuncu.y; top.Koy(x + (solAyak ? .1f : -.1f) * Mathf.Clamp01(1 - ty) + yan, h + ty, z - .42f, 0); top.m[0] = Matrix4x4.Rotate(don);
            Yaz("Sektirme · " + say, Q.rekor > 0 ? "Rekorun " + Q.rekor : "İlk denemen"); bool an = basladi && tv < 0 && f < .27f; Cubuk(an ? "VUR!" : "Top", Mathf.Clamp01(ty / 1.6f), an ? Arayuz.YES : Arayuz.SARI); Kam(new Vector3(x + .9f, h + 1.35f, z - (Arayuz.dikey ? 5 : 3.9f)), new Vector3(x, h + .95f, z), 42, 56);
            if (ty > .1f) return; Ses.Cal("topVur", .5f); bool rek = Rekor(say); Q.sayi += say; Bitir(Mathf.Min(90, say * 2), say >= 40 ? 6 : say >= 15 ? 4 : say >= 5 ? 2 : 1, say + " kere sektirdin", say >= 100 ? "Yüz oldu, top kendisi yere indi. Saygıdan." : say >= 40 ? "Kaleci Orhan defterini çıkardı, adını yanlış yazdı." : rek && say > 5 ? "Yeni rekorun. Top da memnun." : say < 5 ? "Top yuvarlak, bahane hazır." : "Ayağın ısındı, bir daha dene.", say >= 5);
        }
    }

    /// Denizde taş sektirme: gücü ayarla at, taş suya her değdiğinde basarsan bir daha seker.
    public sealed class TasSektir : Oyuncak
    {
        const int HAK = 3; Nesne tas; Vector3 p, v; int hak, sek, enIyi, son = -1; float bekT, basT = 9; bool ucus, batti;
        public TasSektir() { id = "tas"; ad = "Taş sektirme"; alt = "Kumsalın ucunda. Suya değdikçe bas."; ikon = Ikon.dalga; basla = "Taş sektir"; x = -14; z = 132.6f; yon = 0; dugme = "At"; dugmeIkon = Ikon.dalga; }
        public override void Kur() { var y = new Yapi { kemik = 0 }; y.Kure(0, 0, 0, .11f, .035f, .09f, 0x7d7f86, new Ay { s = 9, t = 6 }); tas = new Nesne("Tas", y.Ag("Tas", 1)) { Acik = false }; }
        protected override void Basladi() { hak = HAK; enIyi = 0; ucus = false; bekT = 0; Arayuz.Mesaj("Taş sektirme", "Gücü sarının sonunda bırak. Taş suya değdiği an " + Tusu + ".", ikon, 5, null); }
        protected override void Kapandi() => tas.Acik = false;
        protected override void Oyna(float dt)
        {
            float h = Zemin(x, z); basT += dt; if (Bas()) basT = 0; if (ucus && oto && p.y < DENIZ + .12f && v.y < 0 && sek < 9) basT = 0; if (!ucus)
            {
                Oyuncu.ozel = Poz.Firlat; Oyuncu.ozelAyar = new PozAyar { q = guc * .45f }; Yaz("Taş sektirme", hak + " taşın var" + (enIyi > 0 ? " · En iyi " + enIyi : "")); if (guc > 0) Cubuk("Güç", guc, guc > .95f ? Arayuz.KIR : guc > .75f ? Arayuz.YES : Arayuz.SARI); if ((bekT -= dt) < 0 && t > .5f && Gucle(dt, .8f, .9f)) { hak--; ucus = true; batti = false; sek = 0; bekT = 0; float k = guc > .97f ? .7f : guc; p = new Vector3(x + .3f, h + .9f, z + .5f); v = new Vector3(G.Ras(-.4f, .4f), 1, 7 + k * 9); guc = 0; tas.Acik = true; basT = 9; Ses.Cal("iska", .9f); }
            }
            else
            {
                Oyuncu.ozelAyar = new PozAyar { q = 1 }; Yaz(sek == 0 ? "Gidiyor…" : sek + " sekme", batti ? null : "Suya değince bas!");
                if (!batti)
                {
                    v.y -= 9 * dt; p += v * dt; if (p.y < DENIZ + .03f && p.z > z + 1.5f && v.y < 0) { bool iyi = basT < .24f; basT = 9; sek++; Ses.Cal("tasSu", 1, p); Oyuncu.Sicrat(p.x, p.z, 5); Kopru.Titret(15); p.y = DENIZ + .03f; float k = iyi ? .95f : .72f; v = new Vector3(v.x, iyi ? Mathf.Max(1.5f, 2.5f - sek * .1f) : 1.35f, v.z * k); if (iyi) for (int i = 0; i < 6; i++) Oyun.parca.Ekle(p, new Vector3(G.Ras(-1f, 1), G.Ras(1.5f, 3), G.Ras(-1f, 1)), .6f, .1f, .02f, new Color32(255, 222, 110, 255), .9f, 6, 2); if (v.z < 4.4f || sek >= 20) { batti = true; bekT = 1.1f; Ses.Cal("su", .5f, p); tas.Acik = false; } }
                    tas.Koy(p.x, p.y, p.z, t * 14); tas.Yaz(dt);
                }
                else if ((bekT -= dt) <= 0) { ucus = false; bekT = .3f; enIyi = Mathf.Max(enIyi, sek); Arayuz.KisaMesaj(sek <= 2 ? "Plop. Balıklar kafasını tuttu." : sek + " sekme" + (sek >= 8 ? ". Karşı kıyı endişeli." : "."), sek >= 5 ? 1 : 0); if (hak <= 0) { Son(); return; } }
            }
            float ileri = ucus ? Mathf.Clamp(p.z - z - 3.5f, 0, 60) : 0; Kam(new Vector3(x + 1.5f + ileri * .06f, Mathf.Max(h, DENIZ) + 2.1f, z - 4.2f + ileri * .8f), new Vector3(x, DENIZ + .7f, z + 6 + ileri), 46, 62);
        }
        void Son() { int n = enIyi; bool rek = Rekor(n); Q.sayi += n; Bitir(n * 5, n >= 10 ? 5 : n >= 6 ? 3 : 1, "En iyi atışın: " + n + " sekme", n >= 10 ? "Taş hâlâ gidiyor olabilir." : rek && n > 3 ? "Yeni rekorun. Taş gurur duydu, battı." : "Yassı taş bul, yuvarlak laf atma.", n >= 5); }
    }
}
