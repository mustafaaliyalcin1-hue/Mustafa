using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UI;
using static Mahalle.Harita;
using Rnd = UnityEngine.Random;

namespace Mahalle
{
    [Serializable] public class KZabita { public float yildiz; public int ceza, yakalanma, gonullu; }   // yildiz: 0 ya da 1–3 · ceza: bugüne dek ödenen

    /// Belediye zabıtası ve aranma derecesi (0–3 düdük): önce uyarı, sonra kovalamaca, sonunda Şaban'ın nutku ve makbuz.
    public static class Zabita
    {
        public static float Yildiz => G.k.zabita.yildiz;                  // 0: aranmıyor, ≥1: peşindeler
        public static int Sayi => Mathf.FloorToInt(G.k.zabita.yildiz + .001f);
        public static bool gozcu;                                         // çete dostluğu: doğruyken düdük iki kat hızlı susar (Cete her karede yazar)
        const float GORUS = 32, UZAK = 45, KACIS = 12, YAKA = 3.2f, YAKASN = 1.3f, HIZ = 17; const int CEZA = 120;

        sealed class Memur
        {
            public Bot b; public Araba a; public Nesne n; public Iskelet s; public float x, y, z, yon, v, uz = 99, gorT, lafT = 1.5f, elT, takT, ex, ez, hx, hz, araT, yan; public bool gor; public int i, j, k = -1;
            public Vector3 Yer => new Vector3(x, y, z);
            public void Oku() { if (b != null) { x = b.x; y = b.y; z = b.z; yon = b.yon; v = b.v; } else if (a != null) { x = a.x; y = a.y; z = a.z; yon = a.yon; v = a.v; } }
            public void Sil() { b?.Sil(); a?.Sil(); if (n != null) { var m = n.Ag; n.Sil(); UnityEngine.Object.Destroy(m); } }
        }
        static Memur yaya, devriye; static readonly List<Memur> takip = new List<Memur>(), giden = new List<Memur>(); static string neden = "Kaçtın";
        static float uyari, uyT, sucT = -9, sucP, aff, kacT, yakT, gorSn, dogT, bx, bz, hT, tT, kT, dT; static bool sahne, gizli, tutuk; static int sonNutuk = -1, sonLaf = -1; static float ex, ez, eyon, donT = -1;
        static readonly Color32 MAVI = new Color32(47, 107, 255, 255);

        // ---- Laflar
        static readonly string[] KOVA = { "Dur! Belediye!", "Kaçma, makbuz soğuyor!", "Sağa çek evladım!", "Plakanı ezberledim!", "Benzini cebimden koyuyorum!", "Düdüğüm yoruldu, dur artık!", "Annene söylerim bak!", "Koşturma beni, yemek yedim!" }, IKAZ = { "Hoop, yavaş!", "Gördüm seni!", "Bir daha görmeyeyim!", "Düdük boşuna mı?" };
        static readonly string[][] NUTUK = {
            new[] { "Bu düdüğü bana doğum günümde almadılar. Devlet verdi, zimmetli.", "Sen kaçtın, ben koştum. İkimiz de yorulduk ama ceza sana." },
            new[] { "Yirmi iki yıldır bu mahalledeyim. Kaçanların hepsi aynı köşede yorulur.", "Şu köşe. Bak, asfalt bile alışmış." },
            new[] { "Tutanak üç nüsha: biri sana, biri bana, biri rüzgâra.", "Üçüncüyü hep uçuruyorum. Mahallede arşivim geniş." },
            new[] { "Motor ulaşım aracıdır, roket değildir.", "Roket olsaydı ona da park cezası yazardım, o ayrı." },
            new[] { "Annen seni böyle mi yetiştirdi? Sordum, yetiştirmemiş.", "Demin aradım. Akşama mercimek varmış, geç kalma." },
            new[] { "Ben kimseye kızmam. Yazarım.", "Yazarken dilimi çıkarırım, yazım güzel olsun diye. Bekleyeceksin." },
            new[] { "Yol kimin? Herkesin. Kaldırım kimin? Yayanın.", "Ceza kimin? Bak bunu herkes biliyor." },
            new[] { "Seni kovalarken böreğim düştü. Kıymalıydı.", "Cezaya böreği eklemedim. Ama içime dert oldu, bil." },
            new[] { "Eskiden burada at arabasına yazardık. At bile sağdan giderdi.", "Atın adı Duman'dı. Emekli oldu, senden önce adam oldu." },
            new[] { "Kaçarken sinyal verdin, gördüm. Duygulandım.", "Defterin kenarına bir kalp çizdim. Tutar aynı." },
        };
        static readonly string[] RUSVET = { "Çayını içerim, cezanı da yazarım. İkisi ayrı cep.", "Çay teklifini tutanağa ekledim. Şekersiz diye.", "Demli olsun. Ceza da demli, haberin olsun." }, MAKBUZ = { "Makbuzu sakla. On tane olunca hiçbir şey olmuyor ama sakla.", "Hayırlı olsun. Belediye bankına bir vida oldun.", "İmzan güzelmiş. Yine de bir daha görmeyeyim." }, PARASIZ = { "Paran yoksa emeğin var. Yürü bakalım.", "Boş cep suç değil. Ama kollar da boş durmasın." };
        static readonly (string b, string a, float x, float z)[] ISCEZA = {
            ("Çay ocağı, iki saat sonra", "Kırk yedi bardak yıkadın. Emin ikisini geri verdi: \"Bunda parmak izi var.\"", -10.4f, 6.1f), ("Çay ocağı, iki saat sonra", "Çay kaşıklarını boy sırasına dizdin. Kimse istememişti.", -10.4f, 6.1f),
            ("Sahil, iki saat sonra", "Otuz bir çekirdek torbası, dört terlik topladın. Terliklerin hepsi sol tek.", 34, 118.6f), ("Sahil, iki saat sonra", "Martılar arkandan geri attı. Onlara da tutanak tutuldu.", 34, 118.6f) };
        static readonly string[][] MUHABBET = {
            new[] { "Geçen gün bir kediye tutanak tuttum. Kaldırım işgali.", "İmzalamadı. Pati bastı, o da geçersiz." }, new[] { "En zor vaka ne dersen, Naim'in kasaları. Her gün yirmi santim ilerliyor.", "Bu gidişle bahara denize iner." },
            new[] { "Düdüğün notası si bemol. Orkestradan teklif geldi.", "Dedim ben halkın düdüğüyüm." }, new[] { "Eşim evde de tutanak tutuyor. Üç düdüklük suçum var.", "Kaçış yok, ev iki oda." },
            new[] { "Kumbara Kadir'e ruhsat sordum, bana kumbara gösterdi.", "İçinde ruhsat varmış. Kırmaya kıyamadım." }, new[] { "Rüyamda herkes sağdan gidiyordu.", "Ağlayarak uyandım. Mutluluktan." }, new[] { "Şapkayı bir kere çıkardım, kimse tanımadı.", "O gün bugündür şapkayla uyurum." } };
        static readonly string[] KURAL = { "Bir: Altmışı geçme. Gözüm ibrede, kulağım egzozda.", "İki: Kaldırım yayanın, tek teker sirkin. Çarşıda ikisi de ceza.", "Üç: Arabaya, yayaya çarpma; kimseye el kaldırma. Orada devriye olmasa da duyarım.", "Kaçan kırk beş metre uzaklaşıp on iki saniye saklanırsa bulamıyoruz. Bunu ben söylemedim." };

