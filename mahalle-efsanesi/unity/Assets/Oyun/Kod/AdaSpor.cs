using UnityEngine;
using static Mahalle.Harita;
using DU = Mahalle.Dunya;

namespace Mahalle
{
    /// Trambolin: örtüye değdiğin an bas, daha yükseğe çık; havada yönle takla at, düz in.
    public sealed class Trambolin : Oyuncak
    {
        float h, v, aci, av, sn, sonT, enY; int takla, toplam, seri; bool bastim; float basT, yere;
        public Trambolin() { id = "trambolin"; ad = "Trambolin"; alt = "Adada, bağın köşesinde. Değerken bas, havada takla at."; ikon = Ikon.zipla; basla = "Trambolinde zıpla"; ucret = 5; x = DU.TRAM.x; z = DU.TRAM.y - 3.4f; yon = Mathf.PI; dugme = "Zıpla"; dugmeIkon = Ikon.zipla; yarim = "Trambolinden indin. Yer sertmiş, unutmuşsun."; }
        public override void Kur() { Test.Deger("trambolintakla", () => toplam); Test.Deger("trambolinyuk", () => enY); }
        protected override void Basladi() { h = 1; v = 0; aci = av = 0; sn = 45; takla = toplam = seri = 0; enY = 0; yere = 0; bastim = false; Arayuz.Mesaj("Trambolin", "Örtüye değerken " + Tusu + ": yükselirsin. Havada ileri geri takla attırır. Ayaküstü in.", ikon, 5.5f, null); }
        protected override void Kapandi() { birak = new Vector3(x, z, Mathf.PI); }
        protected override void Oyna(float dt)
        {
            float X = DU.TRAM.x, Z = DU.TRAM.y, y0 = Zemin(X, Z) + .78f; sn -= dt; if (Bas()) { bastim = true; basT = .22f; } if ((basT -= dt) <= 0) bastim = false;
            if (yere > 0) { yere -= dt; if (yere <= 0) { v = 5; h = .05f; aci = av = 0; } }
            else
            {
                v -= 9.8f * dt; h += v * dt; enY = Mathf.Max(enY, h); float g = Girdi.yon.y; if (Mathf.Abs(Girdi.yon.x) > Mathf.Abs(g)) g = Girdi.yon.x; float kalanT = (v + Mathf.Sqrt(Mathf.Max(0, v * v + 19.6f * Mathf.Max(0, h)))) / 9.8f; if (oto) { bastim = h < .5f && v < 0; float hd = Mathf.Round((aci + av * kalanT * .8f) / 360) * 360; g = h > 1 && enY > 2.6f ? v > 0 ? 1 : Mathf.Clamp((hd - aci - av * kalanT) * .02f, -1, 1) : 0; }
                av += g * dt * 900; av = Mathf.Clamp(av, -460, 460); av *= Mathf.Exp(-dt * (Mathf.Abs(g) < .1f ? 3.4f : .5f)); aci += av * dt;
                if (h <= 0 && v < 0)
                {
                    float d = Mathf.Abs(Mathf.DeltaAngle(aci, 0)); int n = Mathf.RoundToInt(Mathf.Abs(aci) / 360); h = 0; if (d > 55) { yere = 1.1f; seri = 0; Ses.Cal("dustu", .8f); Kamera.sars = .25f; Kopru.Titret(50); Arayuz.KisaMesaj(G.Sec("Sırtüstü! Trambolin affetti.", "O bir takla değildi, bir itiraftı.", "Popo inişi. Hakem yok, şükür."), 2); }
                    else { if (n > 0) { toplam += n; seri++; Ses.Cal(n > 1 ? "alkis" : "iyi", .8f); Isilti(new Vector3(X, y0 + .3f, Z), new Color32(255, 214, 90, 255), 14, 3); Arayuz.KisaMesaj(n > 1 ? n + " takla birden!" : G.Sec("Temiz takla!", "Mide yerinde mi?", "Tombik görse kıskanır."), 1); } float gz = bastim ? 1 : 0; v = Mathf.Min(11.4f, Mathf.Max(4.4f, -v * (gz > 0 ? 1.13f : .82f) + gz * .7f)); if (gz > 0) Ses.Cal("sicra", .9f); else Ses.Cal("sicra", .4f); aci = Mathf.DeltaAngle(0, aci) * .4f; av *= .3f; bastim = false; }
                }
            }
            float cok = h < .3f ? (.3f - h) * .5f : 0; var don = yere > 0 ? Quaternion.Euler(-85, 180, 0) : Quaternion.Euler(0, 180, 0) * Quaternion.Euler(aci, 0, 0); var o = new Vector3(X, y0 + h - cok + (yere > 0 ? .1f : 0), Z); tasi = (o + Vector3.up * .95f + don * new Vector3(0, -.95f, 0), don); Oyuncu.ozel = yere > 0 ? Poz.Yat : h > .4f && Mathf.Abs(av) > 120 ? Poz.Otur : h > .5f ? Poz.Asili : Poz.Bekle;
            Kam(new Vector3(X + 3.4f, y0 + 2.2f + h * .3f, Z - (Arayuz.dikey ? 11.5f : 8.4f)), new Vector3(X, y0 + .9f + h * .5f, Z), 56, 68); Cubuk(h < .7f && v < 0 ? "BAS!" : "Yükseklik", h / 6.4f, h < .7f && v < 0 ? Arayuz.YES : Arayuz.SARI); Yaz("Trambolin · " + toplam + " takla", Mathf.CeilToInt(Mathf.Max(0, sn)) + " saniye · en yüksek " + enY.ToString("0.0") + " m"); if (sn > 0 || h > .6f && sn > -2) return;
            bool r = Rekor(toplam); Q.sayi += toplam; Bitir(Mathf.Min(75, toplam * 5 + Mathf.RoundToInt(enY * 2)), toplam >= 8 ? 5 : toplam >= 3 ? 3 : 1, toplam + " takla", toplam >= 8 ? "Sirk aradı, meşgul çaldı." : r ? "Yeni rekorun. Yer çekimi itiraz etti." : "İç organların sıraya giriyor, bekle.", toplam >= 3);
        }
    }

