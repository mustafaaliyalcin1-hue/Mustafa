using UnityEngine;
using static Mahalle.Harita;
using DU = Mahalle.Dunya;

namespace Mahalle
{
    /// Saklambaç: ada köyünün altı çocuğu beyaz evlerin köşelerine saklanır, sen ebesin.
    public sealed class Saklambac : Oyuncak
    {
        const int N = 6; static readonly string[] AD = { "Ege", "Defo", "Mavi", "Can", "Pelin", "Tuna" }; readonly Iskelet[] s = new Iskelet[N]; readonly Nesne[] n = new Nesne[N]; readonly Vector3[] yer = new Vector3[N]; readonly bool[] bul = new bool[N]; readonly float[] kosT = new float[N]; float sn, say, kikT; int bulunan;
        public Saklambac() { id = "saklambac"; ad = "Saklambaç"; alt = "Ada köyünde. Altı çocuk saklanır, sen ebesin."; ikon = Ikon.gozluk; basla = "Ebe ol"; x = 209; z = 293.4f; yon = 0; gezer = true; duzen = 'v'; dugme = "Sobele"; dugmeIkon = Ikon.el; yarim = "Oyunu bıraktın. Çocuklar akşama kadar saklandı."; }
        public override void Kur()
        {
            Rk[] ust = { 0xe07ab0, 0x3f9e5a, 0x2f7fae, 0xf0a02a, 0x8a5ab0, 0xc8402f }; for (int i = 0; i < N; i++) { s[i] = new Iskelet(); n[i] = new Nesne("Saklanan" + i, Insan.Ag(new Gorunus { ten = i % 2 == 0 ? 0xe6b48f : 0xd8a07a, sac = i % 3 == 0 ? 0x5a3a1c : 0x1d1410, sacTip = i is 1 or 2 or 4 ? "at" : "dik", ust = ust[i], alt = i % 2 == 0 ? 0x2b3a55 : 0x7a5230, ayak = 0xf6f4ee, kisaKol = true, kilo = .95f }), s[i].m) { Acik = false }; n[i].t.localScale = Vector3.one * .7f; } Test.Deger("saklambacbul", () => bulunan); Test.Ekle("saklambacgit", a => { var q = yer[int.Parse(a[1])]; Oyuncu.Isinla(q.x + Mathf.Sin(q.y + .45f) * 2.6f, q.z + Mathf.Cos(q.y + .45f) * 2.6f, q.y + Mathf.PI); });
        }
        protected override void Basladi()
        {
            sn = 95; say = 3; kikT = 6; bulunan = 0; Sakla(); Arayuz.Mesaj("Saklambaç", "Yüzünü duvara dön, say! Sonra köşelere bak, bulunca " + Tusu + ". Kıkırdayanı dinle.", ikon, 5.5f, null);
        }
        /// Çocukların yerini seçer: duvar dibinde, birbirinden ayrı, ebenin görmediği köşeler. (Ulaşım denemesi de çağırır.)
        internal Vector3[] Sakla()
        {
            for (int i = 0; i < N; i++)
            {
                bul[i] = false; kosT[i] = 0; float eniyi = -1; for (int d = 0; d < 260; d++)
                {
                    float px = G.Ras(176f, 241f), pz = G.Ras(251f, 349f), ax = px, az = pz; if (Hip(px - x, pz - z) < 13 || Carp(ref ax, ref az, .34f) != default || ax != px || az != pz || Mathf.Abs(Yuk(px, pz) - Zemin(px, pz)) > .3f) continue; float uz = 99; for (int j = 0; j < i; j++) uz = Mathf.Min(uz, Hip(px - yer[j].x, pz - yer[j].z)); if (uz < 9) continue; int dv = 0; float dy = 0; for (int q = 0; q < 8; q++) { float a = q * TAU / 8; if (Isin(new Vector3(px, Yuk(px, pz) + .8f, pz), new Vector3(px + Mathf.Sin(a) * 1.5f, Yuk(px, pz) + .8f, pz + Mathf.Cos(a) * 1.5f)) < 1) dv++; else dy = a; }
                    float puan = (dv is >= 2 and <= 5 ? 3 : dv == 1 ? 1 : 0) + (Isin(new Vector3(x, Yuk(x, z) + 1.6f, z), new Vector3(px, Yuk(px, pz) + .9f, pz)) < 1 ? 2 : 0); if (puan > eniyi) { eniyi = puan; yer[i] = new Vector3(px, dy, pz); if (puan >= 5) break; }
                }
                n[i].Acik = Aktif;
            }
            return yer;
        }
        protected override void Kapandi() { foreach (var q in n) q.Acik = false; }
        protected override void Oyna(float dt)
        {
            if (say > 0) { say -= dt; Oyuncu.vx = Oyuncu.vz = 0; Oyuncu.ozel = Poz.El; Yaz("Saklambaç", Mathf.CeilToInt(say) + "... Gözler kapalı!"); if (say <= 0) { Oyuncu.ozel = null; Ses.Cal("duduk", .6f); Konusma.Balon(() => Oyuncu.Yer, "Önüm arkam sobe!", 2); } }
            else sn -= dt; int en = -1; float eu = 1e9f; for (int i = 0; i < N; i++)
            {
                if (bul[i]) { kosT[i] += dt; if (kosT[i] > 6) { n[i].Acik = false; continue; } } float u = G.Uzak(yer[i].x, yer[i].z); if (!bul[i] && u < eu) { eu = u; en = i; } if (bul[i] && kosT[i] > .8f) { var d = new Vector2(x - yer[i].x, z - yer[i].z); if (d.magnitude > 1.5f) { d = d.normalized * 3.6f * dt; float ax = yer[i].x + d.x, az = yer[i].z + d.y; Carp(ref ax, ref az, .3f); yer[i] = new Vector3(ax, Mathf.Atan2(d.x, d.y), az); } }
                n[i].Acik = Gor(yer[i].x, yer[i].z, 60); if (!n[i].Acik) continue; bool kos = bul[i] && kosT[i] > .8f; s[i].Uygula(bul[i] && !kos ? Poz.Alkis : kos ? Poz.Yuru : Poz.Comel, dt, new PozAyar { hiz = kos ? 3.6f : 0 }); n[i].Koy(yer[i].x, Yuk(yer[i].x, yer[i].z), yer[i].z, yer[i].y); n[i].Yaz(dt);
            }
            if (say <= 0 && en >= 0) { if ((kikT -= dt) <= 0) { kikT = Mathf.Lerp(3, 7, eu / 50); int e = en; Ses.Cal("kahkaha", .55f, Yer(yer[e].x, yer[e].z, 1)); if (eu < 26) Konusma.Balon(() => Yer(yer[e].x, yer[e].z, -.45f), G.Sec("Hihihi!", "Şşşt!", "Beni bulamaz ki!"), 1.4f); } if (oto) { if (eu > 1.6f) { var h = new Vector2(yer[en].x, yer[en].z); if (eu > 3) { Kamera.yaw = Mathf.Atan2(h.x - Oyuncu.x, h.y - Oyuncu.z); Girdi.sYon = new Vector2(0, 1); Girdi.sKos = true; if (t % 6 > 4.6f) Oyuncu.Isinla(h.x, h.y + .6f, 0); } else Oyuncu.Isinla(h.x, h.y, 0); } } if (eu < 2.1f && (oto || Bas())) { bul[en] = true; bulunan++; sn += 4; Ses.Cal("iyi", .9f); Ses.Cal("kahkaha", .6f); Kopru.Titret(30); Arayuz.KisaMesaj("Sobe " + AD[en] + "! " + G.Sec("Ayakkabısı dışarıdaydı.", "Kıkırdamasa bulamazdın.", "Hile var diyor, yok."), 1); if (bulunan >= N) { Son(); return; } } else if (Bas() && eu > 2.1f) { sn -= 2; Arayuz.KisaMesaj(G.Sec("Boş köşeyi sobeledin.", "Orada bir kedi vardı, alındı."), 2); } }
            if (say <= 0) Yaz("Saklambaç · " + bulunan + "/" + N, (eu < 6 ? "Çok yakında!" : eu < 14 ? "Yakında biri var" : eu < 28 ? "Uzaktan bir kıkırtı" : "Ses yok") + " · " + Mathf.CeilToInt(Mathf.Max(0, sn)) + " saniye"); if (Hip(Oyuncu.x - 209, Oyuncu.z - 300) > 72) { Isler.Iptal("Köyden çıktın. Çocuklar kazandı sayılır."); return; } if (sn <= 0) Son();
        }
        void Son() { int b = bulunan; bool r = Rekor(b); Q.sayi += b; Bitir(b * 9 + (b >= N ? 15 : 0), b >= N ? 6 : b >= 3 ? 3 : 1, b >= N ? "Hepsini buldun!" : b + " çocuk buldun", b >= N ? "Şimdi sıra sende. Saklan bakalım, o boyla." : r ? "Yeni rekorun. Ebelik yakıştı." : "Kalanlar akşam ezanında çıktı.", b >= 3); }
    }