        // ---- Suç
        /// Suç bildirir: puan düdük ekler (1 = bir düdük), neden ekranda yazar. İlk yarım puanlık suçta yalnızca düdük ve uyarı vardır.
        static bool yok;   // yalnız deneme: zabıta karışmaz
        public static void Suc(float puan, string sebep)
        {
            if (yok) return;
            if (!G.basladi || puan <= 0 || sahne || cop || G.icerde || Kavga.aktif || Yaris.aktif || G.isAdi == "yaris" || G.isAdi == "bulusma" || aff > G.t) return; if (G.t - sucT < 1 && puan <= sucP) return; sucT = G.t; sucP = puan; neden = sebep; var k = G.k.zabita; int e = Sayi;
            if (e == 0) { uyari += puan; uyT = 14; if (uyari < .99f) { Duduk(YakinMemur()?.Yer); Arayuz.Mesaj("Zabıta uyardı", sebep + ". Bir daha olursa düdüğü yersin.", Ikon.siren, 3.6f, null); return; } uyari = 0; k.yildiz = Mathf.Clamp(puan, 1, 3); } else k.yildiz = Mathf.Min(3, k.yildiz + puan);
            kacT = 0; if (Sayi == e) return; Duduk(YakinMemur()?.Yer); popT = 1; Kopru.Titret(60); dogT = .4f; bx = Oyuncu.x; bz = Oyuncu.z; Arayuz.Mesaj(Sayi == 1 ? "Zabıta peşinde" : Sayi == 2 ? "İkinci ekip yolda" : "Ekip arabası da geliyor", sebep + (e == 0 ? ". Uzaklaş ve saklan." : "."), Ikon.siren, 3.6f, null);
        }
        public static void Sifirla() { G.k.zabita.yildiz = 0; uyari = uyT = kacT = yakT = 0; while (takip.Count > 0) Birak(takip.Count - 1); }
        /// Bu noktada bir memur varsa yumruğu ona gelmiştir: tutanak tutulur.
        internal static bool HedefTara(Vector3 o, Vector3 d, ref float t) { bool v = false; foreach (var m in takip) v |= Silah.Kap(o, d, m.x, m.y, m.z, .5f, 1.9f, ref t); if (yaya != null && yaya.n.Acik) v |= Silah.Kap(o, d, yaya.x, yaya.y, yaya.z, .4f, 1.9f, ref t); return v; }
        public static bool Vur(Vector3 p, bool silah = false) { Memur s = null; foreach (var m in takip) if (Hip(m.x - p.x, m.z - p.z) < 1.1f) s = m; if (yaya != null && yaya.n.Acik && Hip(yaya.x - p.x, yaya.z - p.z) < 1.1f) s = yaya; if (s == null) return false; s.elT = 1.7f; var q = s; Konusma.Balon(() => q.Yer, silah ? G.Sec("Şapkamı deldin! Zimmetliydi!", "Bana mı sıktın? Yaz kızım, büyük harfle!", "Rapora delik diye mi yazayım, havalandırma diye mi?") : G.Sec("Memura yumruk ha? Yaz kızım!", "Kasketim! Kasketime dokundu!", "Bu, tutanağın kapak resmi olacak."), 2.2f); Suc(1, "Memura el kaldırdın"); return true; }
        static void Duduk(Vector3? p) => Ses.Cal("duduk", 1, p != null && Hip(p.Value.x - Oyuncu.x, p.Value.z - Oyuncu.z) < 60 ? p : null);
        static Memur YakinMemur() { Memur s = null; float en = 40; foreach (var m in takip) if (m.uz < en) { en = m.uz; s = m; } if (yaya != null && yaya.uz < en) { en = yaya.uz; s = yaya; } if (devriye != null && devriye.uz < en) s = devriye; return s; }

