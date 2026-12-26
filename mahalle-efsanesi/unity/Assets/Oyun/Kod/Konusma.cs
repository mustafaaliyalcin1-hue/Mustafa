using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UI;

namespace Mahalle
{
    /// Konuşma seçeneği: y yazı, s sağdaki küçük yazı (fiyat/süre), kapali seçilemez, neden: kapalıyken altında yazan açıklama.
    public class Secenek
    {
        public string y, s, neden; public bool kapali;
        public Secenek(string y, string s = null, bool kapali = false) { this.y = y; this.s = s; this.kapali = kapali; }
        public Secenek(string y, string s, bool kapali, string neden) : this(y, s, kapali) { this.neden = neden; }
        public static implicit operator Secenek(string y) => new Secenek(y);
    }

    /// Yazıyı harf harf açar. Yazı baştan tam boy yerleşir; sırası gelmeyen harfler saydamdır (yeniden dizilme ve metin kopyası yok).
    public sealed class KonusmaHarf : BaseMeshEffect
    {
        public float oran = 1;
        public override void ModifyMesh(VertexHelper vh)
        {
            if (oran >= 1 || !IsActive()) return; int n = vh.currentVertCount / 4; float son = oran * (n + 3); UIVertex v = default;
            for (int i = Mathf.Max(0, (int)son - 3); i < n; i++) { float a = Mathf.Clamp01((son - i) / 3); for (int q = 0; q < 4; q++) { vh.PopulateUIVertex(ref v, i * 4 + q); v.color.a = (byte)(v.color.a * a); v.position.y -= (1 - a) * 4; vh.SetUIVertex(v, i * 4 + q); } }
        }
    }

    /// Konuşma kutusu ve karakterlerin üstündeki balonlar.
    public static class Konusma
    {
        public static int secim = -1;                                     // son konuşmada seçilen (0'dan başlar)
        public static readonly Queue<int> testSecim = new Queue<int>();   // deneme betiği: sıradaki yanıtlar
        public static bool acik, akiyor;                                  // acik: kutu ekranda (göstergeler gizlensin) · akiyor: yazı şu an akıyor
        public static float agiz;                                         // 0..1 ağız açıklığı (o an akan harfe göre)
        public static Kisi konusan;                                       // kutudaki kişi; Anlat'ta null
        public static bool sinama;                                        // deneme: betikte de gerçek oyuncu gibi iki basış gerekir

        enum As { Akis, Bekle, Sec }
        sealed class Sat { public RectTransform r; public Image z, cubuk; public Text no, y, s, n; public CanvasGroup g; public float h, yy, sars; }
        const float HIZ = 1 / 68f; static readonly Color32 BEY = Arayuz.H(0xfffaf0);
        static RectTransform kok, kart, ileriR; static Image tabela; static Shadow tabelaG; static Text adY, metinY, ileriS; static KonusmaHarf harf; static CanvasGroup grup; static readonly List<Sat> sat = new List<Sat>();
        static readonly List<string> sayfa = new List<string>(); static Secenek[] sec = Array.Empty<Secenek>(); static As asama; static int si, gor, dolu, toplam, nabiz, sira, vurgu = -1, tohum, punto = 18;
        static float tt, sonraki, gir, secT, agizH, en, ic, yan, boy, boyG, alanX, alanY, enCok, altY; static bool bitti, ileriIste, yonVar; static Tus tYuk, tAsa;

        public static void Kur()
        {
            for (int i = 0; i < BN; i++) bl[i] = new Blc(); IsaretKur(); yonVar = Enum.TryParse("Yukari", out tYuk) & Enum.TryParse("Asagi", out tAsa);
            Olay.Dinle("oyunBasladi", Sifirla); Arayuz.boyutDegisti += () => { engelT = 0; if (acik && kok != null) { boyG = 0; Yerlestir(); } };
            Test.Deger("konusma", () => acik ? 1 : 0); Test.Deger("akis", () => akiyor ? 1 : 0); Test.Deger("secim", () => secim); Test.Deger("balon", () => BalonSayisi); Test.Deger("vurgu", () => vurgu);
            Test.Ekle("balondene", a =>
            {
                float x = Oyuncu.x, z = Oyuncu.z, y = Oyuncu.y, f = Kamera.yaw; Vector3 Y(float u, float yn) => new Vector3(x + Mathf.Sin(f + yn) * u, y, z + Mathf.Cos(f + yn) * u); var S = new[] { "Kolay gelsin.", "Şu motoru kaldırımdan çek de teyzeler geçsin evladım.", "Bugün hava güzel.", "Kimlerdensin sen?", "Ekmek kaldı mı?", "Selam söyle!", "Bir çay içelim.", "Yavaş!", "Kedi gördün mü?" };
                if (a.Length > 1 && a[1] == "ayni") { for (int i = 0; i < 4; i++) { var p = Y(4, 0); Balon(() => p, "Söz " + i, 3); } return; }
                if (a.Length > 1 && a[1] == "vur") { var p = Y(4.5f, -.35f); Balon(() => p, "ŞLAAAP!", 1.3f, true); var q = Y(8, .42f); Balon(() => q, "GÜÜÜM!", 1.3f, true); return; }
                int n = a.Length > 1 ? int.Parse(a[1]) : 6; for (int i = 0; i < n; i++) { var p = Y(4 + i * 2.6f, (i % 2 == 0 ? 1 : -1) * (.12f + i * .07f)); Balon(() => p, S[i % S.Length], 3); }
            });
        }
        static void Sifirla() { acik = akiyor = bitti = false; agiz = 0; konusan = null; kok = null; sat.Clear(); vurgu = -1; sira++; for (int i = 0; i < BN; i++) if (bl[i] != null) Kapa(bl[i]); }