    /// Basketbol: on atış, her seferinde başka yerden. Gücü ayarla, çembere bırak.
    public sealed class Basket : Oyuncak
    {
        const int N = 10; static readonly Vector2[] YER = { new Vector2(0, -4.4f), new Vector2(-2.6f, -4), new Vector2(2.6f, -4), new Vector2(0, -6.2f), new Vector2(-4.4f, -4.4f), new Vector2(4.4f, -4.4f), new Vector2(-2.4f, -6.8f), new Vector2(2.4f, -6.8f), new Vector2(0, -8), new Vector2(0, -9.6f) }; Nesne top; int no, giren, seri; Vector3 p, v; bool ucus, sayildi, kacti; float bekT, sut, son; Vector2 yr;
        public Basket() { id = "basket"; ad = "Basket atışı"; alt = "Adanın spor alanında. On atış, on ayrı yer."; ikon = Ikon.top; basla = "Şut at"; x = DU.POTA.x; z = DU.POTA.y - 4.4f; yon = 0; dugme = "Şut"; dugmeIkon = Ikon.top; yarim = "Topu bıraktın. Pota eğilip aldı."; }
        public override void Kur() { var y = new Yapi { kemik = 0 }; y.Kure(0, 0, 0, .13f, .13f, .13f, 0xe0702a, new Ay { s = 16, t = 12 }); y.Simit(0, 0, 0, .129f, .006f, .006f, 20, 4, 0x2b1a10); y.Simit(0, 0, 0, .129f, .006f, .006f, 20, 4, 0x2b1a10, new Vector3(Mathf.PI / 2, 0, 0)); top = new Nesne("BasketTop", y.Ag("BasketTop", 1)); Test.Deger("basketgiren", () => giren); }
        Vector3 Cem => new Vector3(DU.POTA.x, Zemin(DU.POTA.x, DU.POTA.y - 5) + 3.05f, DU.POTA.y);
        /// Bu uzaklıktan girmesi için gereken güç.
        float Gerek => Mathf.Lerp(.42f, .86f, Mathf.InverseLerp(4, 10, yr.magnitude));
        public override void Dunya(float dt) { top.Acik = Gor(DU.POTA.x, DU.POTA.y, 70); if (!top.Acik || Aktif) { if (top.Acik) top.Yaz(dt); return; } top.t.position = Yer(DU.POTA.x + 3, DU.POTA.y - 1, .13f); top.Yaz(dt); }
        protected override void Basladi() { no = giren = seri = 0; ucus = false; bekT = .5f; Yer_(); Arayuz.Mesaj("On atış", (Girdi.mobil ? "Şut düğmesini" : Girdi.TusAd(Tus.Tokat) + " tuşunu") + " basılı tut, çubuk yeşile gelince bırak. Uzaklaştıkça daha çok güç ister.", ikon, 5.5f, null); }
        void Yer_() { yr = YER[Mathf.Min(no, N - 1)]; sut = 0; sayildi = kacti = false; ucus = false; }
        protected override void Kapandi() { }
        protected override void Oyna(float dt)
        {
            var c = Cem; float px = c.x + yr.x, pz = c.z + yr.y, a = Mathf.Atan2(-yr.x, -yr.y), h = Zemin(px, pz); tasi = (new Vector3(px, h + (sut > 0 && sut < .35f ? Mathf.Sin(sut / .35f * Mathf.PI) * .35f : 0), pz), Quaternion.Euler(0, a * Mathf.Rad2Deg, 0)); bekT -= dt; if (sut > 0) sut += dt; var ile = Yon3(a);
            if (!ucus)
            {
                bool at = bekT <= 0 && no < N && Gucle(dt, 1.05f, Gerek); p = new Vector3(px, h + 1.5f + (Girdi.ates ? .35f : Mathf.Abs(Mathf.Sin(t * 6)) * -.9f), pz) + ile * .42f; bool iyi = Mathf.Abs(guc - Gerek) < .055f && guc > 0; Cubuk(guc <= 0 ? "Güç" : iyi ? "BIRAK!" : guc < Gerek ? "Biraz daha" : "Fazla", guc, iyi ? Arayuz.YES : guc > Gerek + .055f ? Arayuz.KIR : Arayuz.SARI);
                if (at) { son = guc; sut = .01f; ucus = true; float hata = son - Gerek; if (Mathf.Abs(hata) < .06f) hata *= .35f; p = new Vector3(px, h + 2.15f, pz) + ile * .35f; var hd = c + ile * hata * 7 + Yon3(a + Mathf.PI / 2) * G.Ras(-1f, 1) * Mathf.Min(.5f, Mathf.Abs(hata) * 1.6f); float s = .72f + yr.magnitude * .055f; v = (hd - p) / s; v.y += .5f * 9.8f * s; Ses.Cal("iska", .8f); no++; guc = 0; }
            }
            else
            {
                for (int k = 0; k < 3; k++)
                {
                    float d = dt / 3; var o = p; v.y -= 9.8f * d; p += v * d; if (o.z < c.z + .42f - .1f && p.z >= c.z + .42f - .13f && Mathf.Abs(p.x - c.x) < .95f && p.y > c.y - .2f && p.y < c.y + 1) { p.z = c.z + .42f - .14f; v.z *= -.5f; v.x *= .8f; Ses.Cal("tahta", .7f); }
                    float ux = p.x - c.x, uz = p.z - c.z, u = Hip(ux, uz); if (!sayildi && Mathf.Abs(p.y - c.y) < .11f && u > .15f && u < .36f && !kacti) { var n = new Vector3(ux / u * (u > .24f ? 1 : -1), 1.1f, uz / u * (u > .24f ? 1 : -1)).normalized; float kk = Vector3.Dot(v, n); if (kk < 0) { v -= n * kk * 1.45f; Ses.Cal("teneke", .5f); } }
                    if (!sayildi && o.y >= c.y && p.y < c.y && u < .19f) { sayildi = true; v.x *= .2f; v.z *= .2f; v.y = -2.4f; giren++; seri++; Ses.Cal(seri >= 3 ? "alkis" : "iyi", .9f); Kopru.Titret(30); Isilti(c, new Color32(255, 190, 90, 255), 12, 2.4f); if (seri == 3) Arayuz.KisaMesaj("Üçte üç! File duman tütüyor.", 1); if (seri == 6) Arayuz.KisaMesaj("Altı oldu! Biri transfer teklifi yazıyor.", 1); }
                    if (p.y < h + .13f && v.y < 0) { p.y = h + .13f; v.y *= -.68f; v.x *= .8f; v.z *= .8f; if (Mathf.Abs(v.y) > 1) Ses.Cal("topSek", .6f); if (!sayildi && !kacti) { kacti = true; seri = 0; if (Random.value < .5f) Arayuz.KisaMesaj(son < Gerek ? G.Sec("Kısa kaldı. Kollar mı yoruldu?", "Çember bekledi, top gelmedi.") : G.Sec("Uzun gitti. Bağcı topu buldu.", "Pota arkasına baktı."), 0); } }
                }
                Cubuk(sayildi ? "BASKET!" : "Havada", son, sayildi ? Arayuz.YES : Arayuz.SARI); if (sut > (sayildi ? 1.7f : 2.1f)) { if (no >= N) { Son(); return; } Yer_(); bekT = .25f; }
            }
            Oyuncu.ozel = Poz.Firlat; Oyuncu.ozelAyar = new PozAyar { q = ucus ? 1 : guc > 0 ? .3f : 0 }; top.t.position = p; top.m[0] = Matrix4x4.Rotate(Quaternion.Euler(ucus ? -t * 400 : 0, a * Mathf.Rad2Deg, 0)); top.Yaz(dt); var yn = Yon3(a + Mathf.PI / 2); Kam(new Vector3(px, h + 2.3f, pz) - ile * (Arayuz.dikey ? 5.6f : 3.6f) + yn * 1.1f, c + Vector3.down * .7f - ile * .5f, 52, 66); Yaz("Basket · " + giren + "/" + no, Mathf.Max(0, N - no) + " atış kaldı · " + Mathf.RoundToInt(yr.magnitude) + " metre");
        }
        void Son() { bool r = Rekor(giren); Q.sayi += giren; int g = giren; Bitir(g * 6, g >= 8 ? 6 : g >= 5 ? 4 : 1, g + "/" + N + " basket", g >= 8 ? "Pota senden imza istedi." : r ? "Yeni rekorun. Kollar haber verdi." : "Çember küçük değildi, hava ağırdı.", g >= 5); }
    }