        public static void Kur()
        {
            UiKur(); Olay.Dinle("oyunBasladi", Temizle); Olay.Dinle("yayaCarp", () => Suc(.6f, "Yayaya çarptın")); Olay.Dinle("arabaCarp", () => Suc(G.isAdi == "taksi" ? .2f : .3f, "Arabaya çarptın")); Olay.Dinle("isIptalOldu", o => { if ((string)o == "gonullu") CopSil(); });
            var s = Kisiler.Al("saban"); ex = s.x; ez = s.z; eyon = s.yon; s.konus = Karakol; s.etiket = () => sahne || cop ? null : Sayi > 0 ? "Şaban'a teslim ol" : "Zabıta Şaban ile konuş";
            Test.Deger("yildiz", () => G.k.zabita.yildiz); Test.Deger("uyari", () => uyari); Test.Deger("takipci", () => takip.Count); Test.Deger("sahne", () => sahne ? 1 : 0); Test.Deger("cop", () => cop ? 1 : 0); Test.Deger("cezatop", () => G.k.zabita.ceza); Test.Deger("memuruz", () => { float e = 999; foreach (var m in takip) e = Mathf.Min(e, m.uz); return e; });
            Test.Ekle("zabitayok", a => yok = true); Test.Ekle("suc", a => Suc(Test.F(a[1]), a.Length > 2 ? string.Join(" ", a, 2, a.Length - 2) : "Aşırı hız")); Test.Ekle("yildiz", a => { aff = 0; Sifirla(); uyari = 1; if (a[1] != "0") Suc(Test.F(a[1]), a.Length > 2 ? string.Join(" ", a, 2, a.Length - 2) : "Aşırı hız"); });
            // zabita yakin (takipçiler dibinde) · uzak (100 m öteye, kıpırdamaz) · serbest · devriye (yaya memur 12 m önünde) · copoto (çöpleri toplar) · gonullu
            Test.Ekle("zabita", a =>
            {
                if (a[1] == "yakin") { int i = 0; tutuk = false; foreach (var m in takip) { float q = Oyuncu.yon + .7f + i++ * 1.9f; m.b?.Isinla(Oyuncu.x + Mathf.Sin(q) * 2.5f, Oyuncu.z + Mathf.Cos(q) * 2.5f, q + Mathf.PI); m.Oku(); } }
                else if (a[1] == "uzak") { tutuk = true; foreach (var m in takip) { m.b?.Isinla(Oyuncu.x > 60 ? VX[0] : VX[5], 62, 0); if (m.a != null) { m.a.x = Oyuncu.x > 60 ? VX[0] : VX[5]; m.a.z = 10; } m.Oku(); m.gor = false; } } else if (a[1] == "serbest") tutuk = false;
                else if (a[1] == "devriye") { yaya ??= YayaYap(); float q = a.Length > 2 ? Test.F(a[2]) : Oyuncu.yon; yaya.x = Oyuncu.x + Mathf.Sin(q) * 12; yaya.z = Oyuncu.z + Mathf.Cos(q) * 12; yaya.k = 0; yaya.elT = 99; }
                else if (a[1] == "yer") Debug.Log("[test] düdük kutusu y=" + uiY + " / " + Arayuz.hudKok.rect.height + (engel != null ? " · üstündeki: " + engel.transform.parent.name + "/" + engel.name + " a=" + engel.canvasRenderer.GetInheritedAlpha() : "")); else if (a[1] == "gonullu") CopBasla(Sayi > 0); else if (a[1] == "copoto") Oyun.Baslat(CopOto());
            });
        }
        static void Temizle()
        {
            foreach (var m in takip) m.Sil(); foreach (var m in giden) m.Sil(); takip.Clear(); giden.Clear(); yaya?.Sil(); devriye?.Sil(); yaya = devriye = null; CopSil(); uyari = uyT = kacT = yakT = gorSn = aff = 0; hT = tT = kT = dT = 0; sucT = -9; sahne = tutuk = gizli = false; dogT = 2; donT = -1; SabanEve(); bx = Oyuncu.x; bz = Oyuncu.z;
        }
        static void SabanEve() { var s = Kisiler.Al("saban"); if (s == null) return; s.x = ex; s.z = ez; s.y = Zemin(ex, ez); s.yon = s.bakYon = eyon; s.sahipli = false; donT = -1; }

        // ---- Her kare
        public static void Adim(float dt)
        {
            bool dur = G.mesgul > 0 || G.kilit || Kavga.aktif || sahne; Devriye(dt, dur); if (Sayi > 0 || takip.Count > 0) Kovala(dt, dur); if (giden.Count > 0) Gidenler(dt); if (cop) CopAdim(dt); if (donT >= 0) SabanDon(dt); if (!dur) Denetle(dt); if (uyT > 0) uyT -= dt; else uyari = Mathf.Max(0, uyari - dt * .15f); Ciz(dt);
        }
        static void Gor(Memur m, float dt, float menzil) { m.uz = Hip(m.x - Oyuncu.x, m.z - Oyuncu.z); if ((m.gorT -= dt) > 0) return; m.gorT = .18f; m.gor = !G.icerde && m.uz < menzil && Isin(new Vector3(m.x, m.y + 1.6f, m.z), new Vector3(Oyuncu.x, Oyuncu.y + 1.2f, Oyuncu.z)) > .98f; }
        /// Devriyenin gözü önünde: aşırı hız, tek teker, kaldırım, drift. Süren suç iki saniye sonra yeniden sayılır.
        static void Denetle(float dt)
        {
            Memur g = Sayi == 0 && aff <= G.t && Oyuncu.mod == Mod.Motor && G.isAdi != "yaris" && !Yaris.aktif && !cop ? yaya != null && yaya.gor && yaya.uz < GORUS ? yaya : devriye != null && devriye.gor && devriye.uz < GORUS ? devriye : null : null; if (g == null) { hT = tT = kT = dT = 0; return; }
            float v = Oyuncu.hiz, yu = YolUzak(Motor.x, Motor.z); Say(ref hT, v > HIZ, .4f, dt, g, "Aşırı hız"); Say(ref tT, Motor.teker > .28f, .6f, dt, g, "Çarşıda tek teker"); Say(ref dT, Motor.kay > .45f && v > 6, .5f, dt, g, "Drift"); Say(ref kT, v > 3 && yu > 4.6f && (yu < 6.3f || (Motor.z > 116.6f && Motor.z < 122)), .8f, dt, g, "Kaldırımda sürdün");
        }
        static void Say(ref float t, bool v, float esik, float dt, Memur g, string ad) { t = v ? t + dt : Mathf.Max(0, t - dt * 2); if (t < esik) return; t = -2; g.elT = 1.7f; Konusma.Balon(() => g.Yer, G.Sec(IKAZ), 1.8f); Suc(.5f, ad); }