    /// Anten: Hatice Hala'nın damındaki anteni çevir, kanalı bul, tut. Üç kanal.
    public sealed class Anten : Oyuncak
    {
        const int N = 3; static readonly string[] KANAL = { "Haberler", "Dizi", "Maç" }; Nesne anten, tv; float a, av, hedef, hiz, sinyal, tut, sn, bagT; int no; bool vardi;
        public Anten() { id = "anten"; ad = "Anten ayarı"; alt = "Kestane Sokak'ta. Çevir, \"Geldi!\" sesini bekle, tut."; ikon = Ikon.tv; basla = "Anteni ayarla"; x = 30; z = -39.8f; yon = 0; dugme = "Sabitle"; dugmeIkon = Ikon.kilit; yarim = "Anteni bıraktın. Hala karıncalı ekrana bakıyor."; }
        public override void Kur()
        {
            var p = Kapak.Bos(new Vector2(x, z)); x = p.x; z = p.y; var y = new Yapi { kemik = 0 }; y.Silindir(0, .06f, 0, .3f, .34f, .12f, 12, 0x5a5f66); y.Boru(0, 0, 0, 0, 2.6f, 0, .035f, 0x8b9097, 7); foreach (int e in IKI) y.Boru(e * .5f, .02f, .3f, 0, 1.4f, 0, .015f, 0x8b9097, 4); y.kemik = 1; y.Boru(0, 0, -.5f, 0, 0, 1.1f, .022f, 0xb9bec4, 5); for (int i = 0; i < 7; i++) { float w = .62f - i * .055f; y.Boru(-w, 0, -.42f + i * .24f, w, 0, -.42f + i * .24f, .013f, 0xb9bec4, 4); } y.Kutu(0, -.05f, 0, .1f, .12f, .16f, 0x23252b); anten = new Nesne("Anten", y.Ag("Anten", 1));
            y = new Yapi { kemik = 0 }; y.Kutu(0, .3f, 0, .7f, .6f, .5f, 0x7a4a26); y.Kutu(0, .92f, 0, .78f, .62f, .5f, 0x3b2a20); y.Kutu(-.08f, .93f, .252f, .52f, .44f, .01f, 0x101418); y.Kutu(.29f, 1.05f, .255f, .1f, .1f, .02f, 0xd8c08a); y.kemik = 1; y.Isik(1, 0); for (int i = 0; i < 5; i++) y.Kutu(-.08f, .75f + i * .09f, .26f, .5f, .075f, .005f, new Rk[] { 0x3f9e5a, 0x4fae6a, 0x8ad0ff, 0xf6f4ee, 0x6ab8e8 }[i]); y.kemik = 2; for (int i = 0; i < 46; i++) y.Kutu(-.08f + (i * i * 7 % 47 - 23) * .0104f, .73f + (i * 19 + i / 3 * 7) % 41 * .0098f, .262f, .045f, .016f, .004f, i % 2 == 0 ? 0xd8dde2 : 0x5a5f66); tv = new Nesne("AntenTv", y.Ag("AntenTv", 1)); Test.Deger("antenno", () => no); Test.Deger("antensinyal", () => sinyal);
        }
        public override void Dunya(float dt)
        {
            bool g = Gor(x, z, 80); anten.Acik = tv.Acik = g; if (!g) return; if (!Aktif) { sinyal = .3f; a = Mathf.Sin(Time.time * .2f) * .6f; } float h = Zemin(x, z); anten.Koy(x - .55f, Zemin(x - .55f, z + 1.1f), z + 1.1f, 0); anten.m[1] = Matrix4x4.TRS(new Vector3(0, 2.5f, 0), Quaternion.Euler(0, a * Mathf.Rad2Deg, 0), Vector3.one); anten.Yaz(dt); tv.Koy(x + .75f, Zemin(x + .75f, z + 1.3f), z + 1.3f, Mathf.PI + .15f); float s = Aktif ? sinyal : .3f; tv.m[1] = s > .55f && Random.value < s * 1.3f ? Matrix4x4.identity : Matrix4x4.zero; tv.m[2] = Random.value > s - .05f ? Matrix4x4.Translate(new Vector3(0, G.Ras(-.012f, .012f), 0)) : Matrix4x4.zero; tv.Yaz(dt);
        }
        protected override void Basladi() { no = 0; a = 0; av = 0; tut = 0; sn = 60; bagT = 0; vardi = false; Yeni(); Arayuz.Mesaj("Anten ayarı", "Sağ sol ile çevir. Sinyal yeşilken tut, rüzgâr kaydırır. Üç kanal bul.", ikon, 5.5f, null); }
        void Yeni() { float e = a; do hedef = G.Ras(-2.6f, 2.6f); while (Mathf.Abs(hedef - e) < 1); hiz = 0; tut = 0; }
        protected override void Oyna(float dt)
        {
            sn -= dt; bagT -= dt; float g = Girdi.yon.x; if (oto) g = Mathf.Clamp((hedef - a) * 3 - av * .6f, -1, 1); av += (g * 1.5f - av) * dt * 5; hiz += (Mathf.Sin(t * .9f + no) * .22f * (1 + no * .5f) - hiz) * dt * 2; a = Mathf.Clamp(a + (av + hiz * .5f) * dt, -3, 3); hedef = Mathf.Clamp(hedef + Mathf.Sin(t * .6f) * .05f * dt, -2.8f, 2.8f); float f = Mathf.Abs(a - hedef); sinyal = Mathf.Clamp01(1.04f - f / .85f); bool var_ = sinyal > .82f; if (var_ != vardi && bagT <= 0) { vardi = var_; bagT = .8f; Konusma.Balon(() => new Vector3(x + 2.1f, Zemin(x, z) + .1f, z + 1.6f), var_ ? G.Sec("Geldi! Geldi!", "Dur dur, kıpırdama!", "Aha geldi!") : G.Sec("Gitti!", "Karıncalandı yine!", "Geri çevir, geri!"), 1.2f); Ses.Cal(var_ ? "iyi" : "hata", .4f); } if ((cizT -= dt) <= 0) { cizT = .32f; if (sinyal < .8f) Ses.Cal("cizirti", .5f * (1 - sinyal)); }
            tut = var_ ? tut + dt : Mathf.Max(0, tut - dt * .7f); if (tut >= 2.6f) { no++; Q.sayi++; Ses.Cal("alkis", .7f); Isilti(new Vector3(x - .55f, Zemin(x, z) + 2.5f, z + 1.1f), new Color32(140, 230, 160, 255), 14, 2); Arayuz.KisaMesaj(KANAL[no - 1] + " geldi! " + G.Sec("Hala börek açıyor.", "Komşular da izliyor.", "Anten bile şaşırdı."), 1); if (no >= N) { Son(); return; } Yeni(); }
            Oyuncu.ozel = Poz.El; Oyuncu.hedefYon = 0; float h = Zemin(x, z); Kam(new Vector3(x + .9f, h + 2.35f, z - (Arayuz.dikey ? 4.7f : 3)), new Vector3(x + .1f, h + 1.65f, z + 1.2f), 50, 62); Cubuk(var_ ? "Tut! " + Mathf.CeilToInt(Mathf.Max(0, 2.6f - tut)) : sinyal > .3f ? "Görüntü var gibi" : "Karıncalı", var_ ? .82f + tut / 2.6f * .18f : sinyal, var_ ? Arayuz.YES : sinyal > .3f ? Arayuz.SARI : Arayuz.KIR); Yaz("Anten · " + (no + 1) + ". " + KANAL[Mathf.Min(no, N - 1)], Mathf.CeilToInt(Mathf.Max(0, sn)) + " saniye"); if (sn <= 0) Son();
        }
        float cizT;
        void Son() { int k = no, m = Mathf.Max(0, Mathf.RoundToInt(sn)); bool r = Rekor(k * 100 + m); Bitir(k * 14 + (k >= N ? m / 2 : 0), k >= N ? 5 : 1, k >= N ? "Üç kanal da net" : k + " kanal buldun", k >= N ? "Hala dizinin sonunu sana anlattı. Sormamıştın." : r ? "Yeni rekorun. Uydu şirketi tedirgin." : "Karıncalı yayın da yayındır.", k >= 2); }
    }