    /// Bowling: önce yerini, sonra yönünü ve gücünü seç. Üç el, elde iki top.
    public sealed class Bowling : Oyuncak
    {
        const int N = 10, EL_ = 3; const float R = .13f, LR = .062f, UZ = 15.4f; Nesne lobut, top, ok; readonly Vector2[] p = new Vector2[N], v = new Vector2[N]; readonly float[] yat = new float[N], yy = new float[N]; readonly bool[] dus = new bool[N]; Vector2 tp, tv; float yer, aci, bekT; int el, atis, puan, buEl, faz; bool yuvar, oluk; float yuT, fals;   // faz 0 yer, 1 yön+güç, 2 yuvarlanıyor, 3 sayım
        public Bowling() { id = "bowling"; ad = "Sokak bowlingi"; alt = "Adanın spor alanında. Üç el, on lobut."; ikon = Ikon.disk; basla = "Bowling oyna"; ucret = 10; x = DU.YOL_B.x; z = DU.YOL_B.y - .4f; yon = 0; dugme = "At"; dugmeIkon = Ikon.disk; yarim = "Topu bıraktın. Lobutlar ayakta alkışladı."; }
        public override void Kur()
        {
            var y = new Yapi { parlak = .4f }; for (int i = 0; i < N; i++) { y.kemik = i; y.Silindir(0, .07f, 0, .062f, .045f, .14f, 10, 0xf8f5ec); y.Silindir(0, .19f, 0, .045f, .03f, .11f, 10, 0xf8f5ec); y.Silindir(0, .27f, 0, .03f, .034f, .05f, 10, 0xd8302a); y.Kure(0, .33f, 0, .037f, .045f, .037f, 0xf8f5ec, new Ay { s = 10, t = 7 }); y.Kure(0, .1f, 0, .068f, .075f, .068f, 0xf8f5ec, new Ay { s = 10, t = 7 }); } lobut = new Nesne("Lobut", y.Ag("Lobut", 3)); y = new Yapi { kemik = 0, parlak = .8f }; y.Kure(0, 0, 0, R, R, R, 0x23416b, new Ay { s = 18, t = 12 }); y.parlak = 0; for (int i = 0; i < 3; i++) y.Kure(-.03f + i * .03f, .115f, i == 1 ? .045f : .01f, .017f, .017f, .017f, 0x0c1420, new Ay { s = 6, t = 4 }); top = new Nesne("BowlingTop", y.Ag("BowlingTop", 1));
            y = new Yapi { kemik = 0 }; y.Isik(.8f, 0); for (int i = 0; i < 6; i++) y.Kutu(0, .012f, .9f + i * .7f, .05f, .01f, .4f, 0xffd24a); y.Silindir(0, .012f, 5.3f, .16f, 0, .36f, 3, 0xffd24a, new Ay { don = new Vector3(Mathf.PI / 2, 0, 0) }); ok = new Nesne("BowlingOk", y.Ag("BowlingOk", 1)) { Acik = false }; Diz(); Test.Deger("bowlingpuan", () => puan);
        }
        float H => Zemin(DU.YOL_B.x, DU.YOL_B.y) + .13f;
        void Diz() { int i = 0; for (int r = 0; r < 4; r++) for (int k = 0; k <= r; k++) { p[i] = new Vector2((k - r / 2f) * .3f, UZ + r * .26f); v[i] = default; yat[i] = 0; yy[i] = 0; dus[i] = false; i++; } }
        void Ciz(float dt) { var o = new Vector3(DU.YOL_B.x, H, DU.YOL_B.y); lobut.t.position = o; for (int i = 0; i < N; i++) { if (dus[i] && yat[i] > 3) { lobut.m[i] = Matrix4x4.zero; continue; } float e = Mathf.Clamp01(yat[i] * 3.4f); lobut.m[i] = Matrix4x4.TRS(new Vector3(p[i].x, e * .06f, p[i].y), Quaternion.Euler(0, yy[i] * Mathf.Rad2Deg, 0) * Quaternion.Euler(e * 88, 0, 0), Vector3.one); } lobut.Yaz(dt); }
        public override void Dunya(float dt) { bool g = Gor(x, z + 8, 70); lobut.Acik = top.Acik = g; if (!g || Aktif) return; Ciz(dt); top.t.position = new Vector3(x + .3f, H + R, z + .6f); top.Yaz(dt); }
        protected override void Basladi() { Diz(); el = atis = puan = buEl = 0; faz = 0; yer = aci = 0; bekT = .3f; ok.Acik = true; Arayuz.Mesaj("Sokak bowlingi", "Sağ sol ile yerini seç. " + Tusu + " basılıyken güç dolar ve ok salınır, bırakınca top gider.", ikon, 5.5f, null); }
        protected override void Kapandi() { ok.Acik = false; Diz(); }
        protected override void Oyna(float dt)
        {
            bekT -= dt; float X = DU.YOL_B.x, Z = DU.YOL_B.y; if (faz < 2) { float g = Girdi.yon.x; if (oto) g = Mathf.Clamp((.07f - yer) * 8, -1, 1); if (guc <= 0) yer = Mathf.Clamp(yer + g * dt * .8f, -.55f, .55f); tp = new Vector2(yer + .0f, .5f); bool tut = oto ? gucF < .78f : Girdi.ates; aci = tut && bekT <= 0 ? Mathf.Sin(t * 2.6f) * .075f : Mathf.Lerp(aci, 0, dt * 5); if (oto) aci = -.004f; float eg = guc; if (bekT <= 0 && Gucle(dt, .95f, .78f)) { float s = Mathf.Lerp(5.5f, 12.5f, eg); tv = new Vector2(Mathf.Sin(aci), Mathf.Cos(aci)) * s; fals = Mathf.Clamp(Girdi.yon.x, -1, 1) * .55f; faz = 2; yuvar = true; oluk = false; yuT = 0; guc = 0; Ses.Cal("tahta", .9f); } Cubuk("Güç", guc, guc > .9f ? Arayuz.KIR : guc > .5f ? Arayuz.YES : Arayuz.SARI); }
            else
            {
                yuT += dt; for (int k = 0; k < 5; k++) Fizik(dt / 5); bool dur = tp.y > 19 || yuT > 6; for (int i = 0; i < N; i++) { if (dus[i]) yat[i] += dt; if (v[i].magnitude > .25f) dur &= yuT > 6; } if (faz == 2 && dur) { faz = 3; bekT = .9f; int d = 0; for (int i = 0; i < N; i++) if (dus[i]) d++; int yeni = d - buEl; buEl = d; atis++; puan += yeni; bool hepsi = d >= N; if (hepsi && atis == 1) { puan += 10; Ses.Cal("zafer", .9f); Ses.Cal("alkis", 1); Arayuz.KisaMesaj("STRAYK! Lobutlar sendikaya gitti.", 1); Yaris.Konfeti(new Vector3(X, H + 1, Z + 13)); } else if (hepsi) { puan += 5; Ses.Cal("alkis", .8f); Arayuz.KisaMesaj("Süpürdün! Yerde tek lobut kalmadı.", 1); } else if (yeni == 0) Arayuz.KisaMesaj(oluk ? "Oluk. Top da insan, yolunu seçti." : "Lobutlar el salladı.", 2); else Arayuz.KisaMesaj(yeni + " lobut", 0); }
                if (faz == 3 && bekT <= 0) { bool bit = buEl >= N || atis >= 2; if (bit) { el++; atis = 0; buEl = 0; if (el >= EL_) { Son(); return; } Diz(); } else for (int i = 0; i < N; i++) if (dus[i]) yat[i] = 9; faz = 0; bekT = .2f; yuvar = false; }
            }
            Ciz(dt); bool on = faz >= 2; top.t.position = new Vector3(X + tp.x, H + R - (oluk ? .1f : 0), Z + tp.y); if (on) top.m[0] = Matrix4x4.Rotate(Quaternion.Euler(tp.y / R * Mathf.Rad2Deg, 0, 0)); top.Acik = tp.y < 19; top.Yaz(dt); ok.Acik = !on; ok.t.SetPositionAndRotation(new Vector3(X + yer, H + .01f, Z + .5f), Quaternion.Euler(0, aci * Mathf.Rad2Deg, 0)); ok.Yaz(dt);
            Oyuncu.x = X + yer - .28f; Oyuncu.ozel = Poz.Comel; Oyuncu.ozelAyar = new PozAyar { q = on ? 1 : guc }; float ka = on ? Mathf.Clamp(tp.y - 4.5f, -3.2f, 9.5f) : -3.2f; Kam(new Vector3(X + yer * .4f + .5f, H + (Arayuz.dikey ? 2.3f : 1.65f), Z + ka), new Vector3(X, H + .1f, Z + Mathf.Max(ka + 7, on ? 14.5f : 8)), 48, 60); Yaz("Bowling · " + puan + " puan", (el + 1) + ". el, " + (Mathf.Min(1, atis) + 1) + ". top");
        }
        void Fizik(float dt)
        {
            if (tp.y < 19) { if (!oluk) tv.x += fals * dt * Mathf.Clamp01(tp.y / 9); tv *= 1 - dt * .05f; tp += tv * dt; if (!oluk && Mathf.Abs(tp.x) > .72f) { oluk = true; tp.x = Mathf.Sign(tp.x) * .86f; tv.x = 0; Ses.Cal("carp", .4f); } if (oluk) tv.x = 0; }
            for (int i = 0; i < N; i++)
            {
                if (dus[i] && yat[i] > 3) continue; if (!oluk && tp.y < 18) { var d = p[i] - tp; float u = d.magnitude, m = R + LR; if (u < m && u > .001f) { var n = d / u; float k = Vector2.Dot(tv - v[i], n); if (k > 0) { v[i] += n * k * 1.35f; tv -= n * k * .22f; Dev(i, v[i]); Ses.Cal("tahtaKalk", .5f + Mathf.Min(.5f, k * .06f)); if (k > 5) { Kamera.sars = .12f; Kopru.Titret(30); } } p[i] = tp + n * m; } }
                if (v[i].sqrMagnitude < .0004f) continue; p[i] += v[i] * dt; v[i] *= Mathf.Exp(-dt * 2.3f); if (Mathf.Abs(p[i].x) > .95f) { p[i].x = Mathf.Sign(p[i].x) * .95f; v[i].x *= -.45f; } if (p[i].y > 18) { p[i].y = 18; v[i].y *= -.3f; } float eb = dus[i] ? .15f : LR; for (int j = 0; j < N; j++) { if (j == i || dus[j] && yat[j] > .4f) continue; var d = p[j] - p[i]; float u = d.magnitude, m = eb + LR; if (u > m || u < .001f) continue; var n = d / u; float k = Vector2.Dot(v[i] - v[j], n); if (k > .3f) { v[j] += n * k * .82f; v[i] -= n * k * .55f; Dev(j, v[j]); Ses.Cal("tahtaKalk", .35f); } p[j] = p[i] + n * m; }
            }
        }
        void Dev(int i, Vector2 h) { if (dus[i] || h.magnitude < .35f) return; dus[i] = true; yat[i] = 0; yy[i] = Mathf.Atan2(h.x, h.y); }
        void Son() { int q = puan; bool r = Rekor(q); Q.sayi++; Bitir(q, q >= 45 ? 6 : q >= 25 ? 4 : 1, q + " puan", q >= 45 ? "Terlikle bu kadar oluyorsa ayakkabıyla neler olur." : r ? "Yeni rekorun. Lobutlar seni konuşuyor." : "Oluk da bir yoldur, kısa ama samimi.", q >= 25); }
    }