        // ---- Konuşma
        public static IEnumerator Konus(Kisi k, string metin, params Secenek[] sec) => Konus(k, new[] { metin }, sec);
        public static IEnumerator Konus(Kisi k, string[] metin, params Secenek[] sec) => Yurut(k?.ad ?? "", k, metin, sec);
        public static IEnumerator Anlat(string ad, string metin, params Secenek[] sec) => Yurut(ad, null, new[] { metin }, sec);
        static IEnumerator Yurut(string ad, Kisi k, string[] l, Secenek[] sc)
        {
            while (acik) yield return null;   // iki konuşma üst üste binmez, sırasını bekler
            Ac(ad ?? "", k, l, sc); int no = ++sira; while (acik && !bitti && no == sira) { nabiz = Time.frameCount; yield return null; }
            if (acik && no == sira) Kapat();
        }
        static void Ac(string ad, Kisi k, string[] l, Secenek[] sc)
        {
            KutuKur(); bool taze = !kok.gameObject.activeSelf; kok.gameObject.SetActive(true); kok.SetAsLastSibling(); grup.blocksRaycasts = true; if (taze) { grup.alpha = 0; gir = boyG = 0; }
            acik = true; bitti = ileriIste = false; G.mesgul++; Girdi.FareBirak(); secim = -1; konusan = k; if (k != null) { k.konusuyor = true; for (int i = 0; i < BN; i++) if (bl[i].acik && !bl[i].vur && (bl[i].son - k.Yer).sqrMagnitude < .5f) Kapa(bl[i]); }
            var r = k; if (r == null) foreach (var q in Kisiler.hepsi.Values) if (ad.StartsWith(q.ad, StringComparison.Ordinal)) r = q;   // "Hayri Usta (telsiz)" de onun tabelasını alır
            Color32 z = r != null ? r.renk : Arayuz.PET; tabela.color = z; tabelaG.effectColor = new Color32((byte)(z.r * .58f), (byte)(z.g * .58f), (byte)(z.b * .58f), 255); adY.color = r != null ? r.yazi : Arayuz.KREM; tohum = r != null ? r.tohum : 7; adY.text = ad; tabela.gameObject.SetActive(ad.Length > 0);
            sec = sc ?? Array.Empty<Secenek>(); Olculer(); Arayuz.Yer(tabela.rectTransform, 0, 1, 14, 17, Mathf.Min(en - 28, Gen(adY, ad) + 26), 33); sayfa.Clear(); metinY.fontSize = punto; float tam = enCok - 64;
            for (int i = 0; i < l.Length; i++) Sayfala(l[i] ?? "", tam); if (sayfa.Count == 0) sayfa.Add("");
            if (sec.Length > 0) { float kalan = Mathf.Max(punto * 1.4f, enCok - 56 - SecOlc()); string s = sayfa[sayfa.Count - 1]; if (Boy(metinY, s, ic) > kalan) { sayfa.RemoveAt(sayfa.Count - 1); Sayfala(s, kalan); } }
            si = 0; SayfaAc();
        }
        static void Kapat() { acik = akiyor = false; agiz = 0; G.mesgul = Mathf.Max(0, G.mesgul - 1); if (konusan != null) konusan.konusuyor = false; if (grup != null) grup.blocksRaycasts = false; }
        /// Açık konuşmayı yanıtsız kapatır (sahne yarıda kalınca).
        public static void Kes() { if (acik) { Kapat(); sira++; } }