    /// Gazete dağıtımı: motorla mahalleyi dolaş, evlerin önünden geçerken gazeteyi fırlat.
    public sealed class Gazete : Oyuncak
    {
        const int N = 8; static readonly string[] EV = { "Şifa Eczanesi", "Dut Sokak", "Kestane Sokak", "Çınarlı Sokak", "Zirve Apartmanı", "Seyir Sokak", "Yokuşbaşı Sokak", "Teras Sokak", "Park", "Sahil iskelesi", "Balıkçı barınağı", "Midyeci" }; readonly System.Collections.Generic.List<Adres> liste = new System.Collections.Generic.List<Adres>(); Nesne gz; Nokta nk; Vector3 p, v, hed; bool ucuyor; int no, para; float sn, tam;
        public Gazete() { id = "gazete"; ad = "Gazete dağıtımı"; alt = "Kırtasiyenin önünde, motorla. Sekiz adres, durmadan fırlat."; ikon = Ikon.liste; basla = "Gazeteleri al"; x = -6.4f; z = 13.2f; gezer = true; motorlu = true; duzen = 'y'; dugme = "Fırlat"; dugmeIkon = Ikon.liste; yarim = "Gazeteler çantada kaldı. Yarın dünün haberi olacak."; }
        public override void Kur()
        {
            var y = new Yapi { kemik = 0 }; y.Silindir(0, 0, 0, .06f, .06f, .34f, 10, 0xf1ece0, new Ay { don = new Vector3(Mathf.PI / 2, 0, 0) }); y.Silindir(0, 0, 0, .064f, .064f, .05f, 10, 0xc8402f, new Ay { don = new Vector3(Mathf.PI / 2, 0, 0) }); gz = new Nesne("Gazete", y.Ag("Gazete", 1)) { Acik = false }; nk = new Nokta { x = 9999, z = 9999, r = 10, motorda = true, yazi = () => Aktif && !ucuyor && no < liste.Count ? "Gazeteyi fırlat" : null, fn = At }; Kisiler.NoktaEkle(nk);
            y = new Yapi { kemik = 0 }; for (int i = 0; i < 9; i++) y.Kutu((i % 3 - 1) * .02f, .04f + i * .075f, (i % 2) * .02f, .42f, .07f, .32f, i % 3 == 0 ? 0xe6dfcf : 0xf1ece0); y.Boru(-.22f, .7f, 0, .22f, .7f, 0, .012f, 0xc8402f, 4); yigin = new Nesne("GazeteYigin", y.Ag("GazeteYigin", 1)); Test.Deger("gazeteno", () => no); Test.Ekle("gazetegit", a => { if (!Aktif || no >= liste.Count) return; var q = liste[no]; if (Oyuncu.mod == Mod.Yaya) Oyuncu.Isinla(q.x, q.z, 0); else { Motor.Getir(q.x + 3, q.z, 0); Oyuncu.x = q.x + 3; Oyuncu.z = q.z; } At(); });
        }
        Nesne yigin; public override void Dunya(float dt) { yigin.Acik = Gor(x, z, 60); if (yigin.Acik) { yigin.Koy(x + 1.2f, Zemin(x + 1.2f, z + .5f), z + .5f, .3f); yigin.Yaz(dt); } }
        protected override void Basladi() { liste.Clear(); var h = new System.Collections.Generic.List<Adres>(); foreach (var q in Adresler) if (System.Array.IndexOf(EV, q.ad) >= 0) h.Add(q); var c = new Vector2(x, z); while (liste.Count < N && h.Count > 0) { Adres e = default; float eu = 1e9f; foreach (var q in h) { float u = Hip(q.x - c.x, q.z - c.y) * G.Ras(.8f, 1.3f); if (u < eu) { eu = u; e = q; } } h.Remove(e); liste.Add(e); c = new Vector2(e.x, e.z); } no = para = 0; sn = 175; ucuyor = false; Sira(); Arayuz.Mesaj("Gazete dağıtımı", "İşaretli adresin önünden geçerken " + (Girdi.mobil ? "Fırlat düğmesine bas" : Girdi.TusAd(Tus.Etk) + " tuşuna bas") + ". Yakından atılan daha çok kazandırır.", ikon, 6, null); }
        void Sira() { if (no < liste.Count) { var q = liste[no]; nk.x = q.x; nk.z = q.z; Hedef.Koy(q.x, q.z, q.ad); } else { nk.x = nk.z = 9999; } }
        protected override void Kapandi() { gz.Acik = false; Hedef.Sil(); nk.x = nk.z = 9999; }
        void At() { if (!Aktif || ucuyor || no >= liste.Count) return; var q = liste[no]; float u = G.Uzak(q.x, q.z); tam = Mathf.InverseLerp(10, 3, u); float dg = q.z > 0 && q.z < 20 ? q.z > 10 ? 1 : -1 : q.z > 60 ? -1 : 1; hed = new Vector3(q.x + G.Ras(-1f, 1) * (1 - tam) * 2, 0, q.z + dg * 2.2f); hed.y = Zemin(hed.x, hed.z) + .1f; p = Oyuncu.Yer + Vector3.up * 1.4f; const float S = .75f; v = (hed - p) / S + Vector3.up * (.5f * 9.8f * S); ucuyor = true; gz.Acik = true; Ses.Cal("iska", .8f); Kopru.Titret(20); }
        protected override void Oyna(float dt)
        {
            sn -= dt; if (ucuyor) { v.y -= 9.8f * dt; p += v * dt; gz.t.SetPositionAndRotation(p, Quaternion.Euler(t * 500, t * 220, 0)); gz.Yaz(dt); if (p.y <= hed.y && v.y < 0) { ucuyor = false; no++; int m = 8 + Mathf.RoundToInt(tam * 9); para += m; sn += 5; Q.sayi++; Ses.Cal("tahtaKalk", .7f); Ses.Cal(tam > .7f ? "iyi" : "sec", .7f); Oyuncu.Toz(p.x, hed.y, p.z, .2f, 1); Arayuz.KisaMesaj((tam > .7f ? G.Sec("Paspasın tam ortası!", "Kapının eşiğine!", "Manşet yukarı düştü!") : G.Sec("Saksıya geldi, saksı okuyor.", "Çatıya yakın bir yer. Olur.", "Köpek aldı, spor sayfasını sevdi.")) + " +" + m + " TL", tam > .7f ? 1 : 0); if (no >= liste.Count) { Son(); return; } Sira(); } }
            if (oto && !ucuyor && t % 1.2f < dt && no < liste.Count) At(); if (no < liste.Count) Yaz("Gazete · " + no + "/" + liste.Count, liste[no].ad + " · " + Mathf.RoundToInt(G.Uzak(liste[no].x, liste[no].z)) + " m · " + Mathf.CeilToInt(Mathf.Max(0, sn)) + " sn"); if (sn <= 0) Son();
        }
        void Son() { int k = no; bool r = Rekor(para); Bitir(para + (k >= N ? 20 : 0), k >= N ? 6 : k >= 4 ? 3 : 1, k + " gazete dağıttın", k >= N ? "Bütün mahalle aynı haberi konuşuyor: Sen." : r ? "Yeni rekorun. Bilek de manşet oldu." : "Kalan gazetelere balık sarıldı.", k >= 4); }
    }
}