    /// Masa tenisi: Raketçi Cengiz'e karşı. Top masana sekince vur, yönle köşe seç. Beşe gelen kazanır.
    public sealed class MasaTenisi : Oyuncak
    {
        Nesne top, raket, raket2, rakip; readonly Iskelet rs = new Iskelet(); int ben, o, seri, servis; Vector3 a, b; float yol, sure, bekT, hx, rx, px, vurT, rvT; bool bana, vurdum, oyun, sekti; string son;
        public MasaTenisi() { id = "masatenisi"; ad = "Masa tenisi"; alt = "Adanın spor alanında, Raketçi Cengiz'e karşı. Beşte biter."; ikon = Ikon.kupa; basla = "Raketi al"; x = DU.MASA.x; z = DU.MASA.y - 2.4f; yon = 0; dugme = "Vur"; dugmeIkon = Ikon.disk; yarim = "Raketi bıraktın. Cengiz bunu yazdı."; }
        float H => Zemin(DU.MASA.x, DU.MASA.y) + .775f;
        public override void Kur()
        {
            var y = new Yapi { kemik = 0 }; y.Isik(.3f, 0); y.Kure(0, 0, 0, .032f, .032f, .032f, 0xffffff, new Ay { s = 10, t = 7 }); top = new Nesne("PingTop", y.Ag("PingTop", 1)) { Acik = false }; Nesne Rk_(Rk c) { y = new Yapi { kemik = 0 }; y.Silindir(0, .17f, 0, .085f, .085f, .014f, 16, c, new Ay { don = new Vector3(Mathf.PI / 2, 0, 0) }); y.Kutu(0, .045f, 0, .028f, .1f, .022f, 0xa8713f); return new Nesne("Raket", y.Ag("Raket", 1)); } raket = Rk_(0xc8202a); raket2 = Rk_(0x23252b); raket.Acik = raket2.Acik = false;
            rakip = new Nesne("Cengiz", Insan.Ag(new Gorunus { ten = 0xd8a07a, sac = 0x8a8478, sacTip = "tac", biyik = 2, ust = 0xc8402f, kisaKol = true, alt = 0x23416b, ayak = 0xf6f4ee, kilo = 1.1f }), rs.m); Test.Deger("tenisben", () => ben); Test.Deger("teniso", () => o);
        }
        public override void Dunya(float dt) { rakip.Acik = Gor(x, z, 80); if (!rakip.Acik || Aktif) return; rs.Uygula(Poz.Bekle, dt, default); rakip.Koy(DU.MASA.x, Zemin(x, DU.MASA.y + 2.3f), DU.MASA.y + 2.3f, Mathf.PI); rakip.Yaz(dt); }
        protected override void Basladi() { ben = o = 0; seri = 0; servis = 0; px = rx = 0; bekT = 1; oyun = false; son = "Cengiz hazır"; top.Acik = raket.Acik = raket2.Acik = true; Arayuz.Mesaj("Raketçi Cengiz", "Top önüne sekince " + Tusu + ". Sağ sol basılıysa köşeye gider.", ikon, 5, null); }
        protected override void Kapandi() { top.Acik = raket.Acik = raket2.Acik = false; Konusma.Balon(() => new Vector3(DU.MASA.x, Zemin(x, z) + .1f, DU.MASA.y + 2.3f), "Yarın aynı saatte.", 1.6f); }
        void At(bool banaDogru, float hedefX, float s) { bana = banaDogru; a = top.t.position; b = new Vector3(DU.MASA.x + hedefX, H, DU.MASA.y + (banaDogru ? -.72f : .72f)); hx = hedefX; yol = 0; sure = s; vurdum = sekti = false; }
        void Sayi(bool benim, string neden) { oyun = false; if (benim) ben++; else o++; seri = 0; bekT = 1.2f; servis++; son = neden; Ses.Cal(benim ? "iyi" : "yazik", .8f); Arayuz.KisaMesaj(neden, benim ? 1 : 2); }
        protected override void Oyna(float dt)
        {
            float h = H; vurT -= dt; rvT -= dt; float hz = Mathf.Max(.44f, .78f - seri * .026f); if (!oyun)
            {
                bekT -= dt; if (ben >= 5 || o >= 5) { if (bekT <= .3f) { Son(); return; } } else if (bekT <= 0) { oyun = true; top.t.position = new Vector3(DU.MASA.x + rx, h + .3f, DU.MASA.y + 1.4f); At(true, G.Ras(-.5f, .5f), .85f); rvT = .25f; Ses.Cal("topSek", .5f); }
            }
            else
            {
                yol += dt / sure; float e = yol; Vector3 p; if (e < 1) { p = Vector3.Lerp(a, b, e); p.y += Mathf.Sin(e * Mathf.PI) * .28f + (1 - e) * 0; } else { float f = e - 1; if (!sekti) { sekti = true; Ses.Cal("topSek", .7f, b); } var yn = (b - a); yn.y = 0; p = b + yn * f * .75f; p.y = h + Mathf.Sin(Mathf.Min(1, f / .85f) * Mathf.PI) * .26f - Mathf.Max(0, f - .85f) * 2; } top.t.position = p;
                if (bana)
                {
                    bool pen = e > 1.06f && e < 1.72f, bas = oto ? e > 1.33f : Bas(); if (bas && !vurdum) { vurT = .22f; if (pen) { float tam = 1 - Mathf.Abs(e - 1.36f) / .36f; seri++; vurdum = true; float kg = oto ? (seri % 2 == 0 ? .8f : -.8f) : Girdi.yon.x; At(false, Mathf.Clamp(kg * .58f + G.Ras(-.12f, .12f), -.68f, .68f), hz * Mathf.Lerp(1.12f, .86f, tam)); Ses.Cal("topVur", .5f + tam * .4f); Kopru.Titret(15); kacir = Random.value < Mathf.Clamp(.05f + seri * .022f + Mathf.Abs(hx - rx) * .22f + tam * .1f, 0, .72f); if (tam > .8f) Isilti(top.t.position, new Color32(255, 230, 140, 255), 6, 1.2f); } else { vurdum = true; Ses.Cal("iska", .6f); } }
                    if (bana && e > 2) { Sayi(false, vurdum ? "Erken ya da geç: top geçti." : "Cengiz: \"Ona da koşsaydın.\""); return; }
                }
                else if (e > 1.36f) { if (kacir) { if (e > 1.95f) { Sayi(true, G.Sec("Cengiz yetişemedi!", "Raket başka yerdeydi!", "Cengiz bağcığını suçladı!")); return; } } else { rvT = .22f; seri++; At(true, G.Ras(-.62f, .62f), hz); Ses.Cal("topVur", .5f); } }
            }
            float bx = oyun && bana ? b.x - DU.MASA.x + (b.x - a.x) * .3f : 0; px = Mathf.Lerp(px, Mathf.Clamp(bx, -.95f, .95f) - .18f, dt * 7); rx = Mathf.Lerp(rx, oyun && !bana ? kacir ? -hx * .5f : hx : 0, dt * 6); float zy = Zemin(x, z); Oyuncu.x = DU.MASA.x + px; Oyuncu.ozel = Poz.Gard; rs.Uygula(Poz.Gard, dt, default); rakip.Koy(DU.MASA.x + rx, zy, DU.MASA.y + 2.15f, Mathf.PI); rakip.Yaz(dt); top.Yaz(dt);
            void Rkt(Nesne n, float X, float Z, float yn, float vt) { float s = vt > 0 ? Mathf.Sin((1 - vt / .22f) * Mathf.PI) : 0; n.t.SetPositionAndRotation(new Vector3(X, h + .12f + s * .12f, Z + yn * s * .3f), Quaternion.Euler(yn * (18 - s * 45), 0, -yn * 24)); n.Yaz(dt); } Rkt(raket, DU.MASA.x + px + .3f, DU.MASA.y - 1.85f, 1, vurT); Rkt(raket2, DU.MASA.x + rx - .3f, DU.MASA.y + 1.7f, -1, rvT);
            Kam(new Vector3(DU.MASA.x + px * .4f + (Arayuz.dikey ? .75f : 1.25f), h + (Arayuz.dikey ? 2.9f : 1.9f), DU.MASA.y - (Arayuz.dikey ? 5.8f : 4.1f)), new Vector3(DU.MASA.x + (Arayuz.dikey ? -.12f : .1f), h - .1f, DU.MASA.y + .2f), 44, 58); bool sm = oyun && bana && yol > 1.06f && yol < 1.72f; if (oyun && bana) Cubuk(sm ? "VUR!" : "Geliyor", Mathf.Clamp01(yol / 1.72f), sm ? Arayuz.YES : Arayuz.SARI); Yaz("Sen " + ben + " · Cengiz " + o, oyun ? seri > 3 ? seri + " vuruş" : "Beşe gelen kazanır" : son);
        }
        bool kacir;
        void Son() { bool k = ben > o; int f = ben - o; if (k) Q.sayi++; Rekor(ben); Bitir(k ? 35 + f * 5 : 5, k ? 5 : 1, k ? "Cengiz'i yendin!" : "Cengiz kazandı", k ? "\"Rüzgâr vardı\" dedi. Rüzgâr yoktu." : "Kupayı eve götürdü. Kupa kendisininmiş.", k); }
    }