        static void KutuKur()
        {
            if (kok != null) return; sat.Clear(); kok = Arayuz.Kutu(Arayuz.ekranKok, "Konusma"); Arayuz.Doldur(kok); var z = kok.gameObject.AddComponent<Image>(); z.color = new Color(0, 0, 0, 0); var b = kok.gameObject.AddComponent<Button>(); b.transition = Selectable.Transition.None; b.onClick.AddListener(() => ileriIste = true); grup = kok.gameObject.AddComponent<CanvasGroup>();
            var p = Arayuz.Panel(kok, Arayuz.KAGIT, 14, "Kart"); p.raycastTarget = true; Arayuz.Golge(p, 4, new Color32(20, 16, 10, 120)); kart = p.rectTransform; metinY = Arayuz.Metin(kart, "", 18, Arayuz.MUR); metinY.lineSpacing = 1.06f; harf = metinY.gameObject.AddComponent<KonusmaHarf>();
            tabela = Arayuz.Panel(kart, Arayuz.PET, 7, "Tabela"); Arayuz.Golge(tabela, 3); tabelaG = tabela.GetComponent<Shadow>(); adY = Arayuz.Metin(tabela.transform, "", 16, Arayuz.KREM, Arayuz.baslik, TextAnchor.MiddleCenter); adY.horizontalOverflow = HorizontalWrapMode.Overflow; Arayuz.Doldur(adY.rectTransform);
            ileriR = Arayuz.Kutu(kart, "Devam"); Arayuz.Yer(ileriR, 1, 0, -14, 8, 60, 24); ileriS = Arayuz.Simge(ileriR, Ikon.ileri, 22, Arayuz.CAY); Arayuz.Yer(ileriS.rectTransform, 1, .5f, 0, 0, 22, 22);
            if (!Girdi.mobil) { var t = Arayuz.Panel(ileriR, Arayuz.PET, 5, "Tus"); Arayuz.Yer(t.rectTransform, 1, .5f, -26, 0, 24, 23); Arayuz.Doldur(Arayuz.Metin(t.transform, Girdi.TusAd(Tus.Etk), 14, Arayuz.KREM, Arayuz.kalin, TextAnchor.MiddleCenter).rectTransform); }
            kok.gameObject.SetActive(false);
        }
        static Sat SatirKur(int i)
        {
            var q = new Sat { z = Arayuz.Panel(kart, Arayuz.PET, 9, "Secenek") }; q.z.raycastTarget = true; q.r = q.z.rectTransform; q.g = q.r.gameObject.AddComponent<CanvasGroup>(); var b = q.r.gameObject.AddComponent<Button>(); b.targetGraphic = q.z; var c = b.colors; c.pressedColor = new Color(.8f, .8f, .8f); c.selectedColor = Color.white; c.fadeDuration = .05f; b.colors = c; b.onClick.AddListener(() => Tikla(i));
            q.cubuk = Arayuz.Panel(q.r, Arayuz.SARI, 2, "Vurgu"); q.no = Arayuz.Metin(q.r, "", 15, Arayuz.KREM, Arayuz.kalin, TextAnchor.MiddleCenter); q.y = Arayuz.Metin(q.r, "", 16, Arayuz.KREM, Arayuz.kalin); q.s = Arayuz.Metin(q.r, "", 15, Arayuz.SARI, Arayuz.kalin, TextAnchor.MiddleRight); q.s.horizontalOverflow = HorizontalWrapMode.Overflow; q.n = Arayuz.Metin(q.r, "", 14, Arayuz.KREM); return q;
        }