        // ---- Devriye: biri kaldırımda yürür, biri motorla dolaşır
        static bool Gorunur(float x, float z) { var c = Oyun.kam.transform; var p = new Vector3(x, Yuk(x, z) + 1.3f, z); var d = p - c.position; float u = d.magnitude; return u < 110 && Vector3.Dot(c.forward, d / Mathf.Max(.1f, u)) > .3f && Isin(c.position, p) > .97f; }
        static Memur YayaYap() { var m = new Memur { s = new Iskelet() }; m.n = new Nesne("ZabitaYaya", Insan.Ag(Insan.Zabita(0)), m.s.m); return m; }
        static Vector2 Kose(int i, int j, int k) => new Vector2(k == 0 || k == 1 ? VX[i] + 5.1f : VX[i + 1] - 5.1f, k == 0 || k == 3 ? HZ[j] + 5.1f : HZ[j + 1] - 5.1f);
        static void BlokSec(Memur m)
        {
            float en = 1e9f; for (int d = 0; d < 9; d++) { int i = Rnd.Range(0, VX.Length - 1), j = Rnd.Range(0, HZ.Length - 1); if (j == KIYI_J || !DugumVar(i, j) || !DugumVar(i + 1, j) || !DugumVar(i, j + 1) || !DugumVar(i + 1, j + 1)) continue; int k = Rnd.Range(0, 4); var p = Kose(i, j, k); float u = Hip(p.x - Oyuncu.x, p.y - Oyuncu.z), puan = Mathf.Abs(u - 65) + (Gorunur(p.x, p.y) || u < 28 ? 500 : 0); if (puan < en) { en = puan; m.i = i; m.j = j; m.k = k; m.x = p.x; m.z = p.y; } }
            m.y = Zemin(m.x, m.z); m.takT = 0;
        }
        static void Devriye(float dt, bool dur)
        {
            if (yaya == null) { yaya = YayaYap(); BlokSec(yaya); } var m = yaya; Gor(m, dt, GORUS + 4); m.n.Acik = !G.icerde && m.uz < 130; if (m.uz > 130 && !G.icerde) BlokSec(m); float v = 0; m.elT -= dt;
            if (m.elT <= 0 && !dur && m.k >= 0)
            {
                var h = Kose(m.i, m.j, (m.k + 1) & 3); float dx = h.x - m.x, dz = h.y - m.z, a = Mathf.Atan2(dx, dz) + m.yan; if (Hip(dx, dz) < 1.4f) m.k = (m.k + 1) & 3; m.yon += AciFark(m.yon, a) * Mathf.Min(1, dt * 6); v = 1.35f; float ox = m.x, oz = m.z; m.x += Mathf.Sin(m.yon) * v * dt; m.z += Mathf.Cos(m.yon) * v * dt; Carp(ref m.x, ref m.z, .32f, m.y + .3f); if (Hip(m.x - ox, m.z - oz) < v * dt * .4f) m.takT += dt; else m.takT = Mathf.Max(0, m.takT - dt); m.yan = m.takT > .5f ? 1.25f : Mathf.MoveTowards(m.yan, 0, dt * 1.6f); if (m.takT > 3) { m.k = (m.k + 1) & 3; m.takT = 0; }
            }
            else if (m.uz < 40) m.yon += AciFark(m.yon, Mathf.Atan2(Oyuncu.x - m.x, Oyuncu.z - m.z)) * Mathf.Min(1, dt * 7); m.y = Zemin(m.x, m.z);
            if (m.n.Acik) { if (m.uz < 75) { m.s.Uygula(m.elT > 0 ? Poz.El : Poz.Yuru, dt, new PozAyar { hiz = v }); m.n.Yaz(dt); } m.n.Koy(m.x, m.y, m.z, m.yon); if (m.uz < 90) MiniHarita.ekNokta.Add((m.x, m.z, MAVI)); }
            if (devriye == null) { if (Sayi > 0 || (dogT -= dt) > 0 || !YerBul(60, 110, out float px, out float pz, out float pa)) return; devriye = BotYap(px, pz, pa); devriye.hx = px; devriye.hz = pz; } m = devriye; m.Oku(); Gor(m, dt, GORUS + 4); m.b.siren = false;
            if (m.uz > 170 && YerBul(60, 110, out float qx, out float qz, out float qa)) { m.b.Isinla(qx, qz, qa); m.hx = qx; m.hz = qz; m.Oku(); } if (Hip(m.hx - m.x, m.hz - m.z) < 10 || (m.araT -= dt) < 0) { m.araT = 40; for (int d = 0; d < 8; d++) { int i = Rnd.Range(0, VX.Length), j = Rnd.Range(0, HZ.Length); if (!DugumVar(i, j)) continue; m.hx = VX[i]; m.hz = HZ[j]; float u = Hip(m.hx - Oyuncu.x, m.hz - Oyuncu.z); if (u < 120 && Hip(m.hx - m.x, m.hz - m.z) > 20) break; } }
            m.elT -= dt; m.b.selam = m.elT > 0; m.b.RotaSur(m.hx, m.hz, dur && m.uz < 12 || m.elT > 0 ? 0 : 7.5f, dt);
        }
        static Memur BotYap(float x, float z, float a) { var b = Bot.Yap(0xeef1f4, Insan.Zabita(Rnd.Range(1, 6)), x, z, a); b.harita = 0x2f6bff; b.devam = true; var m = new Memur { b = b }; m.Oku(); return m; }
        /// Yol üstünde, oyuncunun görmediği bir nokta.
        internal static bool YerBul(float az, float cok, out float x, out float z, out float a)
        {
            x = z = a = 0; float en = 1e9f; for (int d = 0; d < 16; d++) { float q = Rnd.value * TAU, r = G.Ras(az, cok); var k = YakinKenar(Oyuncu.x + Mathf.Sin(q) * r, Oyuncu.z + Mathf.Cos(q) * r, out var p); float u = Hip(p.x - Oyuncu.x, p.y - Oyuncu.z), puan = Mathf.Abs(u - (az + cok) * .5f) + (u < az * .7f ? 300 : 0) + (Gorunur(p.x, p.y) ? 200 : 0); if (puan >= en) continue; en = puan; x = p.x; z = p.y; a = k.yatay ? (Oyuncu.x > x ? Mathf.PI / 2 : -Mathf.PI / 2) : Oyuncu.z > z ? 0 : Mathf.PI; }
            return en < 200;
        }

