using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    /// Lunaparkta teneke devirme: beş top, on teneke. Alttakiler gidince üsttekiler de düşer.
    public sealed class Teneke : Oyuncak
    {
        const int N = 10, TOP = 5; const float RAF = 1.02f, UZ = 4.4f, R = .1f, B = .25f; Nesne kutu, top, nisan; readonly Vector3[] p = new Vector3[N], v = new Vector3[N]; readonly byte[] hal = new byte[N]; readonly Quaternion[] don = new Quaternion[N]; readonly int[] sat = new int[N], sir = new int[N];   // hal: 0 ayakta, 1 uçuyor, 2 yerde
        Vector2 n; Vector3 tp, tv; bool ucus; int kalan, dusen; float bekT, bitT, salla;
        public Teneke() { id = "teneke"; ad = "Teneke devirme"; alt = "Lunaparkta. Beş top, on teneke."; ikon = Ikon.hedefNokta; basla = "Teneke devir"; ucret = 15; x = 333.5f; z = 100.4f; yon = Mathf.PI; dugme = "Fırlat"; dugmeIkon = Ikon.hedefNokta; yarim = "Topları bıraktın, tenekeler rahatladı."; }
        public override void Kur()
        {
            int i = 0; for (int r = 0; r < 4; r++) for (int k = 0; k < 4 - r; k++) { sat[i] = r; sir[i++] = k; } var y = new Yapi { parlak = .6f }; Rk[] c = { 0xd8432f, 0x2f7fae, 0xf2b91f, 0x3f9e5a }; for (i = 0; i < N; i++) { y.kemik = i; y.Silindir(0, 0, 0, R, R, B - .012f, 12, c[(sat[i] + sir[i]) % 4], new Ay { ust = 0xd9dde0, alt = 0xb9bec4 }); y.Silindir(0, 0, 0, R * 1.012f, R * 1.012f, .07f, 12, 0xf6f1e4); } kutu = new Nesne("Tenekeler", y.Ag("Tenekeler", 6));
            y = new Yapi { kemik = 0 }; y.Kure(0, 0, 0, .085f, .085f, .085f, 0xf2ead8); y.Simit(0, 0, 0, .083f, .012f, .012f, 14, 4, 0xc8202a); top = new Nesne("TenekeTop", y.Ag("TenekeTop", 1)) { Acik = false }; y = new Yapi { kemik = 0 }; y.Isik(1, 0); y.Simit(0, 0, 0, .14f, .014f, .014f, 22, 4, 0xfff0a0, new Vector3(Mathf.PI / 2, 0, 0)); y.Kure(0, 0, 0, .022f, .022f, .022f, 0xff6a3a); nisan = new Nesne("TenekeNisan", y.Ag("TenekeNisan", 1)) { Acik = false }; Diz();
        }
        float X0 => x; float Z0 => z - UZ; void Diz() { float h = Zemin(X0, Z0) + RAF; for (int i = 0; i < N; i++) { p[i] = new Vector3(X0 + (sir[i] - (3 - sat[i]) / 2f) * .23f, h + B * (sat[i] + .5f), Z0); v[i] = default; hal[i] = 0; don[i] = Quaternion.identity; } dusen = 0; }
        public override void Dunya(float dt) { kutu.Acik = Gor(x, z, 60); if (!kutu.Acik) return; kutu.t.position = new Vector3(X0, 0, Z0); for (int i = 0; i < N; i++) kutu.m[i] = Matrix4x4.TRS(p[i] - kutu.t.position, don[i], Vector3.one); kutu.Yaz(dt); }
        protected override void Basladi() { Diz(); kalan = TOP; ucus = false; n = new Vector2(.35f, .4f); bekT = .4f; bitT = 0; nisan.Acik = true; Arayuz.Mesaj("Teneke devirme", "Yönle nişan al, " + Tusu + ". Alttan vurursan üstü de gelir.", ikon, 4.5f, null); }
        protected override void Kapandi() { top.Acik = nisan.Acik = false; Diz(); }
        protected override void Oyna(float dt)
        {
            float h = Zemin(X0, Z0) + RAF; bekT -= dt; salla += dt; var g = Girdi.yon; bool at = Bas(); if (oto) { int en = -1; for (int i = 0; i < N && en < 0; i++) if (hal[i] == 0) en = i; if (en >= 0) { var f = new Vector2(-(p[en].x - X0), p[en].y - h) - n; g = Vector2.ClampMagnitude(f * 8, 1); at = f.magnitude < .07f && bekT < 0; } }
            n += g * dt * 1.05f; n.x = Mathf.Clamp(n.x, -.9f, .9f); n.y = Mathf.Clamp(n.y, .02f, 1.25f); float gz = ucus ? 0 : 1; var nk = n + new Vector2(Mathf.Sin(salla * 1.9f), Mathf.Cos(salla * 2.7f)) * (.055f * gz); var hd = new Vector3(X0 - nk.x, h + nk.y, Z0 + .16f); nisan.t.position = hd; nisan.Yaz(dt); Kam(Arayuz.dikey ? new Vector3(x + .2f, h + 1.95f, z + 1.8f) : new Vector3(x + .85f, h + 1.2f, z + 1.05f), new Vector3(X0, h + .42f, Z0), 38, 50);
            Oyuncu.ozel = Poz.Firlat; Oyuncu.ozelAyar = new PozAyar { q = ucus || bekT > .1f && kalan < TOP ? 1 : .25f };
            if (!ucus && at && bekT <= 0 && kalan > 0 && bitT <= 0) { kalan--; ucus = true; tp = new Vector3(x - .3f, h + .55f, z - .55f); const float S = .3f; tv = (new Vector3(hd.x, hd.y, Z0) - tp) / S; tv.y += .5f * 5 * S; top.Acik = true; Ses.Cal("iska"); }
            if (ucus)
            {
                float oz = tp.z; tv.y -= 5 * dt; tp += tv * dt; top.t.position = tp; top.m[0] = Matrix4x4.Rotate(Quaternion.Euler(t * 900, 0, 0)); top.Yaz(dt); if (oz > Z0 && tp.z <= Z0) { int vur = 0; for (int i = 0; i < N; i++) { if (hal[i] != 0) continue; float dx = p[i].x - tp.x, dy = p[i].y - tp.y; if (Mathf.Abs(dx) < R + .09f && Mathf.Abs(dy) < B / 2 + .085f) { Ucur(i, new Vector3(dx * 9 + tv.x * .3f, 1.6f + dy * 5, -4.2f)); vur++; } } if (vur > 0) { Ses.Cal("teneke", 1.1f); Kamera.sars = .12f; Kopru.Titret(35); } }
                if (tp.z < Z0 - 1.3f || tp.y < h - RAF) { ucus = false; top.Acik = false; bekT = .45f; Ses.Cal("tahta", .5f, tp); }
            }
            for (int i = 0; i < N; i++)
            {
                if (hal[i] == 0 && sat[i] > 0 && !Destek(i)) Ucur(i, new Vector3(G.Ras(-.5f, .5f), .1f, G.Ras(-.5f, .3f))); if (hal[i] != 1) continue; v[i].y -= 9.8f * dt; p[i] += v[i] * dt; don[i] = Quaternion.AngleAxis(dt * 420, new Vector3(1, .2f, i % 2 == 0 ? .6f : -.6f)) * don[i]; float ye = Zemin(p[i].x, p[i].z) + R; if (p[i].z < Z0 - 1.25f) { p[i].z = Z0 - 1.25f; v[i].z *= -.3f; } if (p[i].y < ye) { p[i].y = ye; if (v[i].y < -1.6f) { v[i] = new Vector3(v[i].x * .6f, -v[i].y * .35f, v[i].z * .5f); Ses.Cal("teneke", .45f, p[i]); } else { hal[i] = 2; v[i] = default; don[i] = Quaternion.Euler(90, i * 47, 0); } }
            }
            Yaz("Teneke · " + dusen + "/" + N, kalan + " top kaldı"); if (bitT > 0) { bitT -= dt; if (bitT <= 0) Son(); } else if (!ucus && (dusen >= N || kalan == 0 && bekT < -.4f)) bitT = .7f;
        }
        void Ucur(int i, Vector3 h) { hal[i] = 1; v[i] = h; dusen++; }
        /// Üst sıradaki teneke, altındaki iki tenekeye oturur; biri gidince düşer.
        bool Destek(int i) { int a = 0; for (int k = 0; k < N; k++) if (hal[k] == 0 && sat[k] == sat[i] - 1 && (sir[k] == sir[i] || sir[k] == sir[i] + 1)) a++; return a == 2; }
        void Son() { int d = dusen; Q.sayi += d; Rekor(d); Bitir(d >= N ? 75 + kalan * 15 : d * 4, d >= N ? 6 : d >= 6 ? 3 : 1, d >= N ? "Hepsi yerde!" : d + " teneke", d >= N ? "Tezgâhtar peluş ayıyı sakladı, parasını verdi." : d >= 6 ? "Tezgâhtar terledi, belli etmedi." : "Tenekeler sana selam söyledi.", d >= 6); }
    }

    /// Güç kulesi: hızla akan göstergeyi tepede yakala, tokmağı indir, çanı çal.
    public sealed class GucKulesi : Oyuncak
    {
        const int HAK = 3; public const float BOY = 5.6f; Nesne tokmak, puk; int hak; float vur, pukY, pukHedef, bekT, enIyi, son; bool caldi, indi;
        public GucKulesi() { id = "kule"; ad = "Güç kulesi"; alt = "Lunaparkta. Göstergeyi tepede yakala, çanı çal."; ikon = Ikon.cekic; basla = "Tokmağı al"; ucret = 10; x = 352.6f; z = 81.4f; yon = 0; dugme = "Vur"; dugmeIkon = Ikon.cekic; yarim = "Tokmağı bıraktın, ayağına düşmedi."; }
        public float KX => x; public float KZ => z + 1.5f;
        public override void Kur()
        {
            var y = new Yapi { kemik = 0 }; y.Boru(0, -.35f, 0, 0, .75f, 0, .028f, 0x9a6236, 7); y.At(0, .78f, 0, () => { y.Boru(-.2f, 0, 0, .2f, 0, 0, .12f, 0x7a4a26, 12); foreach (int e in IKI) y.Boru(e * .15f, 0, 0, e * .19f, 0, 0, .126f, 0xb9bec4, 12); }); tokmak = new Nesne("Tokmak", y.Ag("Tokmak", 1)) { Acik = false };
            y = new Yapi { kemik = 0 }; y.Isik(.6f, 0); y.Kutu(0, 0, 0, .34f, .16f, .1f, 0xffe27a); y.Kutu(0, 0, .03f, .26f, .08f, .1f, 0xd8302a); puk = new Nesne("KulePuk", y.Ag("KulePuk", 1)); Test.Deger("kulevurus", () => son);
        }
        public override void Dunya(float dt) { puk.Acik = Gor(KX, KZ, 120); if (!puk.Acik) return; puk.Koy(KX, Zemin(KX, KZ) + .75f + pukY * BOY, KZ + .02f, Mathf.PI); puk.Yaz(dt); if (!Aktif) pukY = Mathf.Max(0, pukY - dt); }
        protected override void Basladi() { hak = HAK; vur = -1; enIyi = 0; bekT = .3f; tokmak.Acik = true; Arayuz.Mesaj("Güç kulesi", "Gösterge tepedeyken " + Tusu + ". Üç hakkın var.", ikon, 4.5f, null); }
        protected override void Kapandi() => tokmak.Acik = false;
        protected override void Oyna(float dt)
        {
            float h = Zemin(KX, KZ); if (vur < 0)
            {
                pukY = Mathf.Max(0, pukY - dt * 1.3f); bekT -= dt; float f = Mathf.PingPong(t * (1.7f + (HAK - hak) * .25f), 1); guc = 1 - (1 - f) * (1 - f) * (1 - f) * .15f - (1 - f) * .85f; Cubuk(guc > .93f ? "ŞİMDİ!" : "Güç", guc, guc > .93f ? Arayuz.YES : guc > .6f ? Arayuz.SARI : Arayuz.KIR); if (bekT <= 0 && (oto ? guc > .96f : Bas())) { son = guc; hak--; vur = 0; indi = caldi = false; Ses.Cal("ihh", .9f); }
            }
            else
            {
                vur += dt; if (!indi && vur > .16f) { indi = true; pukHedef = son > .93f ? 1 : Mathf.Pow(son, 1.6f) * .97f; Ses.Cal("tahta", 1.3f); Ses.Cal("carp", .7f); Kamera.sars = .25f; Kopru.Titret(60); for (int i = 0; i < 8; i++) Oyuncu.Toz(KX, h + .3f, z + 1, .3f, 1.6f); }
                if (indi) { float o = pukY, a = (vur - .16f) / .55f; pukY = pukHedef * (1 - (1 - Mathf.Min(1, a)) * (1 - Mathf.Min(1, a))); if (pukHedef >= 1 && pukY > .985f && !caldi) { caldi = true; Ses.Cal("gong", 1.2f); Ses.Cal("alkis", .8f); Yaris.Konfeti(new Vector3(KX, h + 2.6f, z)); } }
                Cubuk(caldi ? "ÇAN ÇALDI!" : "%" + Mathf.RoundToInt(son * 100), son, caldi ? Arayuz.YES : Arayuz.SARI); if (vur > (caldi ? 2.2f : 1.5f)) { enIyi = Mathf.Max(enIyi, son); vur = -1; bekT = .35f; if (!caldi) Arayuz.KisaMesaj(son > .8f ? "Az kaldı! Çan ürperdi." : son > .5f ? "Komşunun çocuğu da oraya kadar çıkarıyor." : "Sivrisinek vursa oraya çıkardı.", 0); if (hak <= 0 || caldi) { Son(); return; } }
            }
            Yaz("Güç kulesi", hak + " hakkın kaldı"); Oyuncu.ozel = Poz.Balyoz; Oyuncu.ozelAyar = new PozAyar { q = vur >= 0 ? Mathf.Clamp01(vur / .16f) : 0 }; var m = Oyuncu.n.t.localToWorldMatrix * Oyuncu.s.m[4]; var el = m.MultiplyPoint3x4(Insan.SAG_EL); var sol = (Oyuncu.n.t.localToWorldMatrix * Oyuncu.s.m[6]).MultiplyPoint3x4(Insan.SOL_EL); el = (el + sol) * .5f; var uca = vur >= .1f ? new Vector3(0, -.35f, 1) : new Vector3(.12f, .9f, -.45f); tokmak.t.SetPositionAndRotation(el, Quaternion.Slerp(tokmak.t.rotation, Quaternion.FromToRotation(Vector3.up, uca), 1 - Mathf.Exp(-26 * dt))); tokmak.Yaz(dt);
            Kam(new Vector3(x + (Arayuz.dikey ? 2.4f : 3.4f), h + 1.5f, z - (Arayuz.dikey ? 5.8f : 4.4f)), new Vector3(KX - .2f, h + 2.75f, KZ), 62, 72);
        }
        void Son() { int y = Mathf.RoundToInt(enIyi * 100); bool c = caldi; if (c) Q.sayi++; Rekor(y); Bitir(c ? 60 + hak * 15 : y / 6, c ? 6 : 1, c ? "Çanı çaldın!" : "En iyi vuruş %" + y, c ? "Kuledeki amca kulağını tıkadı, elini sıktı." : "Tokmak ağır, moral hafif.", c); }
    }
}