        // ---- Ölçü ve yerleşim
        static float Boy(Text t, string s, float g) => string.IsNullOrEmpty(s) ? 0 : t.cachedTextGeneratorForLayout.GetPreferredHeight(s, t.GetGenerationSettings(new Vector2(g, 0))) / t.pixelsPerUnit;
        static float Gen(Text t, string s) => string.IsNullOrEmpty(s) ? 0 : t.cachedTextGeneratorForLayout.GetPreferredWidth(s, t.GetGenerationSettings(Vector2.zero)) / t.pixelsPerUnit;
        static void Olculer()
        {
            var o = Arayuz.ekranKok; alanX = Arayuz.boyut.x - o.offsetMin.x + o.offsetMax.x; alanY = Arayuz.boyut.y - o.offsetMin.y + o.offsetMax.y; bool k = Arayuz.kisa, d = Arayuz.dikey;
            en = k ? Mathf.Clamp(alanX * .5f, 330, 470) : d ? alanX - 20 : Mathf.Min(720, alanX - 24); yan = k || d ? 16 : 22; ic = en - yan * 2; punto = k ? 17 : d ? 18 : 20; enCok = k ? alanY - 30 : alanY * .6f; altY = k ? 10 : d ? 12 : 18;
        }
        /// Uzun metni cümle sonundan (yoksa boşluktan) sayfalara böler; hiçbir sayfa hmax'ı aşmaz.
        static void Sayfala(string s, float hmax)
        {
            s = s.Trim(); while (s.Length > 0 && Boy(metinY, s, ic) > hmax)
            {
                int c = -1, b = -1; for (int i = 1; i < s.Length; i++) if (s[i] == ' ') { bool cm = ".!?…\"»)".IndexOf(s[i - 1]) >= 0; if (!cm && c >= 0) continue; if (Boy(metinY, s.Substring(0, i), ic) > hmax) break; if (cm) c = i; else b = i; }
                int k = c > 0 ? c : b; if (k <= 0) break; sayfa.Add(s.Substring(0, k)); s = s.Substring(k).Trim();
            }
            if (s.Length > 0) sayfa.Add(s);
        }
        /// Kapalı seçeneğin nedeni: verilmişse o, para yetmiyorsa eksik tutar; süre yazıyorsa ("3 saat sonra") o yeter.
        static string Neden(Secenek s)
        {
            if (!s.kapali) return null; if (s.neden != null) return s.neden; if (s.s == null) return "Şu an olmaz.";
            if (s.s.EndsWith("TL", StringComparison.Ordinal)) { int n = 0; foreach (char c in s.s) if (c >= '0' && c <= '9') n = n * 10 + c - '0'; if (n > G.k.para) return "Paran yetmiyor, " + G.Tl(n - G.k.para) + " eksik."; }
            return s.s.Contains("sonra") || s.s.Contains("yok") || s.s.Contains("yarın") || s.s.Contains("gün") ? null : "Şu an olmaz.";
        }
        static float SecOlc() { float t = 0; for (int i = 0; i < sec.Length; i++) { if (i >= sat.Count) sat.Add(SatirKur(i)); t += SatirYaz(i) + (i > 0 ? 6 : 0); } return t; }
        static float SatirYaz(int i)
        {
            var q = sat[i]; var s = sec[i]; bool k = s.kapali; q.r.gameObject.SetActive(true); string nd = Neden(s), sg = s.s; float sol = Girdi.mobil && !k ? 15 : 37, sw = Gen(q.s, sg); if (sw > ic * .42f) { nd = nd == null ? sg : sg + ". " + nd; sg = null; sw = 0; }
            float yw = ic - sol - 14 - (sw > 0 ? sw + 12 : 0), yh = Boy(q.y, s.y, yw), nh = Boy(q.n, nd, yw); q.h = Mathf.Max(Arayuz.kisa ? 44 : 46, yh + nh + 16); float u = (q.h - yh - nh) / 2;
            q.y.text = s.y; q.y.color = k ? Arayuz.SOLUK : Arayuz.KREM; q.s.text = sg ?? ""; q.s.color = k ? Arayuz.SOLUK : Arayuz.SARI; q.n.text = nd ?? ""; q.n.color = k ? Arayuz.CAY2 : Arayuz.SARI; q.no.font = k ? Arayuz.ikon : Arayuz.kalin; q.no.text = k ? Ikon.kilit : Girdi.mobil ? "" : (i + 1).ToString(); q.no.color = k ? Arayuz.SOLUK : Arayuz.Sf(Arayuz.KREM, .7f); q.z.color = k ? Arayuz.KAGIT2 : Arayuz.PET; q.cubuk.enabled = false;
            Arayuz.Yer(q.y.rectTransform, 0, 1, sol, -u, yw, yh); Arayuz.Yer(q.n.rectTransform, 0, 1, sol, -u - yh, yw, nh); Arayuz.Yer(q.s.rectTransform, 1, .5f, -14, 0, sw + 2, 24); Arayuz.Yer(q.no.rectTransform, 0, .5f, 11, 0, 20, 22); Arayuz.Yer(q.cubuk.rectTransform, 0, .5f, 5, 0, 4, q.h - 18); return q.h;
        }
        static void Yerlestir()
        {
            Olculer(); bool son = si == sayfa.Count - 1 && sec.Length > 0; float sh = son ? SecOlc() : 0; for (int i = 0; i < sat.Count; i++) if (!son || i >= sec.Length) sat[i].r.gameObject.SetActive(false);
            string s = sayfa[si]; float alt = son ? 14 + 12 + sh : 36, mh; metinY.fontSize = punto; while ((mh = Boy(metinY, s, ic)) + 28 + alt > enCok && metinY.fontSize > 13) metinY.fontSize--; if (!son) mh = Mathf.Max(mh, punto * 2.4f); boy = 28 + mh + alt;
            Arayuz.Yer(metinY.rectTransform, 0, 1, yan, -28, ic, mh); float y = 28 + mh + 12; if (son) for (int i = 0; i < sec.Length; i++) { var q = sat[i]; q.yy = -y; Arayuz.Yer(q.r, 0, 1, yan, -y, ic, q.h); y += q.h + 6; q.g.alpha = asama == As.Sec ? 1 : 0; q.g.blocksRaycasts = asama == As.Sec; }
            if (boyG <= 0) boyG = boy; Arayuz.Yer(kart, Arayuz.kisa ? 1 : .5f, 0, Arayuz.kisa ? -12 : 0, altY, en, boyG);
        }
        /// Kutudan artan ekran alanı (0..1 ekran oranı). Sahne kamerası konuşanın yüzünü bunun ortasına alır.
        public static Rect BosAlan()
        {
            var o = Arayuz.ekranKok; float W = Arayuz.boyut.x, H = Arayuz.boyut.y; if (Arayuz.kisa) { float x = (W + o.offsetMax.x - 22 - (en > 0 ? en : 420)) / W; return new Rect(.01f, .04f, x - .01f, .92f); }
            float y = (o.offsetMin.y + 18 + (acik ? boy : 150) + 24) / H; return new Rect(0, y, 1, .97f - y);
        }