        // ---- Kovalamaca
        static void Kovala(float dt, bool dur)
        {
            int n = Sayi; if (G.icerde || Yaris.aktif || cop) { while (takip.Count > 0) Birak(takip.Count - 1); if (!G.icerde) return; } else { while (takip.Count > n) Birak(takip.Count - 1); if (takip.Count < n && !dur && (dogT -= dt) <= 0) { dogT = .8f; Dogur(); } }
            bool goren = false; float en = 99; for (int i = 0; i < takip.Count; i++) { var m = takip[i]; m.Oku(); Gor(m, dt, 70); if (tutuk) m.gor = false; if (m.gor && m.uz < UZAK) goren = true; en = Mathf.Min(en, m.uz - (m.a != null ? 1.3f : 0)); Surdur(m, i, dt, dur); if (m.a != null) MiniHarita.ekNokta.Add((m.x, m.z, MAVI)); } if (dur) { yakT = 0; return; }
            if (goren) { bx = Oyuncu.x; bz = Oyuncu.z; gorSn += dt; if (gorSn > .3f) kacT = Mathf.Max(0, kacT - dt * 10); } else { gorSn = 0; kacT += dt * (gozcu ? 2 : 1); } gizli = !goren;
            if (kacT >= KACIS) { G.k.zabita.yildiz = n - 1; kacT = n > 1 ? 4 : 0; popT = -1; Ses.Cal("iyi"); if (n > 1) Arayuz.KisaMesaj("Bir ekip vazgeçti. Biraz daha saklan."); else { Arayuz.Mesaj("İzini kaybettirdin", "Zabıta köftecide mola verdi.", Ikon.tamam, 3.6f, null); while (takip.Count > 0) Birak(takip.Count - 1); aff = G.t + 6; yakT = 0; return; } }
            bool yak = en < YAKA + (Oyuncu.mod == Mod.Motor && Motor.Araba ? 1.1f : 0) && Oyuncu.hiz < 3; yakT = yak ? yakT + dt / YAKASN : Mathf.Max(0, yakT - dt * 1.2f); if (yakT > 0) Gosterge.cubuk = ("Yakalanıyorsun", Mathf.Min(1, yakT), Arayuz.KIR); if (yakT >= 1 && Oyuncu.mod != Mod.Dusme) Oyun.Baslat(Yakala());
        }
        static void Dogur()
        {
            if (takip.Count == 0 && devriye != null && devriye.uz < 55) { takip.Add(devriye); devriye = null; dogT = .8f; takip[0].b.siren = true; return; } if (!YerBul(34, 54, out float x, out float z, out float a)) { dogT = .3f; return; }
            bool araba = Sayi >= 3; foreach (var q in takip) if (q.a != null) araba = false; Memur m; if (araba && takip.Count >= 2) { var c = Trafik.Ozel("zabita", 0xf2f4f7, x, z, a); c.siren = true; m = new Memur { a = c }; m.Oku(); } else { m = BotYap(x, z, a); m.b.siren = true; } takip.Add(m);
        }
        static void Surdur(Memur m, int i, float dt, bool dur)
        {
            if (tutuk) return; bool yayan = Oyuncu.mod != Mod.Motor; float v = yayan ? (m.uz > 22 ? 9 : 5) : 13 + Sayi * 1.1f + (m.uz > 28 ? 2.4f : 0); if (m.uz < 10) v = Mathf.Min(v, Mathf.Max(4.4f, Oyuncu.hiz * .94f + 1.2f)); if (dur || m.uz < (m.a != null ? 3.6f : 2.1f)) v = 0;
            if (m.gor || m.uz < 9) { float o = (i - (takip.Count - 1) * .5f) * 1.7f, y = Oyuncu.yon; m.hx = Oyuncu.x + Oyuncu.vx * .3f + Mathf.Cos(y) * o; m.hz = Oyuncu.z + Oyuncu.vz * .3f - Mathf.Sin(y) * o; m.araT = 0; }
            else if (!gizli) { m.hx = bx; m.hz = bz; } else if (Hip(m.hx - m.x, m.hz - m.z) < 8 || (m.araT += dt) > 7) { m.araT = 0; YakinKenar(bx + G.Ras(-38, 38), bz + G.Ras(-38, 38), out var p); m.hx = p.x; m.hz = p.y; }   // son görülen yerin çevresini arar
            if (m.b != null) { if (m.gor && m.uz < 17) m.b.Sur(m.hx, m.hz, v, dt); else m.b.RotaSur(m.hx, m.hz, v, dt); } else m.a.RotaSur(m.hx, m.hz, v, dt);
            if (dur) return; if ((m.lafT -= dt) < 0 && m.gor && m.uz < 28) { m.lafT = G.Ras(5, 9); Konusma.Balon(() => m.Yer, G.Sec(KOVA), 2.2f); if (Rnd.value < .6f) Duduk(m.Yer); }
            if (Hip(m.x - m.ex, m.z - m.ez) > 2) { m.ex = m.x; m.ez = m.z; m.takT = 0; } else if (m.uz > 9) m.takT += dt; if ((m.uz > 85 || (m.takT > 4 && m.uz > 12)) && !Gorunur(m.x, m.z) && YerBul(38, 58, out float px, out float pz, out float pa)) { m.takT = 0; if (m.b != null) m.b.Isinla(px, pz, pa); else { m.a.Sil(); m.a = Trafik.Ozel("zabita", 0xf2f4f7, px, pz, pa); m.a.siren = true; } m.Oku(); }
        }
        /// Kovalamayı bırakan ekip sürüp gider; gözden kaybolunca silinir (ilki devriyeye döner).
        static void Birak(int i) { var m = takip[i]; takip.RemoveAt(i); if (m.b != null) { m.b.siren = false; if (devriye == null) { devriye = m; m.hx = m.x; m.hz = m.z; m.araT = 0; return; } } else m.a.siren = false; m.takT = 0; int q = Rnd.Range(0, 5); m.hx = VX[q]; m.hz = HZ[Rnd.Range(2, 6)]; giden.Add(m); }
        static void Gidenler(float dt) { for (int i = giden.Count - 1; i >= 0; i--) { var m = giden[i]; m.takT += dt; m.Oku(); m.uz = Hip(m.x - Oyuncu.x, m.z - Oyuncu.z); if (m.b != null) m.b.RotaSur(m.hx, m.hz, 9, dt); else m.a.RotaSur(m.hx, m.hz, 9, dt); if (m.uz > 75 || m.takT > 40 || (m.takT > 2 && m.uz > 16 && !Gorunur(m.x, m.z)) || G.icerde) { m.Sil(); giden.RemoveAt(i); } } }