    /// Mini golf: üç yol. Yönle nişan al, basılı tutup gücü ayarla. Az vuruş, çok para.
    public sealed class MiniGolf : Oyuncak
    {
        const float R = .055f; const int ENCOK = 6; Nesne top, ok, sopa; int yol, vurus, toplam; Vector2 p, v; float aci, bekT, vurT = 9; bool gidiyor, girdi; string sonuc; int[] kac = new int[3];
        public MiniGolf() { id = "golf"; ad = "Mini golf"; alt = "Adanın spor alanında. Üç yol, bir değirmen."; ikon = Ikon.bayrak; basla = "Mini golf oyna"; ucret = 10; x = DU.GOLF_X[0] - .5f; z = DU.GOLF_Z0 - .6f; yon = 0; dugme = "Vur"; dugmeIkon = Ikon.bayrak; yarim = "Sopayı bıraktın. Çimen derin nefes aldı."; }
        public override string Durum => Q.rekor > 0 ? alt + " En iyin: " + (100 - Q.rekor) + " vuruş." : alt;
        public override void Kur()
        {
            var y = new Yapi { kemik = 0, parlak = .4f }; y.Kure(0, 0, 0, R, R, R, 0xffffff, new Ay { s = 12, t = 8 }); top = new Nesne("GolfTop", y.Ag("GolfTop", 1)) { Acik = false }; y = new Yapi { kemik = 0 }; y.Isik(.8f, 0); y.Kutu(0, 0, .5f, .035f, .01f, 1, 0xf2b91f); y.kemik = 1; y.Silindir(0, 0, .08f, .08f, 0, .16f, 4, 0xf2b91f, new Ay { don = new Vector3(Mathf.PI / 2, 0, 0) }); ok = new Nesne("GolfOk", y.Ag("GolfOk", 2)) { Acik = false }; y = new Yapi { kemik = 0 }; y.Boru(0, 0, 0, 0, -.88f, 0, .013f, 0xb9bec4, 5); y.Boru(0, .1f, 0, 0, -.12f, 0, .02f, 0x23252b, 6); y.Kutu(0, -.89f, .05f, .035f, .05f, .15f, 0x3b3f45); sopa = new Nesne("GolfSopa", y.Ag("GolfSopa", 1)) { Acik = false }; Test.Deger("golfyol", () => yol); Test.Deger("golfvurus", () => toplam);
        }
        float H => Zemin(DU.GOLF_X[1], DU.GOLF_Z0) + .06f;
        protected override void Basladi() { yol = toplam = 0; Koy(); top.Acik = sopa.Acik = true; Arayuz.Mesaj("Mini golf", "Sağ sol ile yönünü ver. " + Tusu + " basılıyken güç dolar, bırakınca vurursun.", ikon, 5, null); }
        void Koy() { p = new Vector2(DU.GOLF_X[yol], DU.GOLF_Z0 + 1.1f); v = default; vurus = 0; aci = 0; gidiyor = girdi = false; bekT = .4f; }
        protected override void Kapandi() { top.Acik = ok.Acik = sopa.Acik = false; birak = new Vector3(DU.GOLF_X[0] - .5f, DU.GOLF_Z0 - .8f, 0); }
        float Donen => t * 1.5f;   // değirmenin kanat açısı
        bool Kapali => yol == 1 && Mathf.Abs(Mathf.Sin(Donen)) < .3f;
        protected override void Oyna(float dt)
        {
            bekT -= dt; vurT += dt; var d = DU.GOLF_D[yol]; float h = H; if (gidiyor)
            {
                for (int k = 0; k < 6; k++) Fizik(dt / 6, d); if (girdi) { gidiyor = false; bekT = 1.1f; kac[yol] = vurus; toplam += vurus; Ses.Cal(vurus <= 2 ? "alkis" : "iyi", .9f); Isilti(new Vector3(d.x, h + .1f, d.y), new Color32(255, 220, 110, 255), 14, 2.4f); Arayuz.KisaMesaj(vurus == 1 ? "TEK VURUŞ! Bayrak eğildi." : vurus == 2 ? "İki vuruş. Temiz iş." : vurus + " vuruş. Girdi ya, gerisi dedikodu.", 1); }
                else if (v.magnitude < .06f) { v = default; gidiyor = false; bekT = .15f; if (vurus >= ENCOK) { girdi = true; toplam += ENCOK + 1; kac[yol] = ENCOK + 1; bekT = 1; Arayuz.KisaMesaj("Altı vuruş. Topu elinle koydun, kimse görmedi.", 2); } }
            }
            else if (girdi) { if (bekT <= 0) { yol++; if (yol >= 3) { yol = 2; Son(); return; } Koy(); } }
            else
            {
                if (oto) { var hd = d; if (yol == 1 && p.y < 268) hd = new Vector2(287, 269.5f); if (yol == 2) hd = p.y < 264.6f ? new Vector2(294.05f, 267) : p.y < 268.6f ? new Vector2(291.95f, 270.5f) : d; aci = Mathf.Atan2(hd.x - p.x, hd.y - p.y); } else if (guc <= 0) aci += Girdi.yon.x * dt * 1.1f; else aci += Girdi.yon.x * dt * .35f; float eg = guc; float uz = (d - p).magnitude; float hg = Mathf.Clamp(yol == 2 && p.y < 268.6f ? .3f : uz / 13 + .06f, .1f, .95f); if (bekT <= 0 && (!oto || !(yol == 1 && Kapali)) && Gucle(dt, 1.25f, hg)) { v = new Vector2(Mathf.Sin(aci), Mathf.Cos(aci)) * Mathf.Lerp(.8f, 11, eg); vurus++; gidiyor = true; vurT = 0; guc = 0; Ses.Cal("tahtaKalk", .6f); Kopru.Titret(15); }
                Cubuk("Güç", guc, guc > .85f ? Arayuz.KIR : guc > .3f ? Arayuz.YES : Arayuz.SARI);
            }
            top.t.position = new Vector3(p.x, h + (girdi ? -.12f : R), p.y); top.m[0] = Matrix4x4.Rotate(Quaternion.Euler(p.y / R * Mathf.Rad2Deg, 0, -p.x / R * Mathf.Rad2Deg)); top.Yaz(dt); ok.Acik = !gidiyor && !girdi; ok.t.SetPositionAndRotation(new Vector3(p.x, h + .03f, p.y), Quaternion.Euler(0, aci * Mathf.Rad2Deg, 0)); float ob = .7f + guc * 1.8f; ok.m[0] = Matrix4x4.TRS(new Vector3(0, 0, .12f), Quaternion.identity, new Vector3(1, 1, ob)); ok.m[1] = Matrix4x4.Translate(new Vector3(0, 0, .12f + ob)); ok.Yaz(dt); if (yol == 1) Kanat(dt, h);
            var sa = Yon3(aci); var yn = Yon3(aci + Mathf.PI / 2); if (!gidiyor && !girdi || vurT < .4f) duR = new Vector3(p.x, h - .06f, p.y) - yn * .62f - sa * .12f; tasi = (duR, Quaternion.Euler(0, aci * Mathf.Rad2Deg + 58, 0)); float sk = vurT < .3f ? Mathf.Sin(vurT / .3f * Mathf.PI) * -.55f : guc * .7f; Oyuncu.ozel = Poz.Balyoz; Oyuncu.ozelAyar = new PozAyar { q = 1 - guc * .25f }; var el = (Oyuncu.n.t.localToWorldMatrix * Oyuncu.s.m[4]).MultiplyPoint3x4(Insan.SAG_EL); var uc = duR + yn * .62f + sa * (.06f - sk) + Vector3.up * (.05f + Mathf.Abs(sk) * .3f); sopa.t.SetPositionAndRotation(uc + (el - uc).normalized * .92f, Quaternion.FromToRotation(Vector3.up, el - uc) * Quaternion.Euler(0, aci * Mathf.Rad2Deg, 0)); sopa.Yaz(dt);
            var or_ = new Vector3(p.x, h, p.y); float gr = Arayuz.dikey ? 4.6f : 3.6f; float ka = Mathf.Clamp(aci, -.5f, .5f) * .6f; Kam(new Vector3(Mathf.Lerp(p.x, DU.GOLF_X[yol], .4f) - Mathf.Sin(ka) * gr, h + (Arayuz.dikey ? 3.4f : 2.7f), p.y - gr), or_ + new Vector3(0, 0, 3.4f), 50, 64); Yaz((yol + 1) + ". yol · " + vurus + " vuruş", "Toplam " + toplam + " · en çok " + ENCOK);
        }
        Vector3 duR; Nesne kanat; void Kanat(float dt, float h) { if (kanat == null) { var y = new Yapi { kemik = 0 }; for (int i = 0; i < 4; i++) y.At(0, 0, 0, new Vector3(0, 0, i * Mathf.PI / 2), () => { y.Boru(0, 0, 0, 0, 1.45f, 0, .03f, 0x7a5230, 4); y.Kutu(.13f, .85f, 0, .24f, 1.1f, .02f, 0xf6f4ee); }); kanat = new Nesne("GolfKanat", y.Ag("GolfKanat", 1)); } kanat.t.SetPositionAndRotation(new Vector3(287, h + 1.5f, 266.52f), Quaternion.Euler(0, 0, Donen * Mathf.Rad2Deg / 2)); kanat.Yaz(dt); }
        public override void Dunya(float dt) { if (kanat != null) { kanat.Acik = Gor(287, 267, 60); if (!Aktif && kanat.Acik) { t += dt; Kanat(dt, H); } } else if (Gor(287, 267, 60)) Kanat(dt, H); }
        void Kut(float x0, float x1, float z0, float z1) { float cx = Mathf.Clamp(p.x, x0, x1), cz = Mathf.Clamp(p.y, z0, z1); var d = new Vector2(p.x - cx, p.y - cz); float u = d.magnitude; if (u >= R) return; if (u < .0001f) { p.y = p.y < (z0 + z1) / 2 ? z0 - R : z1 + R; v.y *= -.7f; return; } var n = d / u; p = new Vector2(cx, cz) + n * R; float k = Vector2.Dot(v, n); if (k < 0) { v -= n * k * 1.72f; if (k < -.6f) Ses.Cal("tahta", Mathf.Min(.7f, -k * .12f)); } }
        void Fizik(float dt, Vector2 d)
        {
            float X = DU.GOLF_X[yol], W = DU.GOLF_W; p += v * dt; v = Vector2.MoveTowards(v, default, dt * 1.15f) * (1 - dt * .32f); if (Mathf.Abs(p.x - X) > W - R) { p.x = X + Mathf.Sign(p.x - X) * (W - R); v.x *= -.72f; if (Mathf.Abs(v.x) > .5f) Ses.Cal("tahta", .3f); } if (p.y < DU.GOLF_Z0 + R) { p.y = DU.GOLF_Z0 + R; v.y *= -.72f; } if (p.y > DU.GOLF_Z1 - R) { p.y = DU.GOLF_Z1 - R; v.y *= -.72f; Ses.Cal("tahta", .4f); }
            if (yol == 1) { Kut(285.6f, 286.5f, 266.6f, 267.4f); Kut(287.5f, 288.4f, 266.6f, 267.4f); if (Kapali && v.y > 0) Kut(286.5f, 287.5f, 266.45f, 266.6f); } if (yol == 2) { Kut(291.6f, 293.4f, 265.09f, 265.31f); Kut(292.6f, 294.4f, 268.89f, 269.11f); } float u = (p - d).magnitude; if (u < .17f) { if (v.magnitude < 4.2f) { girdi = true; p = d; v = default; Ses.Cal("teneke", .6f); } else v += (d - p) * dt * 30; }
        }
        void Son() { int q = toplam; bool r = Rekor(100 - q); Q.sayi++; Bitir(q <= 6 ? 75 : q <= 9 ? 45 : q <= 13 ? 25 : 10, q <= 6 ? 6 : q <= 9 ? 4 : 1, "Üç yol, " + q + " vuruş", q <= 6 ? "Değirmenci sana unvan verdi: Rüzgâr Abi." : r ? "Yeni rekorun. Çimen bile alkışladı." : "Top yoruldu, sen dinç kaldın.", q <= 9); }
    }

