using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    /// Manavda karpuz seçme: sağa sola geç, kısa bas vur, basılı tut kes. Tok ses olgun, tın ses ham, boğuk ses geçkin.
    public sealed class Karpuz : Oyuncak
    {
        const int N = 5; Nesne tez, kar, dilim; readonly int[] tur = new int[N]; int sec_, vurus, kesilen; float bas, kesT, titT; bool basili; static readonly string[][] SESLER = { new[] { "TOK TOK", "TOK!" }, new[] { "TIN TIN", "TINN" }, new[] { "PUF PUF", "PIF" } };   // tur: 0 olgun, 1 ham, 2 geçkin
        public Karpuz() { id = "karpuz"; ad = "Karpuz seçme"; alt = "Manav Naim'de. Tok sesi bul, kes."; ikon = Ikon.karpuz; basla = "Karpuz seç"; ucret = 20; x = 90.8f; z = 6.9f; yon = Mathf.PI; dugme = "Vur / kes"; dugmeIkon = Ikon.karpuz; yarim = "Karpuzlar seçilmeden kaldı. Naim'e göre zaten seçme."; }
        float TZ => z - 1.35f;
        public override void Kur()
        {
            var y = new Yapi { kemik = 0 }; y.Kutu(0, .32f, 0, 2.3f, .64f, .7f, 0x9a6236, new Ay { ust = 0x6fae5a }); for (int i = 0; i < 4; i++) y.Kutu(0, .1f + i * .15f, .352f, 2.32f, .09f, .02f, i % 2 == 0 ? 0xb98a5a : 0xa8713f); foreach (int e in IKI) y.Kutu(e * 1.12f, .36f, .3f, .08f, .72f, .1f, 0x7a4a26); y.Kutu(0, .92f, -.3f, .5f, .34f, .03f, 0xf6f1e4); tez = new Nesne("KarpuzTezgah", y.Ag("KarpuzTezgah", .5f)); KutuEkle(x - 1.2f, TZ - .4f, x + 1.2f, TZ + .4f, Zemin(x, TZ) + 1);
            y = new Yapi { parlak = .35f }; for (int i = 0; i < N; i++) { y.kemik = i; float b = .185f + (i * 7 % 3) * .012f; y.Kure(0, 0, 0, b, b * .94f, b * 1.12f, 0x2f7a34, new Ay { s = 16, t = 10 }); for (int k = 0; k < 9; k++) { float a = k * TAU / 9; Vector3 P(float u) => new Vector3(Mathf.Sin(a) * Mathf.Sin(u) * b * 1.008f, Mathf.Cos(a) * Mathf.Sin(u) * b * .95f, Mathf.Cos(u) * b * 1.13f); for (int q = 1; q < 6; q++) y.Boru(P(q * Mathf.PI / 7), P((q + 1) * Mathf.PI / 7), .014f, 0x174d22, 4); } y.Boru(0, b * .3f, b * 1.05f, .03f, b * .5f, b * 1.25f, .012f, 0x8a7a3a, 4); } kar = new Nesne("Karpuzlar", y.Ag("Karpuzlar", .5f));
            y = new Yapi(); for (int i = 0; i < 3; i++) { Rk ic = i == 0 ? 0xe0303a : i == 1 ? 0xf3d9cf : 0xa8433f; y.kemik = i; foreach (int e in IKI) y.At(e * .2f, 0, 0, new Vector3(0, 0, e * -1.15f), () => { y.Silindir(0, -.02f, 0, .155f, .19f, .13f, 18, 0x2f7a34, new Ay { ust = 0xe9f2cf }); y.Silindir(0, .052f, 0, .168f, .168f, .012f, 18, ic); for (int k = 0; k < 10; k++) { float a = k * 2.4f, r = .03f + .012f * k; y.Kure(Mathf.Sin(a) * r, .06f, Mathf.Cos(a) * r, .009f, .005f, .013f, i == 1 ? 0xf6f1e4 : 0x1d1410, new Ay { s = 4, t = 3 }); } }); } dilim = new Nesne("KarpuzDilim", y.Ag("KarpuzDilim", .5f)) { Acik = false }; Karistir(); Test.Deger("karpuzdogru", () => System.Array.IndexOf(tur, 0));
        }
        void Karistir() { int d = Random.Range(0, N); for (int i = 0; i < N; i++) tur[i] = i == d ? 0 : 1 + Random.Range(0, 2); }
        public override void Dunya(float dt)
        {
            tez.Acik = kar.Acik = Gor(x, TZ, 60); if (!tez.Acik) return; float h = Zemin(x, TZ); tez.Koy(x, h, TZ, 0); tez.Yaz(dt); kar.Koy(x, h + .8f, TZ + .04f, 0); titT -= dt;
            for (int i = 0; i < N; i++) { bool s = Aktif && i == sec_; kar.m[i] = Aktif && kesT > 0 && i == kesilen ? Matrix4x4.zero : Matrix4x4.TRS(new Vector3((i - 2) * -.43f, s ? .07f + .02f * Mathf.Sin(t * 5) : 0, s ? .06f : 0), Quaternion.Euler(0, i * 37, s && titT > 0 ? Mathf.Sin(titT * 70) * 7 : 0), Vector3.one * (s ? 1.12f : 1)); } kar.Yaz(dt);
        }
        protected override void Basladi() { Karistir(); sec_ = 2; vurus = 4; bas = kesT = 0; basili = true; Arayuz.Mesaj("Seçme karpuz", "Sağ sol ile geç. " + Tusu + ": kısa bas vur, basılı tut kes. Dört vuruş hakkın var.", ikon, 6, null); Konusma.Balon(NAIM, "Seçme diyorum, hepsi seçme!", 2); }
        System.Func<Vector3> NAIM => () => new Vector3(95.6f, Zemin(95.6f, 4.35f), 4.35f);
        protected override void Kapandi() => dilim.Acik = false;
        protected override void Oyna(float dt)
        {
            float h = Zemin(x, TZ); Kam(new Vector3(x, h + (Arayuz.dikey ? 3.3f : 2.8f), z + (Arayuz.dikey ? 1.2f : .8f)), new Vector3(x, h + .66f, TZ - .05f), 42, 70); Oyuncu.ozel = Poz.Bekle; Yaz("Karpuz seç", vurus > 0 ? vurus + " vuruş hakkın var" : "Vuruş bitti, kes artık");
            if (kesT > 0) { kesT -= dt; dilim.Koy(x + (kesilen - 2) * -.43f, h + .86f, TZ + .1f, 0); for (int i = 0; i < 3; i++) dilim.m[i] = i == tur[kesilen] ? Matrix4x4.identity : Matrix4x4.zero; dilim.Yaz(dt); if (kesT <= 0) Son(); return; }
            int y = Yatay(); bool tut = Girdi.ates; if (oto) { y = 0; sec_ = System.Array.IndexOf(tur, 0); tut = t > .8f; if (t < .8f) basili = false; } if (y != 0) { sec_ = Mathf.Clamp(sec_ + y, 0, N - 1); Ses.Cal("tik"); bas = 0; }
            if (!tut) { if (basili && bas > 0 && bas < .4f) Tikla(); basili = false; bas = 0; } else if (!basili) { basili = true; bas = .001f; } else if (bas > 0) { bas += dt; if (bas > .22f) Cubuk("Kes", (bas - .22f) / .55f, Arayuz.KIR); if (bas > .77f) { kesilen = sec_; kesT = 2; dilim.Acik = true; Ses.Cal("tahtaKalk", .8f); Ses.Cal("karpuzTok", .8f); Kopru.Titret(40); for (int i = 0; i < 12; i++) Oyun.parca.Ekle(new Vector3(x + (sec_ - 2) * -.43f, h + .9f, TZ + .1f), new Vector3(G.Ras(-1.2f, 1.2f), G.Ras(.6f, 1.8f), G.Ras(-.2f, 1.2f)), .6f, .05f, .02f, tur[sec_] == 1 ? new Color32(243, 217, 207, 255) : new Color32(226, 58, 66, 255), .9f, 6); } }
        }
        void Tikla()
        {
            if (vurus <= 0) { Arayuz.KisaMesaj("Naim: \"Karpuz davul değil, kes artık!\"", 2); Ses.Cal("iska", .5f); return; } vurus--; titT = .25f; int k = tur[sec_]; Ses.Cal(k == 0 ? "karpuzTok" : k == 1 ? "karpuzTin" : "karpuzPuf"); Kopru.Titret(15); float px = x + (sec_ - 2) * -.43f; Konusma.Balon(() => new Vector3(px, Zemin(x, TZ) - .85f, TZ), G.Sec(SESLER[k]), 1.3f);
        }
        void Son() { int k = tur[kesilen]; if (k == 0) { Q.sayi++; Rekor(1 + vurus); Yasam.Ye(12, 16, 0); Bitir(55 + vurus * 10, 4, "Kan gibi!", "Naim yarısını geri aldı, parasını verdi. \"Seçmeyi biliyorsun\" dedi, içi acıyarak."); } else { Yasam.Ye(4, 8, 0); Bitir(0, 1, k == 1 ? "Kabak çıktı" : "Geçkinmiş", k == 1 ? "Naim: \"Kabak diye satardım, haberin olsaydı.\"" : "Naim: \"O karpuz değil, hatıra.\"", false); } }
    }

    /// Sahilde dondurmacı şakası: külah uzanıp kaçar. Gerçekten uzattığı an kap; erken davranan havayı tutar.
    public sealed class Dondurma : Oyuncak
    {
        const int IST = 3; static readonly Gorunus FIRUZ = new Gorunus { ten = 0xc58d62, sac = 0x1d1410, biyik = 3, sapka = "kasket", sapkaRenk = 0xa8202a, ust = 0xa8202a, tip = "yelek", ic = 0xf6f1e4, kravat = null, alt = 0x23252b, kilo = 1.2f }; static readonly string[] SAKA = { "Aldın mı? Alamadın!", "Külah burada, dondurma nerede?", "Yavaş, kolun kopacak!", "Az kalsın, çok kalsın!", "Bak kuş!" }, ALDI = { "Vay, eli çabuk!", "Bunu saymayalım mı?", "Çırağım ol!" };
        Nesne araba, kulah; Kisi firuz; int al, kacan, tur; float fazT, sure; Vector3 k; bool gercek; int faz;   // faz: 0 dolaşır, 1 uzanır, 2 açık kapı (kap!), 3 çekilir, 4 kapıldı
        public Dondurma() { id = "dondurma"; ad = "Dondurmacı şakası"; alt = "Sahilde Firuz Usta. Külahı üç kere kap."; ikon = Ikon.dondurma; basla = "Dondurma iste"; ucret = 15; x = 99; z = 120.4f; yon = 0; dugme = "Kap"; dugmeIkon = Ikon.dondurma; yarim = "Firuz Usta dondurmayı kendisi yedi."; }
        float FZ => z + 2.35f;
        public override void Kur()
        {
            float h = Zemin(x, FZ); firuz = Kisiler.Ekle("firuz", "Dondurmacı Firuz", FIRUZ, x, FZ, Mathf.PI); firuz.etiket = () => null; var y = new Yapi { kemik = 0 }; Rk r = 0xc8303f, b = 0xf6f1e4; y.Kutu(0, .55f, 0, 1.9f, .8f, .72f, r, new Ay { ust = 0xd9dde0 }); for (int i = 0; i < 9; i++) y.Kutu(-.84f + i * .21f, .55f, -.366f, .105f, .8f, .015f, b); y.parlak = .6f; Rk[] d = { 0xf4b8c8, 0xf6e6b4, 0x7a4a2c, 0xb9dca0 }; for (int i = 0; i < 4; i++) { y.Silindir(-.6f + i * .4f, .98f, .02f, .16f, .16f, .1f, 14, 0xc9ced3, new Ay { ust = d[i] }); y.Kure(-.6f + i * .4f, 1.02f, .02f, .13f, .06f, .13f, d[i]); } y.parlak = 0; foreach (int e in IKI) { y.Boru(e * .9f, .9f, .3f, e * .9f, 2.35f, .3f, .03f, 0xd8a53c, 6); y.Simit(e * .97f, .2f, 0, .2f, .035f, .035f, 16, 6, 0x2a2c30, new Vector3(0, 0, Mathf.PI / 2)); } for (int i = 0; i < 8; i++) { float X = -1.04f + i * .26f; Rk c = i % 2 == 0 ? r : b; y.Dort(new Vector3(X, 2.2f, -.65f), new Vector3(X, 2.5f, .45f), new Vector3(X + .26f, 2.5f, .45f), new Vector3(X + .26f, 2.2f, -.65f), c); y.Dort(new Vector3(X, 2.19f, -.65f), new Vector3(X + .26f, 2.19f, -.65f), new Vector3(X + .26f, 2.49f, .45f), new Vector3(X, 2.49f, .45f), c * .7f); y.Dort(new Vector3(X, 2.04f, -.651f), new Vector3(X, 2.2f, -.651f), new Vector3(X + .26f, 2.2f, -.651f), new Vector3(X + .26f, 2.04f, -.651f), c); } y.Simit(.55f, 2.02f, -.4f, .05f, .05f, .05f, 8, 5, 0xd8a53c);
            araba = new Nesne("DondurmaArabasi", y.Ag("DondurmaArabasi", .5f)); araba.Koy(x, h, FZ - .85f, 0); KutuEkle(x - 1, FZ - 1.25f, x + 1, FZ - .45f, h + 1.2f); y = new Yapi { kemik = 0 }; y.Silindir(0, .02f, 0, .055f, .012f, .2f, 10, 0xd9a05a); for (int i = 0; i < 3; i++) y.Kure((i - 1) * .032f, .15f + (i == 1 ? .055f : 0), 0, .055f, .055f, .055f, d[i]); y.kemik = 1; y.Boru(0, 0, 0, 0, 0, 1, .012f, 0xc9ced3, 6); kulah = new Nesne("Kulah", y.Ag("Kulah", 2)) { Acik = false }; k = Bekleme; Test.Deger("dondurmaal", () => al);
        }
        Vector3 Bekleme => new Vector3(x + .75f * Mathf.Sin(t * 2.6f), Zemin(x, FZ) + 1.62f + .28f * Mathf.Sin(t * 4.1f), FZ - .75f); Vector3 El => new Vector3(x + .12f, Zemin(x, z) + 1.32f, z + .52f);
        public override void Dunya(float dt) { araba.Acik = Gor(x, z, 80); if (araba.Acik) araba.Yaz(dt); }
        protected override void Basladi() { al = kacan = tur = 0; faz = 0; fazT = 1.5f; kulah.Acik = true; Konusma.Balon(firuz, "Gel gel, dondurma kaçmaz. Kaçıran benim!", 2.2f); Arayuz.Mesaj("Dondurmacı şakası", "Külah eline gerçekten gelince " + Tusu + ". Erken basma, şaka yapıyor.", ikon, 5, null); }
        protected override void Kapandi() { kulah.Acik = false; firuz.poz = Poz.Bekle; }
        protected override void Oyna(float dt)
        {
            fazT -= dt; bool bas = Bas(); if (oto) bas = faz == 2 && fazT < sure * .6f; float hz = Mathf.Min(1.6f, 1 + tur * .07f); Vector3 h = Bekleme; float yum = 7; string yz = "Sabret…"; Color32 rk = Arayuz.SARI; bool ters = false;
            switch (faz)
            {
                case 0: if (bas) Erken(); else if (fazT <= 0) { tur++; gercek = Random.value < .5f || tur % 4 == 0; faz = 1; fazT = sure = (gercek ? .45f : G.Ras(.35f, .8f)) / hz; } break;
                case 1: h = gercek ? El : Vector3.Lerp(Bekleme, El, .62f); yum = 13; if (bas) { Erken(); break; } if (fazT <= 0) { if (gercek) { faz = 2; fazT = sure = .62f / hz; Ses.Cal("kase", .8f); } else { faz = 3; fazT = .8f; Ses.Cal("iska", .8f); if (Random.value < .7f) Konusma.Balon(firuz, G.Sec(SAKA), 1.3f); } } break;
                case 2: h = El; yum = 20; yz = "KAP!"; rk = Arayuz.YES; if (bas) { al++; faz = 4; fazT = 1.1f; Q.sayi++; Ses.Cal("iyi"); Kopru.Titret(40); Konusma.Balon(firuz, G.Sec(ALDI), 1.3f); for (int i = 0; i < 10; i++) Oyun.parca.Ekle(El, new Vector3(G.Ras(-1f, 1), G.Ras(.5f, 1.8f), G.Ras(-1f, .3f)), .7f, .06f, .02f, new Color32(255, 190, 210, 255), .95f, 4, 2); } else if (fazT <= 0) { kacan++; faz = 3; fazT = .9f; Ses.Cal("kotu", .4f); Konusma.Balon(firuz, G.Sec("Uyudun mu?", "Eridi, geri aldım.", "Kaçtııı!"), 1.3f); } break;
                case 3: ters = true; h = Bekleme + Vector3.up * .3f; yum = 11; if (fazT <= 0) { faz = 0; fazT = G.Ras(.5f, 1.3f) / hz; } break;
                case 4: h = El + new Vector3(0, .15f, -.1f); yz = "Kaptın!"; rk = Arayuz.YES; if (fazT <= 0) { if (al >= IST) { Son(); return; } faz = 0; fazT = .8f / hz; } break;
            }
            if (faz != 4 && kacan >= IST) { Son(); return; }
            k = Vector3.Lerp(k, h, 1 - Mathf.Exp(-yum * dt)); var su = firuz.Yer + new Vector3(-.28f, 1.15f, -.35f); kulah.t.position = k; kulah.m[0] = Matrix4x4.Rotate(Quaternion.Euler(ters ? 180 * Mathf.Sin(Mathf.Clamp01(fazT / .8f) * Mathf.PI) : 0, 0, Mathf.Sin(t * 6) * 9)); var l = su - k; kulah.m[1] = faz == 4 ? Matrix4x4.zero : Matrix4x4.TRS(Vector3.zero, Quaternion.LookRotation(l), new Vector3(1, 1, l.magnitude)); kulah.Yaz(dt); Oyuncu.ozel = faz == 2 || faz == 4 || faz == 1 ? Poz.Kucak : Poz.Bekle;
            Cubuk(yz, faz == 2 ? fazT / sure : faz == 4 ? 1 : .5f + .3f * Mathf.Sin(t * 5), rk); Yaz("Külah · " + al + "/" + IST, kacan == 0 ? "Firuz Usta hazır" : kacan + " kere kaçırdın"); float y0 = Zemin(x, z); Kam(new Vector3(x + 1.35f, y0 + 1.85f, z - (Arayuz.dikey ? 2.6f : 1.7f)), new Vector3(x + .05f, y0 + 1.3f, FZ - .7f), 50, 62);
        }
        void Erken() { kacan++; faz = 3; fazT = .9f; Ses.Cal("iska"); Konusma.Balon(firuz, G.Sec("Havayı tuttun, afiyet olsun!", "Daha uzatmadım ki!", "O benim parmağım!"), 1.4f); }
        void Son() { bool ok = al >= IST; if (ok) { Yasam.Ye(8, 8, 4); Rekor(IST - kacan); } Bitir(ok ? 45 + (IST - kacan) * 15 : al * 6, ok ? 5 : 1, ok ? "Dondurma senin!" : "Firuz Usta kazandı", ok ? "Usta şapkasını çıkardı, altında bir külah daha varmış." : "Eline peçete verdi. Peçeteyi de iki kere kaçırdı.", ok); }
    }
}