        // ---- Akış
        static float Sure(string s, int i) { if (i + 1 >= s.Length) return HIZ; char c = s[i]; return HIZ + (c == ',' || c == ';' ? .07f : c == '…' ? .22f : (c == '.' || c == '!' || c == '?' || c == ':') && s[i + 1] == ' ' ? .17f : 0); }
        static float Aciklik(char c) => "aeoöAEOÖ".IndexOf(c) >= 0 ? 1 : "ıiuüIİUÜ".IndexOf(c) >= 0 ? .6f : char.IsLetter(c) ? .28f : 0;
        static void SayfaAc()
        {
            string s = sayfa[si]; metinY.text = s; Debug.Log($"[konuş] {adY.text}: {s}"); toplam = 0; float t = 0; for (int i = 0; i < s.Length; i++) { if (!char.IsWhiteSpace(s[i])) toplam++; t += Sure(s, i); }
            tt = sonraki = secT = 0; gor = dolu = 0; asama = As.Akis; akiyor = true; vurgu = -1; harf.oran = 0; metinY.SetVerticesDirty(); Yerlestir(); Ses.Mirilti(tohum, t);
        }
        static void Tamamla(bool erken)
        {
            akiyor = false; agizH = 0; harf.oran = 1; metinY.SetVerticesDirty(); if (erken) Ses.Mirilti(tohum, 0); asama = si == sayfa.Count - 1 && sec.Length > 0 ? As.Sec : As.Bekle; if (asama == As.Sec) for (int i = 0; i < sec.Length; i++) sat[i].g.blocksRaycasts = true;
        }
        static void Bitir(int s) { secim = s; bitti = true; }
        static void Tikla(int i) { if (!acik || bitti || asama != As.Sec || i >= sec.Length) return; if (sec[i].kapali) { sat[i].sars = 1; Ses.Cal("kotu", .6f); return; } Ses.Cal("sec"); Kopru.Titret(12); Bitir(i); }
        static void KutuAdim(float dt)
        {
            if (kok == null) return; if (!acik) { if (grup.alpha > 0) { grup.alpha -= dt * 9; if (grup.alpha <= 0) kok.gameObject.SetActive(false); } return; }
            if (Time.frameCount - nabiz > 40 && nabiz > 0) { Debug.LogWarning("[konuş] sahipsiz kalan konuşma kapatıldı"); Kes(); return; }   // akışı durdurulmuş: oyuncu kilitli kalmasın
            bool il = ileriIste | Girdi.Bas(Tus.Etk) | Girdi.Bas(Tus.Onay), ge = Girdi.Bas(Tus.Geri); ileriIste = false; if (bitti) return;
            if (asama == As.Akis) { if (il || ge || G.test) { Tamamla(true); if (!Test.betik || sinama || asama == As.Sec) il = ge = false; } else Akit(dt); }
            if (asama == As.Bekle) { if (il || ge || G.test) { if (!G.test) Ses.Cal("tik", .7f); if (si < sayfa.Count - 1) { si++; SayfaAc(); } else Bitir(0); } } else if (asama == As.Sec) SecAdim(il, ge, dt);
            agiz = Mathf.MoveTowards(agiz, agizH, dt * 13); gir += dt; grup.alpha = Mathf.MoveTowards(grup.alpha, 1, dt * 9); boyG = Mathf.Abs(boyG - boy) < .5f ? boy : Mathf.Lerp(boyG, boy, 1 - Mathf.Exp(-dt * 20)); float g = 1 - Mathf.Clamp01(gir / .16f); g *= g;
            kart.sizeDelta = new Vector2(en, boyG); kart.anchoredPosition = Arayuz.kisa ? new Vector2(-12 + g * 26, altY) : new Vector2(0, altY - g * 22); bool d = asama == As.Bekle; if (ileriR.gameObject.activeSelf != d) ileriR.gameObject.SetActive(d); if (d) ileriS.rectTransform.anchoredPosition = new Vector2(Mathf.Sin(gir * 6) * 2.5f, 0);
        }
        static void Akit(float dt)
        {
            tt += dt; string s = sayfa[si]; bool d = false; while (gor < s.Length && tt >= sonraki) { sonraki += Sure(s, gor); agizH = Aciklik(s[gor]); if (!char.IsWhiteSpace(s[gor])) dolu++; gor++; d = true; }
            if (d) { harf.oran = toplam > 0 ? dolu / (float)toplam : 1; metinY.SetVerticesDirty(); } if (gor >= s.Length) Tamamla(false);
        }
        static void SecAdim(bool il, bool ge, float dt)
        {
            if (testSecim.Count > 0) { int q = testSecim.Dequeue(); if (q >= 0 && q < sec.Length && !sec[q].kapali) Bitir(q); else { Debug.Log("[konuş] kapalı seçenek " + q); Bitir(sec.Length - 1); } Debug.Log("[konuş] seçim: " + sec[secim].y); return; }
            secT += dt; int n = Girdi.rakam - 1, y = !yonVar ? 0 : Girdi.Bas(tAsa) ? 1 : Girdi.Bas(tYuk) ? -1 : 0, ev = vurgu; if (n >= 0) { Girdi.rakam = 0; Tikla(n); } else if (y != 0) vurgu = vurgu < 0 ? (y > 0 ? 0 : sec.Length - 1) : (vurgu + y + sec.Length) % sec.Length;
            else if (il) { if (vurgu >= 0) Tikla(vurgu); else vurgu = 0; } else if (ge && !sec[sec.Length - 1].kapali) Tikla(sec.Length - 1);   // ilk basış yalnızca işaretler: yazıyı geçerken yanlışlıkla seçilmesin
            if (ev != vurgu) { Ses.Cal("tik", .5f); for (int i = 0; i < sec.Length; i++) { bool v = i == vurgu; sat[i].cubuk.enabled = v; sat[i].z.color = sec[i].kapali ? Arayuz.KAGIT2 : v ? Arayuz.PET2 : Arayuz.PET; } }
            if (secT < .6f || vurgu >= 0 || n >= 0) { } for (int i = 0; i < sec.Length; i++) { var q = sat[i]; float a = Mathf.Clamp01((secT - i * .045f) / .13f); q.sars = Mathf.Max(0, q.sars - dt * 3.2f); if (q.g.alpha != a) q.g.alpha = a; q.r.anchoredPosition = new Vector2(yan + Mathf.Sin(q.sars * 26) * 6 * q.sars, q.yy - (1 - a) * 10); }
        }