    /// İp atlama: iki çocuk çevirir, ip ayağının altına gelince zıpla. Gittikçe hızlanır.
    public sealed class IpAtla : Oyuncak
    {
        Nesne ip, c1, c2; readonly Iskelet s1 = new Iskelet(), s2 = new Iskelet(); float faz, hiz, h, v, sonT; int say, can; bool yerde; const float UZ = 3.1f; const int B = 14;
        public IpAtla() { id = "ip"; ad = "İp atlama"; alt = "Ada meydanında. İp ayağına gelince zıpla."; ikon = Ikon.kos; basla = "İpe gir"; x = DU.IP.x; z = DU.IP.y; yon = Mathf.PI; dugme = "Zıpla"; dugmeIkon = Ikon.zipla; yarim = "İpten çıktın. Çocuklar sonraki sırayı bekliyor."; }
        public override void Kur()
        {
            var y = new Yapi { kemik = 0 }; for (int i = 0; i < B; i++) { y.kemik = i; y.Boru(0, 0, -.02f, 0, 0, 1.02f, .022f, i % 2 == 0 ? 0xf0642a : 0xf6f4ee, 5); } ip = new Nesne("AtlamaIpi", y.Ag("AtlamaIpi", 8)); c1 = new Nesne("IpCocuk", Insan.Ag(new Gorunus { ten = 0xe6b48f, sac = 0x5a3a1c, sacTip = "at", ust = 0xe07ab0, alt = 0x2f7fae, ayak = 0xf6f4ee, kisaKol = true, kilo = .95f }), s1.m); c2 = new Nesne("IpCocuk", Insan.Ag(new Gorunus { ten = 0xd8a07a, sac = 0x1d1410, sacTip = "dik", ust = 0x3f9e5a, alt = 0x7a5230, ayak = 0xc8402f, kisaKol = true, kilo = .95f }), s2.m); c1.t.localScale = c2.t.localScale = Vector3.one * .72f; Test.Deger("ipsay", () => say);
        }
        public override void Dunya(float dt) { bool g = Gor(x, z, 70); ip.Acik = c1.Acik = c2.Acik = g; if (!g) return; if (!Aktif) faz += dt * 3.4f; Ciz(dt); }
        void Ciz(float dt)
        {
            float y0 = Zemin(x, z); s1.Uygula(Poz.Firlat, dt, new PozAyar { q = .25f + .15f * Mathf.Sin(faz) }); s2.Uygula(Poz.Firlat, dt, new PozAyar { q = .25f + .15f * Mathf.Sin(faz) }); c1.Koy(x - UZ, y0, z, Mathf.PI / 2); c2.Koy(x + UZ, y0, z, -Mathf.PI / 2); c1.Yaz(dt); c2.Yaz(dt); ip.t.position = new Vector3(x, y0, z); var d = new Vector3(0, -Mathf.Cos(faz), Mathf.Sin(faz)); Vector3 P(int i) { float u = i / (float)B * 2 - 1; return new Vector3(u * (UZ - .32f), 1.02f - .28f * u * u, 0) + d * (.98f * (1 - u * u)); } for (int i = 0; i < B; i++) { Vector3 a = P(i), b = P(i + 1); ip.m[i] = Matrix4x4.TRS(a, Quaternion.LookRotation(b - a), new Vector3(1, 1, (b - a).magnitude)); } ip.Yaz(dt);
        }
        protected override void Basladi() { say = 0; can = 3; hiz = 4; h = v = 0; faz = Mathf.PI; yerde = true; sonT = 0; Arayuz.Mesaj("İp atlama", "İp öne gelip inerken " + Tusu + ". Üç hakkın var, ip hızlanır.", ikon, 5, null); }
        protected override void Oyna(float dt)
        {
            sonT -= dt; float ef = faz; if (sonT <= 0) faz += hiz * dt; float al = Mathf.Repeat(faz, TAU), kalan = (TAU - al) / hiz; bool bas = oto ? yerde && kalan < .2f : Bas(); if (bas && yerde && sonT <= 0) { v = 3.7f; yerde = false; Ses.Cal("sicra", .6f); } if (!yerde) { v -= 12.5f * dt; h += v * dt; if (h <= 0) { h = 0; v = 0; yerde = true; Ses.Cal("adim", .5f); } }
            if (sonT <= 0 && Mathf.Floor(faz / TAU) > Mathf.Floor(ef / TAU)) { if (h > .07f) { say++; hiz = Mathf.Min(10.4f, hiz + .13f); Ses.Cal("tik", .7f); Oyuncu.Toz(x, Zemin(x, z), z, .16f, 1); if (say % 10 == 0) { Ses.Cal("alkis", .7f); Arayuz.KisaMesaj(say + " oldu! " + G.Sec("Çocuklar saymayı öğrendi.", "İp ısındı.", "Tekerleme bitti, baştan alıyorlar."), 1); } } else { can--; sonT = 1.1f; faz = Mathf.Floor(faz / TAU) * TAU + Mathf.PI * .1f; hiz = Mathf.Max(4, hiz - 1.2f); Ses.Cal("dustu", .5f); Kopru.Titret(40); Kamera.sars = .12f; Arayuz.KisaMesaj(G.Sec("Takıldın! Çocuklar göz devirdi.", "İp seni sevdi, bırakmadı.", "\"Amca bir daha dene.\""), 2); faz += Mathf.PI * .9f; if (can <= 0) { Son(); return; } } }
            tasi = (new Vector3(x, Zemin(x, z) + h, z), Quaternion.Euler(0, 180, 0)); Oyuncu.ozel = h > .02f ? Poz.Asili : Poz.Bekle; if (h > .02f) Oyuncu.ozel = Poz.Bekle; float y0 = Zemin(x, z); Kam(new Vector3(x + 1.3f, y0 + 1.75f, z - (Arayuz.dikey ? 8.6f : 5.4f)), new Vector3(x, y0 + 1, z), 52, 60); bool si = kalan < .3f; Cubuk(sonT > 0 ? "Hazırlan" : si ? "ZIPLA!" : "İp geliyor", sonT > 0 ? 0 : al / TAU, si ? Arayuz.YES : Arayuz.SARI); Yaz("İp · " + say, can + " hakkın kaldı");
        }
        void Son() { bool r = Rekor(say); Q.sayi += say; int n = say; Bitir(Mathf.Min(80, n * 2), n >= 30 ? 5 : n >= 12 ? 3 : 1, n + " kere atladın", n >= 30 ? "Çocuklar seni takıma aldı. Kaptansın." : r ? "Yeni rekorun. Dizler itiraz dilekçesi yazdı." : "İp kazandı, sen terledin.", n >= 12); }
    }
}
