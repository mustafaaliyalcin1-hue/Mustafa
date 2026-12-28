using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    /// Parktaki kumda misket: yönü ayarla, basılı tutup bırak. Halkanın dışına çıkan misket senin olur.
    public sealed class Misket : Oyuncak
    {
        const int N = 7, ATIS = 6; const float R = 1.05f, RB = .085f; readonly Vector2[] p = new Vector2[N + 1], v = new Vector2[N + 1]; readonly bool[] cikti = new bool[N + 1]; readonly Quaternion[] don = new Quaternion[N + 1];
        Nesne halka, bilye, ok; float cx, h, aci; int atis, alinan, atisTa; bool yuvar;

        public Misket() { id = "misket"; ad = "Misket"; alt = "Parkın kumunda. Halkadan çıkan misket senindir."; ikon = Ikon.daire; basla = "Misket oyna"; x = 39.9f; z = 50.9f; yon = Mathf.PI / 2; dugme = "Vur"; dugmeIkon = Ikon.daire; yarim = "Misketleri cebine koyamadan kalktın."; }
        public override void Kur()
        {
            cx = x + 3.5f; h = Zemin(cx, z) + .04f; var y = new Yapi { kemik = 0 }; Cember(y, R, .035f, .015f, 0xf6f1e4); Cember(y, 2.02f, .02f, .014f, 0xe8dcc0); halka = new Nesne("MisketHalka", y.Ag("MisketHalka", .2f)); halka.Koy(cx, h, z, 0);
            Rk[] rk = { 0xd8432f, 0x2f7fae, 0x3f9e5a, 0xf2b91f, 0x8a4fae, 0xe07ab0, 0x2fb0b0, 0xf4f1ea }; y = new Yapi { parlak = .9f }; for (int i = 0; i <= N; i++) { y.kemik = i; y.Kure(0, 0, 0, RB, RB, RB, rk[i], new Ay { s = 12, t = 8 }); y.Kure(0, 0, 0, RB * 1.02f, RB * .3f, RB * 1.02f, i == N ? (Rk)0xc8202a : rk[i] * .55f, new Ay { s = 12, t = 4 }); } bilye = new Nesne("Misketler", y.Ag("Misketler", 4));
            y = new Yapi { kemik = 0 }; y.Isik(.5f, 0); y.Kutu(0, 0, .5f, .045f, .012f, 1, 0xf2b91f); y.kemik = 1; y.Silindir(0, 0, .09f, .09f, 0, .18f, 4, 0xf2b91f, new Ay { don = new Vector3(Mathf.PI / 2, 0, 0) }); ok = new Nesne("MisketOk", y.Ag("MisketOk", 2)); ok.Acik = false; Diz(); Ciz(0);
        }
        void Diz() { for (int i = 0; i < N; i++) { float a = i * TAU / 6; p[i] = i == 6 ? default : new Vector2(Mathf.Sin(a), Mathf.Cos(a)) * .37f; } for (int i = 0; i <= N; i++) { v[i] = default; cikti[i] = false; don[i] = Quaternion.Euler(i * 40, i * 70, 0); } Basa(); }
        void Basa() { p[N] = new Vector2(-2.03f, 0); v[N] = default; cikti[N] = false; }
        protected override void Basladi() { Diz(); atis = alinan = 0; aci = 0; yuvar = false; Arayuz.Mesaj("Misket", "Sağ sol ile yönünü ver. " + Tusu + " basılıyken güç dolar, bırakınca gider.", ikon, 5, null); }
        protected override void Kapandi() { ok.Acik = false; Diz(); Ciz(0); }
        public override void Dunya(float dt) { bool g = Gor(cx, z, 45); halka.Acik = bilye.Acik = g; if (g) { halka.Yaz(dt); bilye.Yaz(dt); } }

        protected override void Oyna(float dt)
        {
            Oyuncu.ozel = Poz.Comel; Oyuncu.ozelAyar = new PozAyar { q = guc }; Kam(new Vector3(cx - 4.9f, h + 2.5f, z + 1.35f), new Vector3(cx - .35f, h, z), 40, 56);
            if (yuvar) { for (int k = 0; k < 4; k++) Fizik(dt / 4); bool dur = true; for (int i = 0; i <= N; i++) if (v[i] != default) dur = false; if (dur) { yuvar = false; if (atisTa == 0) Arayuz.KisaMesaj(G.Sec("Kum aldı, misket kaldı.", "Halka yerinden kıpırdamadı.", "Bilekten vuracaktın."), 0); else if (atisTa > 1) Arayuz.KisaMesaj(atisTa + " misket birden!", 1); Basa(); if (alinan >= N || atis >= ATIS) { Son(); return; } } }
            else
            {
                if (oto) { float en = 9, he = 0; for (int i = 0; i < N; i++) if (!cikti[i]) { float a = -Mathf.Atan2(p[i].y, p[i].x + 2.03f); if (Mathf.Abs(a) < en) { en = Mathf.Abs(a); he = a; } } aci = he; } else aci = Mathf.Clamp(aci + Girdi.yon.x * dt * .55f, -.6f, .6f);
                if (t > .5f && Gucle(dt, .85f, .85f)) { atis++; atisTa = 0; yuvar = true; v[N] = new Vector2(Mathf.Cos(aci), -Mathf.Sin(aci)) * (1.8f + guc * 5.4f); Ses.Cal("misket", 1, Yer(cx - 2, z)); guc = 0; } else if (guc > 0) Cubuk("Güç", guc, guc > .8f ? Arayuz.KIR : guc > .45f ? Arayuz.SARI : Arayuz.YES);
            }
            Yaz("Misket · " + alinan + "/" + N, yuvar ? "Yuvarlanıyor…" : ATIS - atis + " atış kaldı"); Ciz(dt);
        }
        void Fizik(float dt)
        {
            for (int i = 0; i <= N; i++) { float s = v[i].magnitude; if (s < .04f) { v[i] = default; continue; } v[i] *= Mathf.Max(0, s - 1.75f * dt) / s; p[i] += v[i] * dt; don[i] = Quaternion.AngleAxis(s * dt / RB * Mathf.Rad2Deg, new Vector3(v[i].y, 0, -v[i].x).normalized) * don[i]; }
            for (int i = 0; i <= N; i++) for (int j = i + 1; j <= N; j++) { var d = p[j] - p[i]; float u = d.magnitude; if (u >= RB * 2 || u < 1e-4f) continue; d /= u; float k = (RB * 2 - u) / 2; p[i] -= d * k; p[j] += d * k; float c = Vector2.Dot(v[i] - v[j], d); if (c <= 0) continue; v[i] -= d * (c * .95f); v[j] += d * (c * .95f); if (c > .3f) Ses.Cal("misket", Mathf.Clamp01(c / 3), Yer(cx, z)); }
            for (int i = 0; i < N; i++) if (!cikti[i] && p[i].magnitude > R + RB) { cikti[i] = true; alinan++; atisTa++; Ses.Cal("para", .7f); Kopru.Titret(20); for (int e = 0; e < 6; e++) Oyun.parca.Ekle(new Vector3(cx + p[i].x, h + .1f, z + p[i].y), new Vector3(G.Ras(-.6f, .6f), G.Ras(.6f, 1.6f), G.Ras(-.6f, .6f)), .6f, .05f, .02f, new Color32(255, 220, 90, 255), .9f, 4); }
        }
        void Ciz(float dt)
        {
            bilye.Koy(cx, h, z, 0); for (int i = 0; i <= N; i++) bilye.m[i] = i == N && !Aktif ? Matrix4x4.zero : Matrix4x4.TRS(new Vector3(p[i].x, RB, p[i].y), don[i], cikti[i] && v[i] == default ? Vector3.zero : Vector3.one);
            ok.Acik = Aktif && !yuvar; if (!ok.Acik) return; float b = .35f + guc * .75f; ok.Koy(cx - 2.03f, h + .03f, z, Mathf.PI / 2 + aci); ok.m[0] = Matrix4x4.TRS(new Vector3(0, 0, .14f), Quaternion.identity, new Vector3(1, 1, b)); ok.m[1] = Matrix4x4.Translate(new Vector3(0, 0, .14f + b)); ok.Yaz(dt);
        }
        void Son()
        {
            int n = alinan; Q.sayi += n; bool rek = Rekor(n); Bitir(n * 7, n >= 5 ? 5 : n >= 3 ? 3 : 1, n >= N ? "Halka boşaldı!" : n + " misket kazandın", n >= N ? "Çocuklar toplandı, misketlerini saklıyorlar." : n >= 4 ? "Bakkal Hilmi tanesine 7 TL verdi. Veresiye vermez, miskete verir." : "Isınma turuydu. Kum da kaygandı zaten.", n >= 3);
        }
    }
}