        // ---- Yakalanma
        static IEnumerator Yakala()
        {
            if (sahne) yield break; sahne = true; yakT = 0; G.kilit = true; Duduk(null); Kopru.Titret(120); if (Oyuncu.mod == Mod.Motor) Motor.Dur(); Arayuz.KisaMesaj("Yakalandın!", 2); var s = Kisiler.Al("saban"); SabanEve(); bool mo = Oyuncu.mod == Mod.Motor; float a = Oyuncu.yon + (mo ? 1 : 0), px = 0, pz = 0;
            for (int i = 0; i < 6; i++) { float q = a + (i + 1) / 2 * (i % 2 == 0 ? .8f : -.8f), x = Oyuncu.x + Mathf.Sin(q) * 1.85f, z = Oyuncu.z + Mathf.Cos(q) * 1.85f, tx = x, tz = z; Carp(ref tx, ref tz, .35f, Zemin(x, z) + .3f); if (i == 0 || Hip(tx - x, tz - z) < .1f) { px = tx; pz = tz; a = q; if (Hip(tx - x, tz - z) < .1f) break; } }
            // Şaban nefes nefese yürüyerek gelir
            float gx = px + Mathf.Sin(a) * 4.2f, gz = pz + Mathf.Cos(a) * 4.2f; if (Isin(new Vector3(px, Zemin(px, pz) + 1, pz), new Vector3(gx, Zemin(gx, gz) + 1, gz)) < .98f) { gx = px + Mathf.Sin(a) * .6f; gz = pz + Mathf.Cos(a) * .6f; } s.sahipli = true; s.gizli = false; s.n.Acik = true; float bak = a + Mathf.PI; Oyuncu.hedefYon = mo ? (float?)null : a;
            float l = Hip(px - gx, pz - gz), sure = Mathf.Max(.2f, l / 2.8f); Konusma.Balon(s, "Geldim... bir soluklanayım...", 1.6f); for (float t = 0; t < sure; t += Time.deltaTime) { float q = t / sure; s.x = Mathf.Lerp(gx, px, q); s.z = Mathf.Lerp(gz, pz, q); s.y = Zemin(s.x, s.z); s.yon = s.bakYon = bak; s.s.Uygula(Poz.Yuru, Time.deltaTime, new PozAyar { hiz = 2.8f }); s.n.Koy(s.x, s.y, s.z, bak); s.n.Yaz(Time.deltaTime); yield return null; }
            s.x = px; s.z = pz; s.y = Zemin(px, pz); s.yon = s.bakYon = bak; s.sahipli = false; calis = false; yield return Kisiler.Sahne(s, Nutuk(s)); if (calis) yield return Calis(); Sifirla(); aff = G.t + 8; sahne = false; G.kilit = false; Oyuncu.hedefYon = null; s.sahipli = true; donT = 0;
        }
        static bool calis; static readonly string[] KAC = { "", "Bir", "İki", "Üç" };
        static IEnumerator Nutuk(Kisi s)
        {
            var k = G.k.zabita; int n = Mathf.Clamp(Sayi, 1, 3), tutar = n * CEZA, q; do q = Rnd.Range(0, NUTUK.Length); while (q == sonNutuk); sonNutuk = q; yield return Konusma.Konus(s, NUTUK[q]); bool yeter = G.k.para >= tutar;
            yield return Konusma.Konus(s, neden + ". " + KAC[n] + " düdük eder " + G.Tl(tutar) + ".", new Secenek("Ödeyeyim", G.Tl(tutar), !yeter), yeter ? "Bir çay ısmarlasam?" : "Param çıkışmıyor abi"); k.yakalanma++;
            if (yeter) { if (Konusma.secim == 1) yield return Konusma.Konus(s, G.Sec(RUSVET)); G.Para(-tutar, "Zabıta cezası"); k.ceza += tutar; Olay.Yay("ceza", tutar); yield return Konusma.Konus(s, G.Sec(MAKBUZ)); } else { yield return Konusma.Konus(s, G.Sec(PARASIZ)); calis = true; }
        }
        /// Paran yoksa: iki saat bardak yıkama ya da çöp toplama.
        static IEnumerator Calis()
        {
            if (G.isAdi != null) Isler.Iptal("Zabıta seni kamu hizmetine götürdü."); var i = G.Sec(ISCEZA); yield return Arayuz.Perde(i.b, i.a, 3, () => { Yasam.ZamanGec(2); if (Oyuncu.mod == Mod.Motor) Oyuncu.In(true); if (Motor.Var) Motor.Getir(i.x - 3, i.z > 60 ? 113.8f : 8.4f, Mathf.PI / 2); Oyuncu.Isinla(i.x, i.z, 0); SabanEve(); }); G.Itibar(-8, "Kamu hizmeti cezası"); Olay.Yay("ceza", 0);
        }
        static void SabanDon(float dt)
        {
            var s = Kisiler.Al("saban"); donT += dt; float dx = ex - s.x, dz = ez - s.z, u = Hip(dx, dz), o = G.Uzak(s.x, s.z); if (u < .8f || o > 34 || donT > 14 || (donT > 1 && !s.n.Gorunuyor) || G.icerde) { SabanEve(); return; } float a = Mathf.Atan2(dx, dz), x = s.x + Mathf.Sin(a) * 2.6f * dt, z = s.z + Mathf.Cos(a) * 2.6f * dt; if (u > 2) Carp(ref x, ref z, .32f, s.y + .3f); s.x = x; s.z = z; s.y = Zemin(x, z); s.bakYon += AciFark(s.bakYon, a) * Mathf.Min(1, dt * 7); s.s.Uygula(Poz.Yuru, dt, new PozAyar { hiz = 2.6f }); s.n.Koy(s.x, s.y, s.z, s.bakYon); s.n.Yaz(dt);
        }

