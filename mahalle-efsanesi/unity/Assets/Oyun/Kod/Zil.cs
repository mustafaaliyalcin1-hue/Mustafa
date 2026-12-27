using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    /// Zile basıp kaçma: apartman zillerinden birine bas, biri camdan bakmadan uzaklaş. Yakında kalana terlik gelir.
    public sealed class Zil : Oyuncak
    {
        const float UZAK = 17; struct Kapi { public float x, z, yon, cam; public string ad; }   // cam: terliğin geldiği pencerenin yüksekliği
        static readonly Kapi[] KAPI = { new Kapi { x = -31.6f, z = 3.55f, cam = 7.2f, ad = "Berberin üstü" }, new Kapi { x = 34.4f, z = 3.55f, cam = 7.2f, ad = "Veterinerin üstü" }, new Kapi { x = 110.9f, z = 3.55f, cam = 9.6f, ad = "Çatlak Apartmanı" }, new Kapi { x = -43.2f, z = 16.45f, yon = Mathf.PI, cam = 7.2f, ad = "Terzinin üstü" }, new Kapi { x = -19.4f, z = 16.45f, yon = Mathf.PI, cam = 7.2f, ad = "Eczanenin üstü" }, new Kapi { x = 274.3f, z = 3.55f, cam = 7.2f, ad = "Kebapçının üstü" } };
        static readonly string[] KIM = { "Kim o?", "Yine mi siz!", "Kapıda kimse yok ki!", "Tanrı misafiri mi?", "Bekle, iniyorum!" }, KIZ = { "Al sana zil!", "Terliğimi de geri getir!", "Annene söyleyeceğim!" }, KACTI = { "Hay Allah, rüzgâr herhalde.", "Bu zil kendi kendine çalıyor.", "Kedi basmıştır." };
        Nesne terlik; int no = -1, zincir; float bakT, zinT; bool bakti, atti; Vector3 tp, tv; float tt;
        public Zil() { id = "zil"; ad = "Zile bas, kaç"; alt = "Altı apartmanda altı zil. Terlik menzili " + UZAK + " metre."; ikon = Ikon.zil; x = KAPI[0].x; z = KAPI[0].z + 1.2f; gezer = true; duzen = 'y'; yarim = "Kaçarken başka işe karıştın."; }
        public override void Kur()
        {
            var y = new Yapi { kemik = 0 }; Rk p = 0xe05a7a; y.Kutu(0, 0, 0, .13f, .035f, .32f, p, new Ay { ust = 0xf6c0cc }); y.Boru(-.06f, .02f, .02f, 0, .075f, .06f, .02f, p * .8f, 5); y.Boru(.06f, .02f, .02f, 0, .075f, .06f, .02f, p * .8f, 5); terlik = new Nesne("Terlik", y.Ag("Terlik", .5f)) { Acik = false };
            y = new Yapi { kemik = 0 }; y.Kutu(0, 0, .03f, .3f, .46f, .05f, 0xb9b2a4); y.parlak = .5f; for (int i = 0; i < 4; i++) { y.Kutu(-.05f, .15f - i * .1f, .06f, .15f, .055f, .01f, 0xf6f1e4); y.Kure(.09f, .15f - i * .1f, .062f, .026f, .026f, .018f, 0xd8a53c, new Ay { s = 8, t = 5 }); } var pano = y.Ag("ZilPano");
            for (int i = 0; i < KAPI.Length; i++) { int n = i; var k = KAPI[i]; float d = k.yon == 0 ? 1 : -1; new Nesne("ZilPano", pano).Koy(k.x, Zemin(k.x, k.z + d * 1.4f) + 1.4f, k.z, k.yon); Kisiler.NoktaEkle(new Nokta { x = k.x, z = k.z + d * 1.25f, r = 1.5f, zayif = true, yazi = () => suren == null && Olur ? "Zile bas" : null, fn = () => Cal(n) }); }
            Test.Ekle("zilbas", a => { int n = int.Parse(a[1]); var k = KAPI[n]; Oyuncu.Isinla(k.x, k.z + (k.yon == 0 ? 1.2f : -1.2f), 0); Cal(n); }); Test.Deger("zilzincir", () => zincir);
        }
        void Cal(int n) { no = n; Basla(); }
        protected override void Basladi() { if (no < 0) no = 0; bakT = G.Ras(1.9f, 2.7f); bakti = atti = false; tt = 0; Ses.Cal("zil", 1, Kapida); Kopru.Titret(30); if (zinT <= 0) zincir = 0; }
        protected override void Kapandi() { terlik.Acik = false; if (!bakti) zincir = 0; }
        Vector3 Kapida => new Vector3(KAPI[no].x, Zemin(KAPI[no].x, KAPI[no].z) + 1.4f, KAPI[no].z); Vector3 Cam => Kapida + new Vector3(KAPI[no].yon == 0 ? -1.5f : 1.5f, KAPI[no].cam - 1.4f, KAPI[no].yon == 0 ? .4f : -.4f);
        public override void Dunya(float dt) { if (zinT > 0 && !Aktif) zinT -= dt; }
        protected override void Oyna(float dt)
        {
            float u = G.Uzak(KAPI[no].x, KAPI[no].z); Yaz(u > UZAK ? "Kaçtın sayılır" : "KAÇ!", zincir > 0 ? zincir + 1 + ". zil · üst üste" : KAPI[no].ad); Cubuk(Mathf.Min((int)u, (int)UZAK) + " / " + UZAK + " m", u / UZAK, u > UZAK ? Arayuz.YES : u > 9 ? Arayuz.SARI : Arayuz.KIR);
            if (t > .5f && t - dt <= .5f) Ses.Cal("zil", .7f, Kapida);
            if (!bakti && t > bakT) { bakti = true; Ses.Cal("cam", .5f, Cam); Konusma.Balon(() => Cam - Vector3.up * 1.6f, u > UZAK ? G.Sec(KACTI) : G.Sec(KIM), 2.2f); if (u > UZAK) { Kactin(); return; } }
            if (bakti && !atti && t > bakT + .9f) { if (u > UZAK) { Kactin(); return; } atti = true; tp = Cam; const float S = .85f; var h = Oyuncu.Yer + new Vector3(Oyuncu.vx, 0, Oyuncu.vz) * (S * .75f) + Vector3.up * .9f; tv = (h - tp) / S + Vector3.up * (.5f * 9.8f * S); tt = 0; terlik.Acik = true; Ses.Cal("iska", 1, Cam); Konusma.Balon(() => Cam - Vector3.up * 1.6f, G.Sec(KIZ), 2); }
            if (!atti) return; tt += dt; tv.y -= 9.8f * dt; tp += tv * dt; terlik.t.position = tp; terlik.m[0] = Matrix4x4.Rotate(Quaternion.Euler(tt * 700, tt * 300, 0)); terlik.Yaz(dt);
            if ((tp - (Oyuncu.Yer + Vector3.up * .9f)).sqrMagnitude < .75f) { Ses.Cal("tokat", 1); Kamera.sars = .3f; Kopru.Titret(90); var y = new Vector2(tv.x, tv.z).normalized * 3; zincir = 0; zinT = 0; Bitir(0, 0, "Terlik yedin", G.Sec("Otuz sekiz numara, bilekten atış.", "Teyze olimpiyat adayıymış.", "Terliği iade etmen bekleniyor."), false); Oyuncu.It(y.x, y.y, .3f); return; }
            if (tp.y < Zemin(tp.x, tp.z) + .05f) { Ses.Cal("carp", .4f, tp); Kactin(); }
        }
        void Kactin() { zincir++; zinT = 45; Q.sayi++; int s = zincir; Rekor(s); bakti = true; Bitir(Mathf.Min(8 + s * 6, 50), Mathf.Min(1 + s, 5), s > 1 ? s + ". zil, hâlâ yakalanmadın" : "Kaçtın!", atti ? "Terlik kaldırıma düştü. Arkandan uzun bir laf geldi, yarısı rüzgâra gitti." : "Kimse görmedi. Sıradaki zile 45 saniyen var."); }
    }
}