        // ---- Balonlar: altı yuvalı havuz; dünyadaki noktayı izler, her karede bellek ayırmaz
        const int BN = 6; static readonly Blc[] bl = new Blc[BN]; static readonly int[] srl = new int[BN]; static float engelT; static readonly List<Rect> engel = new List<Rect>(96); static readonly List<Graphic> gr = new List<Graphic>(128); static readonly Vector3[] kos = new Vector3[4];
        sealed class Blc
        {
            public readonly RectTransform r, ku, zr, mr; public readonly Text m, v; public readonly CanvasGroup g; public Func<Vector3> yer; public float t, s, w, h, uz, aci, gor, losT; public bool acik, vur, ilk, perde; public Vector3 son; public Vector2 kay;
            public Blc()
            {
                r = Arayuz.Kutu(Arayuz.balonKok, "Balon"); Arayuz.Yer(r, 0, 0, 0, 0, 0, 0); g = r.gameObject.AddComponent<CanvasGroup>(); g.blocksRaycasts = g.interactable = false; var z = Arayuz.Panel(r, BEY, 11, "Zemin"); Arayuz.Golge(z, 2.5f, new Color32(20, 16, 10, 120)); zr = z.rectTransform;
                ku = Arayuz.Kutu(r, "Kuyruk"); Arayuz.Yer(ku, .5f, .5f, 0, 12, 0, 0); ku.localScale = new Vector3(.62f, 1.12f, 1); var u = Arayuz.Panel(ku, BEY, 0, "Uc").rectTransform; Arayuz.Yer(u, .5f, .5f, 0, 0, 15, 15); u.localRotation = Quaternion.Euler(0, 0, 45);
                m = Arayuz.Metin(r, "", 15, Arayuz.MUR, Arayuz.kalin, TextAnchor.MiddleCenter); mr = m.rectTransform; v = Arayuz.Metin(r, "", 48, Arayuz.SARI, Arayuz.baslik, TextAnchor.MiddleCenter); v.horizontalOverflow = HorizontalWrapMode.Overflow; var o = v.gameObject.AddComponent<Outline>(); o.effectColor = Arayuz.CAY2; o.effectDistance = new Vector2(3, 3); o.useGraphicAlpha = true; Arayuz.Golge(v, 5, new Color32(60, 18, 6, 210)); r.gameObject.SetActive(false);
            }
        }
        static void Kapa(Blc b) { b.acik = false; b.yer = null; b.r.gameObject.SetActive(false); }
        public static int BalonSayisi { get { int n = 0; for (int i = 0; i < BN; i++) if (bl[i] != null && bl[i].acik) n++; return n; } }
        /// O noktada (ayak hizası) konuşan bir balon var mı?
        public static bool BalonVar(Vector3 yer) { for (int i = 0; i < BN; i++) if (bl[i] != null && bl[i].acik && !bl[i].vur && (bl[i].son - yer).sqrMagnitude < .5f) return true; return false; }
        /// Kişinin başının üstünde balon (otursa da doğru yerde durur).
        public static void Balon(Kisi k, string metin, float sn = 2.6f) => Balon(k.ayakF, metin, sn);
        /// Başının üstünde konuşma balonu. yer: takip edilecek nokta (ayak hizası). vur: büyük sarı "ŞLAAAP!" yazısı.
        public static void Balon(Func<Vector3> yer, string metin, float sn = 2.4f, bool vur = false)
        {
            if (yer == null || string.IsNullOrEmpty(metin) || bl[0] == null) return; Vector3 p = yer(); if ((p - Oyun.kam.transform.position).sqrMagnitude > 1300) return;   // 36 m'den uzaktaki, yakındakinin yerini kapmasın
            Blc b = null; if (!vur) for (int i = 0; i < BN; i++) if (bl[i].acik && !bl[i].vur && (bl[i].son - p).sqrMagnitude < .3f) b = bl[i]; if (b == null) for (int i = 0; i < BN && b == null; i++) if (!bl[i].acik) b = bl[i]; if (b == null) for (int i = 0; i < BN; i++) if (b == null || (bl[i].vur == b.vur ? bl[i].t < b.t : b.vur)) b = bl[i];
            b.acik = b.ilk = true; b.vur = vur; b.yer = yer; b.son = p; b.s = b.t = vur ? sn : Mathf.Max(sn, .9f + metin.Length * .042f); b.gor = 0; b.losT = 0; b.perde = false; b.r.gameObject.SetActive(true); if (vur) b.r.SetAsLastSibling(); b.zr.gameObject.SetActive(!vur); b.ku.gameObject.SetActive(!vur); b.m.gameObject.SetActive(!vur); b.v.gameObject.SetActive(vur);
            if (vur) { b.v.text = metin; b.v.fontSize = Girdi.mobil ? 40 : 50; b.w = Gen(b.v, metin); b.h = 50; b.aci = (UnityEngine.Random.value < .5f ? -1 : 1) * UnityEngine.Random.Range(6f, 11f); }
            else { b.m.text = metin; float g = Mathf.Min(Gen(b.m, metin) + 1, Arayuz.dikey ? 178 : 196); b.w = g + 24; b.h = Boy(b.m, metin, g) + 14; b.zr.sizeDelta = new Vector2(b.w, b.h); b.mr.sizeDelta = new Vector2(g, b.h); }
        }
        static void Topla(RectTransform k)
        {
            if (k == null) return; k.GetComponentsInChildren(false, gr); float s = 1 / Arayuz.olcek, W = Arayuz.boyut.x, H = Arayuz.boyut.y; Vector2 o = Arayuz.balonKok.offsetMin;
            for (int i = 0; i < gr.Count; i++) { var g = gr[i]; if (!g.enabled || g.color.a < .05f || g.canvasRenderer.GetInheritedAlpha() < .15f) continue; g.rectTransform.GetWorldCorners(kos); float w = (kos[2].x - kos[0].x) * s, h = (kos[2].y - kos[0].y) * s; if (w < 6 || h < 6 || w * h > W * H * .3f) continue; engel.Add(new Rect(kos[0].x * s - o.x - 4, kos[0].y * s - o.y - 4, w + 8, h + 8)); }
        }
        static void BalonAdim(float dt)
        {
            var kt = Oyun.kam.transform; int n = 0; for (int i = 0; i < BN; i++) { var b = bl[i]; if (b == null || !b.acik) continue; b.t -= dt; if (b.t <= 0) { Kapa(b); continue; } try { b.son = b.yer(); } catch (Exception e) { Debug.LogException(e); Kapa(b); continue; } b.uz = Vector3.Distance(kt.position, b.son + Vector3.up * 1.6f); int j = n++; while (j > 0 && bl[srl[j - 1]].uz > b.uz) { srl[j] = srl[j - 1]; j--; } srl[j] = i; }
            if (n == 0) return; engelT -= Time.deltaTime; if (engelT <= 0) { engelT = .25f; engel.Clear(); Topla(Arayuz.hudKok); Topla(Arayuz.dokunKok); Topla(Arayuz.mesajKok); if (acik) Topla(kart); }
            int taban = engel.Count; Vector2 o = Arayuz.balonKok.offsetMin, u = Arayuz.balonKok.offsetMax; float W = Arayuz.boyut.x - o.x + u.x, H = Arayuz.boyut.y - o.y + u.y;
            for (int q = 0; q < n; q++)
            {
                var b = bl[srl[q]]; Vector3 bas = b.son + Vector3.up * (b.vur ? 1.75f : 2.12f), sp = Oyun.kam.WorldToScreenPoint(bas); Vector2 A = new Vector2(sp.x, sp.y) / Arayuz.olcek - o; float gec = 1 - b.t / b.s, yas = b.s - b.t;
                b.losT -= dt; if (b.losT <= 0) { b.losT = .3f; b.perde = !G.icerde && Harita.Isin(kt.position, bas) < .97f; }
                float sc = Mathf.Lerp(1, b.vur ? .62f : .7f, Mathf.InverseLerp(5, 28, b.uz)), hw = b.w * sc / 2, bh = b.h * sc, alt = 9 * sc, x = A.x, y = A.y + alt; bool gor = sp.z > .1f && b.uz < 28 && !b.perde && A.x > -30 && A.x < W + 30 && A.y > -20 && A.y < H + 60;
                float hx = Mathf.Clamp(x, 6 + hw, Mathf.Max(6 + hw, W - 6 - hw)), hy = Mathf.Clamp(y, 6, Mathf.Max(6, H - 8 - bh));
                if (!b.vur && gor)
                {
                    bool c = true; for (int tur = 0; tur < 4 && c; tur++) { c = false; for (int e = 0; e < engel.Count; e++) { var k = engel[e]; float x0 = hx - hw, x1 = hx + hw, y1 = hy + bh; if (x1 <= k.xMin || x0 >= k.xMax || y1 <= k.yMin || hy >= k.yMax) continue; c = true; float sag = k.xMax - x0, sol = x1 - k.xMin, yuk = k.yMax - hy, asa = y1 - k.yMin; if (x1 + sag > W - 6) sag = 1e6f; if (x0 - sol < 6) sol = 1e6f; if (y1 + yuk > H - 6) yuk = 1e6f; if (hy - asa < 6) asa = 1e6f; float mn = Mathf.Min(Mathf.Min(sag, sol), Mathf.Min(yuk, asa * 1.4f)); if (mn > 1e5f) break; if (mn == yuk) hy += yuk; else if (mn == sag) hx += sag; else if (mn == sol) hx -= sol; else hy -= asa; } }
                    if (c || Mathf.Abs(hx - x) + Mathf.Abs(hy - y) > 180) gor = false; else engel.Add(new Rect(hx - hw - 3, hy - 3, hw * 2 + 6, bh + 6));   // yer yoksa göstergelerin üstüne binmek yerine söner
                }
                var hk = new Vector2(hx - x, hy - y); b.kay = b.ilk ? hk : Vector2.Lerp(b.kay, hk, 1 - Mathf.Exp(-dt * 14)); b.gor = b.ilk ? (gor ? 1 : 0) : Mathf.MoveTowards(b.gor, gor ? 1 : 0, dt * 8); b.ilk = false; b.r.anchoredPosition = A;
                if (b.vur) { float p = gec < .1f ? Mathf.Lerp(.25f, 1.28f, gec / .1f) : gec < .2f ? Mathf.Lerp(1.28f, 1, (gec - .1f) / .1f) : 1 + Mathf.Sin(gec * 30) * .02f; b.r.localScale = new Vector3(sc * p, sc * p, 1); b.v.rectTransform.anchoredPosition = new Vector2((hx - x) / sc, 18 + gec * 44); b.v.rectTransform.localRotation = Quaternion.Euler(0, 0, b.aci + Mathf.Sin(yas * 34) * 5 * Mathf.Max(0, 1 - gec * 4)); b.g.alpha = b.gor * Mathf.Clamp01((1 - gec) / .3f); }
                else { float p = Mathf.Clamp01(yas / .16f); p = 1 + 2.2f * Mathf.Pow(p - 1, 3) + 1.2f * (p - 1) * (p - 1); b.r.localScale = new Vector3(sc * p, sc * p, 1); Vector2 f = b.kay / sc; b.zr.anchoredPosition = b.mr.anchoredPosition = new Vector2(f.x, 9 + b.h / 2 + f.y); bool ku = Mathf.Abs(f.x) < b.w / 2 - 14 && f.y > -3 && f.y < 9; if (b.ku.gameObject.activeSelf != ku) b.ku.gameObject.SetActive(ku); b.g.alpha = b.gor * Mathf.Min(1, b.t * 5) * (1 - Mathf.InverseLerp(24, 28, b.uz)); }
            }
            engel.RemoveRange(taban, engel.Count - taban);
        }