        // ---- Karakol: muhabbet, teslim, gönüllü iş
        static IEnumerator Karakol()
        {
            var s = Kisiler.Al("saban"); int n = Sayi; if (n > 0)
            {
                int t = n * 90; yield return Konusma.Konus(s, new[] { "Kendi ayağınla geldin. Mürekkep bile duygulandı.", "Teslim olana dörtte bir indirim var. Tabelada yazıyor, tabela içeride." }, new Secenek("Cezamı ödeyeyim", G.Tl(t), G.k.para < t), new Secenek("Gönüllü iş yapayım", "5 çöp", G.isAdi != null), "Yanlış kapı, pardon");
                if (Konusma.secim == 0) { G.Para(-t, "Zabıta cezası"); G.k.zabita.ceza += t; Sifirla(); aff = G.t + 8; Olay.Yay("ceza", t); yield return Konusma.Konus(s, G.Sec(MAKBUZ)); } else if (Konusma.secim == 1) { yield return Konusma.Konus(s, "Al sana poşet. Beş parça, doksan saniye. Düdükleri süpürgeyle sustururuz."); CopBasla(true); } else yield return Konusma.Konus(s, "Kapı aynı kapı evladım. Üçe kadar sayıyorum, iki buçuktan başlayacağım."); yield break;
            }
            float so = G.Soguk("gonullu"); yield return Konusma.Konus(s, G.Sec("Buyur. Şikâyet dilekçesi soldan, itiraf sağdan.", "Ne oldu, yine mi biri kaldırıma park etti? Sen miydin?", "Çayım var, vaktim yok. Tersi de olur."), "Ne var ne yok?", "Kuralları hatırlat", new Secenek("Gönüllü iş var mı?", so > 0 ? Mathf.CeilToInt(so) + " saat sonra" : "5 çöp", so > 0 || G.isAdi != null), "Kolay gelsin");
            if (Konusma.secim == 0) { int q; do q = Rnd.Range(0, MUHABBET.Length); while (q == sonLaf); sonLaf = q; yield return Konusma.Konus(s, MUHABBET[q]); } else if (Konusma.secim == 1) yield return Konusma.Konus(s, KURAL); else if (Konusma.secim == 2) { yield return Konusma.Konus(s, "Şu çarşıda beş parça çöp var. Doksan saniyede topla, mahalle seni konuşsun. İyi anlamda."); CopBasla(false); }
        }
        const int COPN = 5; static readonly Memur[] coplar = new Memur[COPN]; static bool cop, copAf; static float copSn; static int copAl; static string copYazi, copSay; static int copS = -1;
        static Mesh CopAg(int i)
        {
            var y = new Yapi(); if (i % 3 == 0) { y.Silindir(0, .1f, 0, .06f, .06f, .2f, 8, 0xc8402f, new Ay { don = new Vector3(0, .4f, 1.45f), ust = 0xd9dde0 }); y.Kutu(.12f, .03f, .1f, .16f, .03f, .1f, 0xf3ead6, new Ay { don = new Vector3(.1f, .7f, 0) }); }
            else if (i % 3 == 1) { y.Kure(0, .14f, 0, .17f, .14f, .16f, 0xe9e4da, new Ay { s = 6, t = 4 }); y.Kutu(0, .3f, 0, .07f, .1f, .05f, 0xd9d2c4, new Ay { tx = 1.8f }); } else { y.Kutu(0, .06f, 0, .24f, .11f, .15f, 0x8a4b1e, new Ay { tx = .8f, don = new Vector3(0, .5f, .12f) }); y.Kure(.16f, .06f, .1f, .07f, .06f, .07f, 0xf3ead6, new Ay { s = 5, t = 3 }); } return y.Ag("Cop");
        }
        static void CopBasla(bool af)
        {
            if (!Isler.Baslat("gonullu")) { Arayuz.KisaMesaj("Önce elindeki işi bitir."); return; } cop = true; copAf = af; copSn = 90; copAl = 0; copS = -1; copYazi = "0/" + COPN + " toplandı"; float[] X = { 46, 65, 78, 87, 96, 105 }; int bas = Rnd.Range(0, 6);
            for (int i = 0; i < COPN; i++) { float x = X[(bas + i) % 6] + G.Ras(-1.5f, 1.5f), z = i % 2 == 0 ? 14.9f : 5.1f; Carp(ref x, ref z, .6f, Zemin(x, z) + .2f); coplar[i] = new Memur { x = x, z = z, y = Zemin(x, z), n = new Nesne("Cop", CopAg(i)) }; coplar[i].n.Koy(x, coplar[i].y, z, i); } CopHedef();
        }
        static void CopHedef() { Memur s = null; float en = 1e9f; foreach (var c in coplar) if (c != null) { float u = G.Uzak(c.x, c.z); if (u < en) { en = u; s = c; } } if (s != null) Hedef.Koy(s.x, s.z, "Çöp"); }
        static void CopSil() { cop = false; for (int i = 0; i < COPN; i++) { coplar[i]?.Sil(); coplar[i] = null; } }
        static void CopAdim(float dt)
        {
            if (G.mesgul > 0) return; copSn -= dt; int sn = Mathf.Max(0, Mathf.CeilToInt(copSn)); if (sn != copS) { copS = sn; copSay = sn.ToString(); } Gosterge.gorev = new GorevYazi { sayac = copSay, b = copAf ? "Düdük susturma temizliği" : "Gönüllü temizlik", a = copYazi };
            for (int i = 0; i < COPN; i++) { var c = coplar[i]; if (c == null) continue; MiniHarita.ekNokta.Add((c.x, c.z, Arayuz.YES)); c.n.Koy(c.x, c.y + .05f + Mathf.Abs(Mathf.Sin(G.t * 3 + i)) * .12f, c.z, G.t * .8f + i); c.n.Yaz(dt); if (Oyuncu.mod == Mod.Dusme || G.Uzak(c.x, c.z) > (Oyuncu.mod == Mod.Motor ? 1.6f : 1.25f)) continue; var p = c.Yer; c.Sil(); coplar[i] = null; copAl++; copYazi = copAl + "/" + COPN + " toplandı"; Ses.Cal("sec"); Kopru.Titret(20); for (int q = 0; q < 6; q++) Oyun.parca.Ekle(p + Vector3.up * .2f, new Vector3(G.Ras(-1.2f, 1.2f), G.Ras(1, 2.4f), G.Ras(-1.2f, 1.2f)), .5f, .07f, .02f, Arayuz.KREM, 1, 6); CopHedef(); }
            if (copAl >= COPN) { bool af = copAf; CopSil(); if (af) { Sifirla(); aff = G.t + 8; } else { G.Sogut("gonullu", 12); Yasam.Ye(0, 15, 0); } G.k.zabita.gonullu++; G.Itibar(af ? 4 : 7, "Gönüllü temizlik"); G.Bildir("Zabıta Şaban", af ? "Sokak ayna gibi. Düdükleri de susturdum, defterin tertemiz." : "Eline sağlık. Çayı ocağa yazdırdım, hesabı bende.", Ikon.kalkan); Isler.Bitir("gonullu", 0); } else if (copSn <= 0) { CopSil(); Isler.Iptal(copAf ? "Süre doldu, çöpler rüzgârla gitti. Düdükler hâlâ çalıyor." : "Süre doldu, çöpler rüzgârla gitti."); }
        }
        static IEnumerator CopOto() { for (int i = 0; i < COPN; i++) { var c = coplar[i]; if (c == null) continue; Oyuncu.Isinla(c.x, c.z, 0); yield return new WaitForSeconds(.3f); } }