        // ---- Etkin kişinin başının üstündeki işaret
        static RectTransform isR; static CanvasGroup isG; static Kisi isK;
        static void IsaretKur() { var p = Arayuz.Panel(Arayuz.balonKok, Arayuz.PET, 0, "Isaret"); p.sprite = Arayuz.Daire(); isR = p.rectTransform; Arayuz.Yer(isR, 0, 0, 0, 0, 30, 30); isR.pivot = new Vector2(.5f, 0); isG = p.gameObject.AddComponent<CanvasGroup>(); isG.alpha = 0; isG.blocksRaycasts = false; var s = Arayuz.Simge(isR, Ikon.sohbet, 17, Arayuz.KREM); Arayuz.Yer(s.rectTransform, .5f, .5f, 0, 0, 20, 20); isR.gameObject.SetActive(false); }
        static void IsaretAdim(float dt)
        {
            if (isK != null && !isK.n.t) isK = null; var k = Kisiler.etkin?.kisi; bool v = k != null && k.n.t && !acik && !BalonVar(k.ayakF()); if (v) isK = k; float a = Mathf.MoveTowards(isG.alpha, v ? 1 : 0, dt * 9); if (a != isG.alpha) isG.alpha = a; if (isR.gameObject.activeSelf != a > 0) isR.gameObject.SetActive(a > 0); if (a <= 0 || isK == null) return;
            var s = Oyun.kam.WorldToScreenPoint(Kisiler.Tepe(isK) + Vector3.up * .12f); if (s.z < 0) { isG.alpha = 0; return; } isR.anchoredPosition = new Vector2(s.x, s.y) / Arayuz.olcek - Arayuz.balonKok.offsetMin + new Vector2(0, Mathf.Sin(G.t * 3.4f) * 2.5f);
        }
        public static void Adim(float dt) { KutuAdim(dt); BalonAdim(G.dt); IsaretAdim(dt); }
    }
}