        // ---- Düdükler: görev kutusunun hemen altında, sade
        static RectTransform ui; static CanvasGroup grup; static readonly Image[] yl = new Image[3]; static Text yazi; static float popT, yerT, uiA; static int yaziK = -1, yilK = -1; static readonly List<Graphic> gl = new List<Graphic>(96), gl2 = new List<Graphic>(32); static float uiY = 10, uiG = 10, uiK, uiSol, uiEn = 98; static Graphic engel;
        /// Düdük: yuvarlak gövde, ağızlık, ses yarığı ve üstünde üç ses çizgisi.
        static Sprite DudukResim()
        {
            const int N = 72; var t = new Texture2D(N, N, TextureFormat.RGBA32, true) { wrapMode = TextureWrapMode.Clamp }; var p = new Color32[N * N];
            bool Ic(float x, float y) { float dx = x - .35f, dy = y - .33f, a = dx * dx + dy * dy; bool govde = a < .28f * .28f || (x > .35f && x < .97f && y > .39f && y < .61f), delik = a < .085f * .085f || (x > .6f && x < .72f && y > .5f); if (govde) return !delik; if (a < .4f * .4f || a > .58f * .58f) return false; for (int i = 0; i < 3; i++) { float t = (68 + i * 34) * Mathf.Deg2Rad; if (Mathf.Abs(dx * Mathf.Sin(t) - dy * Mathf.Cos(t)) < .042f && dy > 0) return true; } return false; }
            for (int y = 0; y < N; y++) for (int x = 0; x < N; x++) { int s = 0; for (int q = 0; q < 9; q++) if (Ic((x + (q % 3 + .5f) / 3) / N, (y + (q / 3 + .5f) / 3) / N)) s++; p[y * N + x] = new Color32(255, 255, 255, (byte)(s * 255 / 9)); }
            t.SetPixels32(p); t.Apply(); return Sprite.Create(t, new Rect(0, 0, N, N), new Vector2(.5f, .5f), 100);
        }
        static void UiKur()
        {
            var p = Arayuz.Panel(Arayuz.hudKok, Arayuz.H(0x143a52, .94f), 9, "Dudukler"); ui = p.rectTransform; grup = ui.gameObject.AddComponent<CanvasGroup>(); grup.blocksRaycasts = false; var sp = DudukResim(); for (int i = 0; i < 3; i++) { var r = Arayuz.Kutu(ui, "Y"); yl[i] = r.gameObject.AddComponent<Image>(); yl[i].sprite = sp; yl[i].raycastTarget = false; Arayuz.Yer(r, 0, .5f, 0, 0, 25, 25); r.pivot = new Vector2(.5f, .5f); r.anchoredPosition = new Vector2(22 + i * 27, 0); }
            yazi = Arayuz.Metin(ui, "", 16, Arayuz.KREM, Arayuz.kalin, TextAnchor.MiddleLeft); yazi.horizontalOverflow = HorizontalWrapMode.Overflow; Arayuz.Yer(yazi.rectTransform, 0, .5f, 96, 0, 120, 24); ui.gameObject.SetActive(false);
        }
        static void Ciz(float dt)
        {
            int n = Sayi; bool g = (n > 0 || uyari > .02f) && G.mesgul == 0 && !sahne && !Kavga.aktif && !G.icerde && !cop; uiA = Mathf.MoveTowards(uiA, g ? 1 : 0, dt * 7); bool ac = uiA > 0; if (ui.gameObject.activeSelf != ac) { ui.gameObject.SetActive(ac); yerT = 0; } if (!ac) return; grup.alpha = uiA; if (popT != 0) popT = Mathf.MoveTowards(popT, 0, dt * 2.6f);
            int kod = n == 0 ? 900 : gizli && kacT > .4f ? Mathf.CeilToInt(KACIS - kacT) : 901; if (kod != yaziK) { bool boy = (kod < 900) != (yaziK < 900) || yaziK >= 900 || (kod < 10) != (yaziK < 10); yaziK = kod; yazi.text = kod == 900 ? "Uyarı" : kod == 901 ? "Peşindeler" : "Saklan: " + kod; if (boy) { uiEn = 96 + yazi.preferredWidth + 14; yerT = 0; } }
            for (int i = 0; i < 3; i++) { bool dolu = i < n; Color32 c = dolu ? Arayuz.SARI : Arayuz.H(0x0b2433); if (dolu && i == n - 1 && gizli) c = Color32.Lerp(Arayuz.H(0x0b2433), Arayuz.SARI, .5f + .5f * Mathf.Sin(G.t * 9)); if (n == 0 && i == 0) c = Color32.Lerp(c, Arayuz.SARI, .5f + .5f * Mathf.Sin(G.t * 7)); yl[i].color = c; yl[i].rectTransform.localScale = Vector3.one * (i == n - 1 && popT > 0 ? 1 + popT * .9f : 1); }
            if ((yerT -= dt) <= 0) { yerT = .2f; Yerles(); if (uiA < .3f) uiG = uiY; } if (uiG != uiY) uiG = Mathf.MoveTowards(uiG, uiY, dt * (60 + Mathf.Abs(uiY - uiG) * 9)); float ah = Mathf.Round(uiG) * 4096 + uiEn + uiSol; if (ah != uiK) { uiK = ah; Arayuz.Yer(ui, 0, 1, uiSol, -Mathf.Round(uiG), uiEn, 36); }
        }
        /// Üst ortada (dik ekranda solda) göstergelerin altındaki ilk boş yere oturur.
        static void Yerles()
        {
            var k = Arayuz.hudKok; float en = uiEn, boy = 36, W = k.rect.width, H = k.rect.height, sol = Arayuz.dikey ? 12 : (W - en) / 2, y = 10; engel = null; k.GetComponentsInChildren(false, gl); Arayuz.mesajKok.GetComponentsInChildren(false, gl2);
            for (int d = 0; d < 7; d++) { float yeni = y; for (int i = 0; i < gl.Count + gl2.Count; i++) { var g = i < gl.Count ? gl[i] : gl2[i - gl.Count]; var r = g.rectTransform; if (g.color.a < .02f || g.canvasRenderer.GetInheritedAlpha() < .05f || (g is Text m && m.text.Length == 0) || r.IsChildOf(ui)) continue; var b = RectTransformUtility.CalculateRelativeRectTransformBounds(k, r); float x0 = b.min.x + W * k.pivot.x, x1 = b.max.x + W * k.pivot.x, ust = H * (1 - k.pivot.y) - b.max.y, alt = H * (1 - k.pivot.y) - b.min.y; if (alt - ust > H * .4f || ust > H * .42f || x1 < sol - 4 || x0 > sol + en + 4 || alt < y - 5 || ust > y + boy + 4) continue; if (alt + 6 > yeni) { yeni = alt + 6; engel = g; } } if (yeni <= y) break; y = yeni; }
            uiY = y; uiSol = Mathf.Round(sol);
        }
    }
}
