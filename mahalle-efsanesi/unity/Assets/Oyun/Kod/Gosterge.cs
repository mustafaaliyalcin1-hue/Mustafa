using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UI;
using static Mahalle.Arayuz;

namespace Mahalle
{
    /// Üst ortadaki görev kutusu: sayac (büyük rakam, boşsa yok), b başlık, a alt satır.
    public struct GorevYazi { public string sayac, b, a; }

    /// Oyun içi göstergeler: para, saat, rütbe, taksit, ihtiyaçlar, hız, numara, görev kutusu, etkileşim düğmesi, unvan tabelası.
    public static class Gosterge
    {
        public static GorevYazi? gorev;          // işler her karede yazar; Oyun her kare başında null yapar
        public static (string ad, float oran, Color32 renk)? cubuk;   // altta tek çubuk (Haysiyet, denge…); her karede yazılır
        /// Tek teker denge göstergesi (radyan): yeşil bölge az–cok, son = devrilme. Motor kendi eşiklerini Kur'da yazar.
        public static float tekerAz = .5f, tekerCok = .85f, tekerSon = 1.15f;

        static readonly Color32 ZEMIN = Sf(PET3, .88f), YESIL = H(0x86d694), KIZIL = H(0xff8f7d), TURUNCU = H(0xff9552);
        static bool goster; static float aTam, aPara, konT, yavasT; static RectTransform sol, p1, p2, p3, digerK; static CanvasGroup gPara, gDiger, gCanli, gGorev, gEtk;

        /// İnce doluluk çubuğu; yalnızca değişince yazar.
        sealed class Cub { public RectTransform r; public Image d; float s = -1; public void Koy(float o) { o = Mathf.Clamp01(o); if (Mathf.Abs(o - s) < .004f) return; s = o; d.rectTransform.anchorMax = new Vector2(o, 1); d.enabled = o > .004f; } }
        static Cub CubYap(Transform ust, Color32 z, Color32 d, float yari) { var p = Panel(ust, z, yari, "Cubuk"); var q = Panel(p.transform, d, yari, "Dolu"); Doldur(q.rectTransform); return new Cub { r = p.rectTransform, d = q }; }
        static Text Tek(Transform ust, int boy, Color32 renk, Font f, TextAnchor hiza) { var t = Metin(ust, "", boy, renk, f, hiza); t.horizontalOverflow = HorizontalWrapMode.Overflow; return t; }
        static Text Dolgun(Text t, float d, Color32 golge) { var o = t.gameObject.AddComponent<Outline>(); o.effectColor = PET3; o.effectDistance = new Vector2(d, -d); return Golge(t, d + 1.5f, golge); }
        static CanvasGroup Katman(string ad, bool dokunulur) { var r = Kutu(hudKok, ad); Doldur(r); AltTuval(r, dokunulur); return r.gameObject.AddComponent<CanvasGroup>(); }

        public static void Kur()
        {
            sol = Kutu(hudKok, "Sol"); p1 = Panel(sol, ZEMIN, 9, "Para").rectTransform; gPara = p1.gameObject.AddComponent<CanvasGroup>(); tPara = Tek(p1, 24, SARI, baslik, TextAnchor.MiddleLeft); tSaat = Tek(p1, 15, KREM, kalin, TextAnchor.MiddleRight); tRutbe = Tek(p1, 14, KREM, kalin, TextAnchor.MiddleLeft); cRutbe = CubYap(p1, Sf(KREM, .22f), KREM, 2.5f);
            digerK = Kutu(sol, "Diger"); gDiger = digerK.gameObject.AddComponent<CanvasGroup>(); zTaksit = Panel(digerK, ZEMIN, 9, "Taksit"); p2 = zTaksit.rectTransform; iTaksit = Simge(p2, Ikon.takvim, 20, KREM); tT1 = Tek(p2, 15, KREM, kalin, TextAnchor.MiddleLeft); tT2 = Tek(p2, 14, KREM, govde, TextAnchor.MiddleLeft); tT3 = Tek(p2, 14, KREM, kalin, TextAnchor.MiddleRight); cTaksit = CubYap(p2, Sf(KREM, .22f), SARI, 1.5f);
            p3 = Panel(digerK, ZEMIN, 9, "Ihtiyac").rectTransform; string[] ik = { Ikon.ye, Ikon.su, Ikon.uyku }; for (int i = 0; i < 3; i++) { iht[i] = CubYap(p3, Sf(KREM, .22f), KREM, 2.5f); ihtIk[i] = Simge(p3, ik[i], 17, KREM); }
            gCanli = Katman("Canli", false); CanliKur(gCanli.transform); gGorev = Katman("GorevKutusu", false); GorevKur(gGorev.transform); gEtk = Katman("Etkilesim", true); etk = EtkYap(Tus.Etk, KREM, MUR, PET, KREM); bin = EtkYap(Tus.Bin, PET2, KREM, KREM, PET); TabelaKur();
            Arayuz.boyutDegisti += Yerles; Yerles(); Alfa(gPara, 0); Alfa(gDiger, 0); Alfa(gCanli, 0); Alfa(gGorev, 0); Alfa(gEtk, 0);
            Olay.Dinle("oyunBasladi", () => { paraF = paraS = G.k.para; ParaYaz(); parla = 0; saatS = itibarS = taksitAn = -1; bittiT = 0; sira.Clear(); numT = -1; unvan.Clear(); tabSn = -1; tabK.gameObject.SetActive(false); Yerles(); });
            Olay.Dinle("numara", o => { var n = (Numara)o; NumaraYaz(n.ad, "+" + n.puan + " itibar"); }); Olay.Dinle("rutbe", o => unvan.Enqueue((int)o)); Olay.Dinle("taksit", () => { if (Borc.Bitti) bittiT = 45; p2Vur = 1; }); TestKur();
        }
        public static void Goster(bool v) => goster = v;

        // ---- Yerleşim (ekran boyu değişince): geniş ekranda 250 birimlik levhalar, dik telefonda mini haritaya yer bırakan dar levhalar
        static bool genis; static float enS, solBoy; static bool taksitVar = true;
        static void Yerles()
        {
            if (sol == null) return; genis = !dikey; enS = genis ? 250 : Mathf.Clamp(alan.x - 194, 150, 196); float ic = genis ? 12 : 11, y; Yer(sol, 0, 1, 12, -10, enS, 10); Orta(tPara, ic, genis ? -21 : -19, 150, 30);
            if (genis) { Yer(tSaat.rectTransform, 1, 1, -ic, -6, 100, 30); tSaat.alignment = TextAnchor.MiddleRight; } else { Yer(tSaat.rectTransform, 0, 1, ic, -33, 120, 18); tSaat.alignment = TextAnchor.MiddleLeft; } rutbeY = genis ? -36 : -53; Yer(tRutbe.rectTransform, 0, 1, ic, rutbeY, 120, 18); y = genis ? 62 : 79; Yer(p1, 0, 1, 0, 0, enS, y); RutbeYer(); ParaYaz();
            Yer(digerK, 0, 1, 0, -y - 4, enS, 10); float u = 0; p2.gameObject.SetActive(taksitVar); if (taksitVar) { Orta(p2, 0, -25, enS, 50); Yer(iTaksit.rectTransform, 0, .5f, ic, 2, 22, 22); Yer(tT1.rectTransform, 0, 1, ic + 30, -5, 100, 19); Yer(tT2.rectTransform, 0, 1, ic + 30, -23, 100, 18); Yer(tT3.rectTransform, 1, 1, -ic, -5, 40, 19); Yer(cTaksit.r, 0, 1, ic, -43, enS - ic * 2, 3); u = 54; }
            Yer(p3, 0, 1, 0, -u, enS, 29); float ara = genis ? 14 : 9, k = (enS - ic * 2 - ara * 2) / 3; for (int i = 0; i < 3; i++) { float x = ic + i * (k + ara); Yer(ihtIk[i].rectTransform, 0, .5f, x - 1, 0, 18, 18); Yer(iht[i].r, 0, .5f, x + 22, 0, k - 22, 5); } solBoy = 10 + y + 4 + u + 29;
            CanliYer(); taksitAn = -1; gorevAn = null; etk.y = bin.y = null; MesajYer(); TabelaOlc();
        }
        /// Sol kenarı ortada tutar ki büyürken yerinden oynamasın.
        static void Orta(Component c, float x, float ortaY, float en, float boy) { var r = (RectTransform)c.transform; r.anchorMin = r.anchorMax = new Vector2(0, 1); r.pivot = new Vector2(0, .5f); r.anchoredPosition = new Vector2(x, ortaY); r.sizeDelta = new Vector2(en, boy); }
        static void MesajYer() => mesajUst = dikey && gorevVar ? gorevAlt + 8 : kisa || dikey ? 130 : 162;
        static void Alfa(CanvasGroup g, float a) { bool v = a > 0; if (g.gameObject.activeSelf != v) g.gameObject.SetActive(v); if (g.alpha != a) g.alpha = a; }

        public static void Adim(float dt)
        {
            if (sol == null) return; bool ac = goster && G.basladi && !Acilis.acik, pen = pencereler.Count > 0 || Telefon.acik || G.duraklat > 0, tam = ac && !pen && G.mesgul == 0 && !G.kilit && !Kamera.sahnede;
            konT = ac && !pen && G.mesgul > 0 ? .45f : konT - dt; aTam = Mathf.MoveTowards(aTam, tam ? 1 : 0, dt * 7); aPara = Mathf.MoveTowards(aPara, tam || (ac && !pen && konT > 0) ? 1 : 0, dt * 7);   // konuşurken yalnızca para ve saat kalır
            Alfa(gPara, aPara); Alfa(gDiger, aTam); Alfa(gCanli, aTam); Alfa(gGorev, aTam); Alfa(gEtk, aTam); if (aPara > 0) ParaAdim(dt); if (tabSn >= 0 || (unvan.Count > 0 && tam)) TabelaAdim(dt); if (aTam <= 0) return;
            if ((yavasT -= dt) <= 0) { yavasT = .2f; TaksitAdim(); for (int i = 0; i < 3; i++) IhtiyacYaz(i, i == 0 ? G.k.tok : i == 1 ? G.k.su : G.k.uyku); } if (bittiT > 0) bittiT -= dt; if (p2Vur > 0) { p2Vur = Mathf.Max(0, p2Vur - dt / .3f); float s = 1 + .05f * Mathf.Sin(p2Vur * Mathf.PI); p2.localScale = new Vector3(s, s, 1); }
            if ((G.kare & 1) == 0) for (int i = 0; i < 3; i++) if (ihtDuzey[i] > 0) ihtIk[i].canvasRenderer.SetAlpha(.72f + .28f * Mathf.Cos(G.t * 3.4f));   // yavaş nefes: dikkat çeker, göz yormaz
            GorevAdim(dt, tam); CanliAdim(dt); EtkAdim(dt, tam); NumaraAdim(dt);
        }

        // ---- Para, saat, rütbe
        /// Milyonluk tutar saatin üstüne binmesin: sığmayınca punto küçülür.
        static void ParaYaz() { tPara.text = G.Tl(paraS); Daralt(tPara, (genis ? enS - 24 - 96 : enS - 22) / 1.07f, genis ? 24 : 22, 13); }
        static Text tPara, tSaat, tRutbe; static Cub cRutbe; static double paraF; static float parla, rutbeY, rParla; static int paraS, yonP, saatS = -1, itibarS = -1, rutbeS = -1;
        static void ParaAdim(float dt)
        {
            int h = G.k.para; if (paraS != h) { yonP = h > paraF ? 1 : -1; paraF += (h - paraF) * (1 - Mathf.Exp(-dt * 8)); if (System.Math.Abs(h - paraF) < 1) paraF = h; int y = (int)System.Math.Round(paraF); if (y != paraS) { paraS = y; ParaYaz(); } parla = 1; } else if (parla > 0) parla = Mathf.Max(0, parla - dt / .55f);
            if (parla > 0 || parlaS != parla) { parlaS = parla; tPara.color = Color.Lerp(SARI, yonP > 0 ? YESIL : KIZIL, Mathf.Min(1, parla * 1.6f)); float s = 1 + .07f * parla; tPara.rectTransform.localScale = new Vector3(s, s, 1); }
            int sd = G.k.gun * 300 + (int)(G.k.saat * 12); if (sd != saatS) { saatS = sd; tSaat.text = G.k.gun + ". gün  " + G.SaatYaz(G.k.saat); }
            if (G.k.itibar != itibarS) { if (itibarS >= 0) rParla = 1; itibarS = G.k.itibar; int r = G.Rutbe(itibarS); if (r != rutbeS) { rutbeS = r; tRutbe.text = G.RUTBE[r].ad; RutbeYer(); } int a = G.RUTBE[r].puan; cRutbe.Koy(r + 1 < G.RUTBE.Length ? (itibarS - a) / (float)(G.RUTBE[r + 1].puan - a) : 1); }
            if (rParla > 0) { rParla = Mathf.Max(0, rParla - dt / 1.2f); cRutbe.d.color = Color.Lerp(KREM, SARI, Mathf.Min(1, rParla * 2)); }
        }
        static float parlaS; static void RutbeYer() { float ic = genis ? 12 : 11, w = YaziEn(tRutbe) + 9; Yer(cRutbe.r, 0, 1, ic + w, rutbeY - 7, enS - ic * 2 - w, 5); }

        // ---- Taksit levhası: 1 bekliyor · 2 son gün (turuncu) · 3 gecikti (kırmızı) · 4 motor çekildi · 5 borç bitti
        static Image zTaksit; static Text iTaksit, tT1, tT2, tT3; static Cub cTaksit; static int taksitAn = -1, taksitD; static float bittiT, p2Vur;
        static string Kalan(float sa) { int t = Mathf.Max(0, (int)(sa * 12)), g = t / 288, s = t % 288 / 12; return g > 0 ? s > 0 ? g + " gün " + s + " saat" : g + " gün" : s > 0 ? s + " saat" : t % 12 * 5 + " dk"; }
        static void TaksitAdim()
        {
            var b = G.k.borc; int od = Borc.Odenecek, para = G.k.para, d = Borc.Bitti ? 5 : b.cekildi ? 4 : Borc.Gecikti ? 3 : Borc.KalanGun <= 0 ? 2 : 1; float sa = Borc.KalanGun * 24 + Borc.VADE_SAAT - G.k.saat; bool yeter = para >= od, g = d != 5 || bittiT > 0; if (g != taksitVar) { taksitVar = g; Yerles(); }
            if (d <= 2) cTaksit.Koy((float)para / od); int an = unchecked(((((d * 31 + (yeter ? 1 : 0)) * 1031 + (sa >= 1 ? 500 + (int)sa : (int)(sa * 12))) * 4001 + od) * 31 + b.odenen) * 8191 + (d == 2 && !yeter ? para : 0)); if (an == taksitAn) return; taksitAn = an;
            if (d != taksitD) { if (taksitD > 0) p2Vur = 1; taksitD = d; zTaksit.color = d == 2 ? CAY : d == 5 ? YES : d > 2 ? KIR : ZEMIN; } iTaksit.text = d > 2 && d < 5 || d == 2 && !yeter ? Ikon.uyari : d == 5 || yeter ? Ikon.tamam : Ikon.takvim; cTaksit.r.gameObject.SetActive(d <= 2); cTaksit.d.color = yeter ? YESIL : d == 2 ? BEYAZ : SARI; Color32 y = d == 1 ? KREM : BEYAZ; tT1.color = tT2.color = tT3.color = iTaksit.color = y; if (d == 1 && yeter) iTaksit.color = tT2.color = YESIL;
            tT1.text = d <= 2 ? "Taksit " + G.Tl(od) : d == 3 ? "Taksit gecikti" : d == 4 ? "Motor çekildi" : "Borç bitti"; tT3.text = d <= 2 ? (b.odenen + 1) + "/" + Borc.TAKSIT_N : "";
            tT2.text = d == 1 ? yeter ? genis ? "Paran hazır, Kadir'e öde" : "Paran hazır" : Kalan(sa) + (genis ? " kaldı" : "") : d == 2 ? "Son " + Kalan(sa) + (!genis ? "" : yeter ? ", Kadir'e öde" : ", eksik " + G.Tl(od - para)) : d == 3 ? G.Tl(od) + (genis && b.ceza > 0 ? " (" + G.Tl(b.ceza) + " ceza)" : " öde") : d == 4 ? G.Tl(od) + (genis ? " ile geri al" : "") : "Kumbara kırıldı";
        }

        // ---- İhtiyaçlar: 25 altı turuncu, 10 altı kırmızı
        static readonly Cub[] iht = new Cub[3]; static readonly Text[] ihtIk = new Text[3]; static readonly int[] ihtDuzey = new int[3];
        static void IhtiyacYaz(int i, float v) { iht[i].Koy(v / 100); int d = v < 10 ? 2 : v < 25 ? 1 : 0; if (d == ihtDuzey[i]) return; ihtDuzey[i] = d; ihtIk[i].color = iht[i].d.color = d == 2 ? KIZIL : d == 1 ? TURUNCU : KREM; if (d == 0) ihtIk[i].canvasRenderer.SetAlpha(1); }

        // ---- Görev kutusu: işin yazısı, yoksa rehber, o da yoksa haritadan seçilen hedef; hedef varsa uzaklığı
        static RectTransform gK; static Text gS, gB, gA, gU, gI; static Image gZ; static bool gorevVar; static string gorevAn; static int uzakS = -1; static float gorevAlt, gX, gV, gParla, bosT, rehT; static GorevYazi? reh;
        static void GorevKur(Transform ust) { gZ = Panel(ust, ZEMIN, 9, "Gorev"); gK = gZ.rectTransform; gS = Tek(gK, 23, SARI, baslik, TextAnchor.MiddleCenter); gB = Metin(gK, "", 16, KREM, kalin); gA = Metin(gK, "", 15, KREM); gI = Simge(gK, Ikon.hedef, 18, SARI); gU = Tek(gK, 15, SARI, kalin, TextAnchor.MiddleCenter); gK.gameObject.SetActive(false); }
        static void GorevAdim(float dt, bool tam)
        {
            var g = denT > 0 ? den : gorev; if (denT > 0) denT -= dt; if (g == null) { if ((rehT -= dt) <= 0) { rehT = .15f; reh = Rehber.Yazi(); } g = reh; } bool hv = Hedef.var && !G.icerde && !Mac.Aktif; if (g == null && hv) g = new GorevYazi { b = Hedef.ad };
            bosT = g != null ? 0 : bosT + dt; bool var_ = g != null || (gorevVar && bosT < .12f); int uz = !hv ? -1 : Uzak(); if (g != null) { var q = g.Value; bool yeni = q.b != gorevAn, saydi = (q.sayac ?? "") != gS.text, altD = (q.a ?? "") != gA.text; if (yeni || altD || saydi || uz != uzakS) { if (yeni && gorevAn != null) gParla = 1; bool olc = yeni || altD || gorevAn == null || (uz < 0) != (uzakS < 0) || saydi && gS.text.Length != (q.sayac ?? "").Length; gorevAn = q.b; if (saydi) gS.text = q.sayac ?? ""; if (yeni) gB.text = q.b ?? ""; if (altD) gA.text = q.a ?? ""; if (uz != uzakS) { uzakS = uz; if (uz >= 0) gU.text = uz >= 1000 ? G.Ondalik(uz / 1000f) + " km" : Sy(uz) + " m"; } if (olc) GorevOlc(); } }
            if (var_ != gorevVar) { gorevVar = var_; if (var_) { gParla = 1; gorevAn = gorevAn ?? ""; } MesajYer(); } gV = Mathf.MoveTowards(gV, gorevVar && tam ? 1 : 0, dt / .18f); bool gor = gV > 0; if (gK.gameObject.activeSelf != gor) gK.gameObject.SetActive(gor); if (!gor) return;
            float e = 1 - (1 - gV) * (1 - gV); var yer = new Vector2(gX, Mathf.Round(-GorevUst + (1 - e) * 26)); if (gK.anchoredPosition != yer) gK.anchoredPosition = yer; if (gParla > 0) { gParla = Mathf.Max(0, gParla - dt / .7f); gZ.color = Color.Lerp(ZEMIN, PET2, gParla); }
        }
        static float GorevUst => dikey ? solBoy + 8 : 10;
        static int Uzak() { float u = Hedef.uzaklik > 1 ? Hedef.uzaklik : G.Uzak(Hedef.x, Hedef.z); return u < 40 ? Mathf.RoundToInt(u) : Mathf.RoundToInt(u / 5) * 5; }
        static void GorevOlc()
        {
            float solS = 12 + enS + 8, sagS = alan.x - 12 - (kisa ? 108 : 140) - 8 - 46 - 8, cok = dikey ? alan.x - 24 : Mathf.Min(kisa ? 320 : 400, sagS - solS), uw = uzakS >= 0 ? 62 : 0, w = 0, y = 7; bool s = gS.text.Length > 0, a = gA.text.Length > 0; if (s) w = YaziEn(gS); w = Mathf.Max(w, YaziEn(gB)); if (a) w = Mathf.Max(w, YaziEn(gA)); w = Mathf.Clamp(w, 80, cok - 26 - uw);
            var hz = uw > 0 ? TextAnchor.UpperLeft : TextAnchor.UpperCenter; gB.alignment = gA.alignment = hz; gS.alignment = uw > 0 ? TextAnchor.MiddleLeft : TextAnchor.MiddleCenter; if (s) { Yer(gS.rectTransform, 0, 1, 13, -y, w, 28); y += 28; } float h = YaziBoy(gB, w); Yer(gB.rectTransform, 0, 1, 13, -y, w, h); y += h; if (a) { h = YaziBoy(gA, w); Yer(gA.rectTransform, 0, 1, 13, -y - 1, w, h); y += h + 1; } y = Mathf.Max(y + 8, uw > 0 ? 50 : 0);
            gI.gameObject.SetActive(uw > 0); gU.gameObject.SetActive(uw > 0); if (uw > 0) { Yer(gI.rectTransform, 1, .5f, -26, 10, 20, 20); Yer(gU.rectTransform, 1, .5f, -6, -11, 60, 18); if (!s && !a) { var r = gB.rectTransform; r.anchoredPosition = new Vector2(13, -Mathf.Round((y - r.sizeDelta.y) / 2)); } }
            float en = w + 26 + uw; gX = dikey ? 12 : Mathf.Round(Mathf.Max(solS, (alan.x - en) / 2)); Yer(gK, 0, 1, gX, -GorevUst, en, y); gorevAlt = GorevUst + y; MesajYer();
        }

        // ---- Sürekli değişenler (ayrı tuval): hız, tek teker/drift sayacı ve denge, tek çubuk, numara yazısı
        static RectTransform hK, cK, sK, nK, bolgeR, imlec; static Text tHiz, tKm, tC1, tC2, tN1, tN2, tCub; static Cub cCub; static CanvasGroup gC, gN; static Image dengeZ; static int hizS = -1, canliS = -1, canliT; static bool hizVar, cubVar; static string cubAd; static float altY;
        static readonly string[] sayi = new string[1000], ond = new string[600]; static string Sy(int n) => n < 0 || n >= 1000 ? G.Sayi(n) : sayi[n] ?? (sayi[n] = n.ToString()); static string On(float f) { int n = Mathf.Clamp((int)(f * 10), 0, 599); return ond[n] ?? (ond[n] = n / 10 + "," + n % 10 + " sn"); }
        static void CanliKur(Transform u)
        {
            hK = Panel(u, ZEMIN, 9, "Hiz").rectTransform; tHiz = Tek(hK, 40, KREM, baslik, TextAnchor.MiddleRight); tKm = Tek(hK, 15, KREM, kalin, TextAnchor.MiddleLeft); tKm.text = "km/sa"; hK.gameObject.SetActive(false);
            sK = Panel(u, ZEMIN, 9, "TekCubuk").rectTransform; tCub = Tek(sK, 15, KREM, kalin, TextAnchor.MiddleLeft); cCub = CubYap(sK, Sf(KREM, .2f), YES, 5); sK.gameObject.SetActive(false);
            cK = Kutu(u, "Canli"); gC = cK.gameObject.AddComponent<CanvasGroup>(); gC.alpha = 0; tC1 = Dolgun(Tek(cK, 20, KREM, baslik, TextAnchor.MiddleCenter), 1.5f, PET3); tC2 = Dolgun(Tek(cK, 32, SARI, baslik, TextAnchor.MiddleCenter), 2, PET3); dengeZ = Panel(cK, ZEMIN, 6, "Denge"); var z = Panel(dengeZ.transform, YES, 3, "Iyi"); bolgeR = z.rectTransform; var im = Panel(dengeZ.transform, BEYAZ, 2, "Imlec"); imlec = im.rectTransform;
            nK = Kutu(u, "Numara"); gN = nK.gameObject.AddComponent<CanvasGroup>(); tN1 = Dolgun(Tek(nK, 34, KREM, baslik, TextAnchor.MiddleCenter), 2, CAY2); tN2 = Dolgun(Tek(nK, 21, SARI, baslik, TextAnchor.MiddleCenter), 1.5f, PET3); nK.gameObject.SetActive(false);
        }
        static void CanliYer()
        {
            bool m = Girdi.mobil; int b = m ? 27 : 40; tHiz.fontSize = b; tKm.fontSize = m ? 14 : 15; if (m) Yer(hK, .5f, 0, dikey ? -36 : 0, dikey ? 226 : 8, 122, 42); else Yer(hK, 1, 0, -14, 14, 160, 60); float h = m ? 42 : 60; Yer(tHiz.rectTransform, 0, 1, 8, 0, m ? 62 : 92, h); Yer(tKm.rectTransform, 0, 1, m ? 75 : 106, -Mathf.Round(h / 2 + b * .36f - tKm.fontSize), 48, tKm.fontSize * 1.2f);
            float u = dikey ? solBoy + 96 : kisa ? 88 : 128; Yer(cK, .5f, 1, 0, -u, 260, 96); Yer(tC1.rectTransform, .5f, 1, 0, 0, 260, 26); Yer(tC2.rectTransform, .5f, 1, 0, -25, 260, 40); Yer(dengeZ.rectTransform, .5f, 1, 0, -70, 200, 14); Yer(nK, .5f, 1, 0, -u - 30, 300, 70); nK.pivot = new Vector2(.5f, .5f); tN1.fontSize = m ? 28 : 34; Yer(tN1.rectTransform, .5f, .5f, 0, 14, 300, 44); Yer(tN2.rectTransform, .5f, .5f, 0, -20, 300, 28); cubAd = null; canliT = -1;
        }
        static void CanliAdim(float dt)
        {
            bool mo = Oyuncu.mod == Mod.Motor, m = Girdi.mobil; if (mo != hizVar) { hizVar = mo; hK.gameObject.SetActive(mo); etkYer = true; } if (mo && (G.kare & 1) == 0) { int v = Mathf.RoundToInt(Oyuncu.hiz * 3.6f); if (v != hizS) { hizS = v; tHiz.text = Sy(v); } }
            // Tek çubuk
            var c = denCubT > 0 ? denCub : cubuk; if (denCubT > 0) denCubT -= dt; if (c.HasValue != cubVar) { cubVar = c.HasValue; sK.gameObject.SetActive(cubVar); etkYer = true; } float y0 = m ? (dikey ? 226 : 8) + (hizVar ? 48 : 0) : 20; if (y0 != altY) { altY = y0; cubAd = null; etkYer = true; }
            if (c.HasValue) { var q = c.Value; if (q.ad != cubAd) { cubAd = q.ad; tCub.text = q.ad; float w = YaziEn(tCub), en = Mathf.Min(300, alan.x - 40); Yer(sK, .5f, 0, 0, altY, en, 36); Yer(tCub.rectTransform, 0, .5f, 13, 0, w, 20); Yer(cCub.r, 0, .5f, 13 + w + 11, 0, en - w - 37, 12); } cCub.Koy(q.oran); if (!((Color32)cCub.d.color).Equals(q.renk)) cCub.d.color = q.renk; }
            // Tek teker / drift sayacı
            float te = denTekT > 0 ? denTek : Motor.teker, ts = denTekT > 0 ? 2.4f : Motor.tekerSn, ka = denDrT > 0 ? .7f : Motor.kay, dp = denDrT > 0 ? 184 : Motor.driftPuan; if (denTekT > 0) denTekT -= dt; if (denDrT > 0) denDrT -= dt; int tur = !mo || numT >= 0 ? 0 : te > .14f && ts > .25f ? 1 : dp > 20 && ka > .12f ? Motor.frenli ? 2 : 3 : 0; gC.alpha = Mathf.MoveTowards(gC.alpha, tur > 0 ? 1 : 0, dt * (tur > 0 ? 9 : 5)); if (tur == 0) return;
            if (tur != canliT) { canliT = tur; canliS = -1; tC1.text = tur == 1 ? "Tek teker" : tur == 2 ? "Drift" : "Frensiz drift"; imlec.gameObject.SetActive(tur == 1); bolgeR.GetComponent<Image>().color = tur == 1 ? YES : SARI; float a = tur == 1 ? tekerAz / tekerSon : 0; bolgeR.anchorMin = new Vector2(a, 0); bolgeR.anchorMax = new Vector2(tur == 1 ? tekerCok / tekerSon : 0, 1); bolgeR.offsetMin = new Vector2(3, 3); bolgeR.offsetMax = new Vector2(-3, -3); }
            int sy = tur == 1 ? (int)(ts * 10) : Mathf.RoundToInt(dp); if (sy != canliS) { canliS = sy; tC2.text = tur == 1 ? On(ts) : Sy(sy); } if (tur == 1) Yer2(imlec, Mathf.Clamp01(te / tekerSon)); else bolgeR.anchorMax = new Vector2(Mathf.Clamp(ka, .04f, 1), 1);
        }
        static void Yer2(RectTransform r, float o) { r.anchorMin = r.anchorMax = new Vector2(Mathf.Lerp(.02f, .98f, o), .5f); r.pivot = new Vector2(.5f, .5f); r.sizeDelta = new Vector2(5, 24); r.anchoredPosition = Vector2.zero; }

        // ---- Numara yazısı: sırayla, zıplayarak
        static readonly List<(string ad, string alt)> sira = new List<(string, string)>(); static float numT = -1, numSn;
        /// Ortada büyük numara yazısı ("Frensiz drift", "+24 itibar"). Art arda gelenler sıraya girer; aynı ad yinelenirse yalnızca alt yazısı yenilenir.
        public static void NumaraYaz(string ad, string alt) { if (string.IsNullOrEmpty(ad)) return; for (int i = 0; i < sira.Count; i++) if (sira[i].ad == ad) { sira[i] = (ad, alt); return; } if (numT >= 0 && numT < .5f && tN1.text == ad) { tN2.text = alt ?? ""; return; } if (sira.Count >= 5) sira.RemoveAt(0); sira.Add((ad, alt)); }
        static void NumaraAdim(float dt)
        {
            if (numT < 0) { if (sira.Count == 0) return; var q = sira[0]; sira.RemoveAt(0); tN1.text = q.ad; tN2.text = q.alt ?? ""; Daralt(tN1, alan.x - 40, Girdi.mobil ? 28 : 34, 18); numT = 0; nK.gameObject.SetActive(true); }
            numSn = sira.Count > 0 ? .85f : 1.45f; numT += dt; float g = Mathf.Clamp01(numT / .24f) - 1, s = 1 + 2.7f * g * g * g + 1.7f * g * g, c = Mathf.Clamp01((numT - numSn) / .2f); nK.localScale = new Vector3(Mathf.Max(.2f, s), Mathf.Max(.2f, s), 1); gN.alpha = Mathf.Min(numT / .08f, 1 - c); nK.anchoredPosition = new Vector2(0, -(dikey ? solBoy + 96 : kisa ? 88 : 128) - 30 + c * 22); if (c >= 1) { numT = -1; nK.gameObject.SetActive(false); }
        }

        // ---- Etkileşim düğmeleri: masaüstünde tuş kutusu, telefonda dokunulan düğme
        sealed class Etk { public Tus t; public RectTransform r, kap; public CanvasGroup g; public Text yazi, tus, ik; public string y, i, k; public float en, v; public bool ac; } static Etk etk, bin; static bool etkYer = true; static Nokta etkN; static string etkS;
        static Etk EtkYap(Tus t, Color32 zemin, Color32 renk, Color32 kapZ, Color32 kapY) { var p = Panel(gEtk.transform, zemin, 10, "Etk" + t); var e = new Etk { t = t, r = p.rectTransform, g = p.gameObject.AddComponent<CanvasGroup>() }; e.kap = Panel(e.r, kapZ, 6, "Tus").rectTransform; e.tus = Tek(e.kap, 15, kapY, kalin, TextAnchor.MiddleCenter); Doldur(e.tus.rectTransform); e.ik = Simge(e.r, "", 22, renk); e.yazi = Tek(e.r, 17, renk, kalin, TextAnchor.MiddleLeft); Basilsin(p, () => Girdi.Ver(t)); p.gameObject.SetActive(false); return e; }
        static void EtkYaz(Etk e, string y, string ik, float dt)
        {
            bool ac = !string.IsNullOrEmpty(y); if (ac) { string k = Girdi.TusAd(e.t); if (y != e.y || ik != e.i || k != e.k) { e.y = y; e.i = ik; e.k = k; e.yazi.text = y; e.tus.text = k; e.ik.text = ik ?? ""; bool m = string.IsNullOrEmpty(k); e.kap.gameObject.SetActive(!m); e.ik.gameObject.SetActive(m); Daralt(e.yazi, alan.x - 110, 17, 14); float w = YaziEn(e.yazi), x = m ? 49 : 0; if (m) Yer(e.ik.rectTransform, 0, .5f, 16, 0, 24, 24); else { float q = Mathf.Max(28, YaziEn(e.tus) + 14); Yer(e.kap, 0, .5f, 9, 0, q, 28); x = 19 + q; } Yer(e.yazi.rectTransform, 0, .5f, x, 0, w, 26); e.en = x + w + (m ? 19 : 16); e.r.sizeDelta = new Vector2(e.en, m ? 54 : 46); etkYer = true; } }
            if (ac != e.ac) { e.ac = ac; etkYer = true; } e.v = Mathf.MoveTowards(e.v, ac ? 1 : 0, dt / .12f); bool g = e.v > 0; if (e.r.gameObject.activeSelf != g) e.r.gameObject.SetActive(g); if (e.g.alpha != e.v) e.g.alpha = e.v; if (e.g.blocksRaycasts != ac) e.g.blocksRaycasts = ac;
        }
        static void EtkAdim(float dt, bool tam)
        {
            var n = tam ? Kisiler.etkin : null; if (n != etkN || (n != null && (G.kare & 15) == 0)) { etkN = n; etkS = n?.yazi(); } EtkYaz(etk, etkS, n != null && n.kisi != null ? Ikon.sohbet : n != null ? Ikon.el : etk.i, dt); bool satas = tam && !Girdi.mobil && Oyuncu.sirt == null && !Oyuncu.MotorYakin && Kavga.Yakin; bin.t = satas ? Tus.Tokat : Tus.Bin; EtkYaz(bin, tam && Oyuncu.sirt != null ? "İn" : tam && Oyuncu.MotorYakin ? Motor.T.bin : satas ? "Sataş" : null, satas ? Ikon.yumruk : Motor.T.ik, dt); if (!etkYer) return; etkYer = false;
            float y = altY + (cubVar ? 44 : 0); if (!Girdi.mobil) y = Mathf.Max(y, 76); else y += 4; bool iki = etk.ac && bin.ac, yan = etk.en + bin.en + 8 <= alan.x - 24; float top = etk.en + bin.en + 8; Yer(etk.r, .5f, 0, iki && yan ? Mathf.Round(-(top - etk.en) / 2) : 0, y, etk.en, etk.r.sizeDelta.y); Yer(bin.r, .5f, 0, iki && yan ? Mathf.Round((top - bin.en) / 2) : 0, iki && !yan ? y + etk.r.sizeDelta.y + 8 : y, bin.en, bin.r.sizeDelta.y);
        }

        // ---- Yeni unvan: iki iple yukarıdan düşen, sallanıp duran emaye tabela
        static readonly Queue<int> unvan = new Queue<int>(); static RectTransform tabK, tabP; static readonly RectTransform[] ip = new RectTransform[2]; static Text tU1, tU2, tU3; static float tabSn = -1, tabY, tabV, tabA, tabAV, tabBoy; const float IP = 260;
        static void TabelaKur() { var g = Katman("Unvan", false); g.blocksRaycasts = false; tabK = Kutu(g.transform, "Tabela"); for (int i = 0; i < 2; i++) ip[i] = Panel(tabK, H(0xd9c79d), 0, "Ip").rectTransform; tabP = Panel(tabK, PET, 12, "Levha").rectTransform; Cerceve(tabP, KREM, 8, -6); tU1 = Tek(tabP, 15, KREM, kalin, TextAnchor.MiddleCenter); tU1.text = "Yeni unvan"; tU2 = Tek(tabP, 30, SARI, baslik, TextAnchor.MiddleCenter); tU3 = Metin(tabP, "", 15, KREM, null, TextAnchor.UpperCenter); tabK.gameObject.SetActive(false); }
        static void TabelaOlc() { if (tabK == null) return; float w = Mathf.Min(360, alan.x - 44), y = 60; Daralt(tU2, w - 44, 30, 20); Yer(tU1.rectTransform, .5f, 1, 0, -17, w, 18); Yer(tU2.rectTransform, .5f, 1, 0, -36, w, 38); y = 78; float h = tU3.text.Length > 0 ? YaziBoy(tU3, w - 48) : 0; Yer(tU3.rectTransform, .5f, 1, 0, -y, w - 48, h); y += h + 18; tabBoy = y; Yer(tabP, .5f, 0, 0, 0, w, y); Yer(tabK, .5f, 1, 0, 0, w, IP + y); for (int i = 0; i < 2; i++) Yer(ip[i], .5f, 1, (i * 2 - 1) * (w / 2 - 34), 0, 3, IP + 8); }
        static void TabelaAdim(float dt)
        {
            if (tabSn < 0) { if (Konusma.acik || Kamera.sahnede || Telefon.acik || G.UiAcik) return; int r = unvan.Dequeue(); tU2.text = G.RUTBE[r].ad; tU3.text = G.RUTBE[r].soz; TabelaOlc(); tabSn = 0; tabY = tabBoy + 90; tabV = -500; tabA = 6; tabAV = 0; tabK.gameObject.SetActive(true); Ses.Cal("unvan"); Kopru.Titret(60); }
            tabSn += dt; if (tabSn < 4.6f && Konusma.acik) tabSn = 4.6f; if (tabSn < 4.6f) { tabV += (-tabY * 130 - tabV * 10) * dt; tabY += tabV * dt; } else { tabV += 2400 * dt; tabY += tabV * dt; if (tabY > tabBoy + 120) { tabSn = -1; tabK.gameObject.SetActive(false); return; } } tabAV += (-tabA * 46 - tabAV * 2.4f) * dt; tabA += tabAV * dt;
            tabK.anchoredPosition = new Vector2(0, IP - (dikey ? solBoy + 10 : kisa ? 20 : 72) + tabY); tabK.localRotation = Quaternion.Euler(0, 0, tabA);
        }

        // ---- Deneme komutları ve değerleri (oyuncuya görünmez)
        static GorevYazi? den; static float denT, denCubT, denTek, denTekT, denDrT; static (string ad, float oran, Color32 renk)? denCub; static Nokta denN;
        static string Kalani(string[] a, int i) => string.Join(" ", a, i, a.Length - i);
        static void TestKur()
        {
            Test.Deger("hud", () => aTam); Test.Deger("hudpara", () => aPara); Test.Deger("gpara", () => paraS); Test.Deger("mesajsay", () => MesajSay); Test.Deger("mesajtutar", () => MesajTutar); Test.Deger("pencere", () => pencereler.Count); Test.Deger("gorevkutu", () => gorevVar && gV > 0 ? 1 : 0); Test.Deger("numarasira", () => sira.Count + (numT >= 0 ? 1 : 0)); Test.Deger("tabela", () => tabSn >= 0 ? 1 : 0); Test.Deger("etkdugme", () => etk.ac ? 1 : 0); Test.Deger("bindugme", () => bin.ac ? 1 : 0); Test.Deger("secili", () => SeciliSira); Test.Deger("taksitdurum", () => taksitD); Test.Deger("boyutx", () => boyut.x); Test.Deger("boyuty", () => boyut.y);
            Test.Ekle("kazan", a => G.Para(int.Parse(a[1]), a.Length > 2 ? Kalani(a, 2) : null)); Test.Ekle("mesaj", a => KisaMesaj(Kalani(a, 1))); Test.Ekle("bildir", a => { var q = Kalani(a, 1).Split('|'); G.Bildir(q[0], q.Length > 1 ? q[1] : "", Ikon.zil); }); Test.Ekle("numarayaz", a => { var q = Kalani(a, 1).Split('|'); NumaraYaz(q[0], q[1]); }); Test.Ekle("unvan", a => Olay.Yay("rutbe", int.Parse(a[1])));
            Test.Ekle("gorevyaz", a => { var q = Kalani(a, 2).Split('|'); den = new GorevYazi { sayac = q[0] == "" ? null : q[0], b = q[1], a = q.Length > 2 ? q[2] : null }; denT = Test.F(a[1]); });   // gorevyaz 5 01:12|Çayı yetiştir|Tombik Kafe
            Test.Ekle("cubukyaz", a => { denCubT = Test.F(a[1]); denCub = (a[2], Test.F(a[3]), YES); }); Test.Ekle("tekersahte", a => { denTek = Test.F(a[1]); denTekT = Test.F(a[2]); }); Test.Ekle("driftsahte", a => denDrT = Test.F(a[1]));
            Test.Ekle("borcdurum", a => { var b = G.k.borc; b.vade = int.Parse(a[1]); b.ceza = int.Parse(a[2]); b.odenen = a.Length > 3 ? int.Parse(a[3]) : b.odenen; b.cekildi = a.Length > 4 && a[4] == "1"; });   // borcdurum vade ceza [ödenen] [çekildi]
            Test.Ekle("etknokta", a => { if (denN == null) { denN = new Nokta { r = 2.5f, fn = () => KisaMesaj("Kullanıldı") }; Kisiler.NoktaEkle(denN); } denN.x = Oyuncu.x; denN.z = Oyuncu.z; string y = Kalani(a, 1); denN.yazi = () => y; }); Test.Ekle("etksil", a => { if (denN != null) denN.yazi = () => null; });
            Test.Ekle("pencereac", a => { int al = 0; string t = a.Length > 1 ? a[1] : "liste"; ListePenceresi(t == "uzun" ? "Veresiye Bakkaliyesi" : "Tombik Kafe", w => { var l = new List<Satir> { new Satir { ikon = Ikon.ye, ad = "Kaşarlı tost", alt = "Tokluk +34. Kaşarı bol, muhabbeti daha bol.", f = "45 TL", dugme = "Al", kapali = G.k.para < 45, fn = () => { al++; G.Para(-45, "kaşarlı tost"); } }, new Satir { ikon = Ikon.cay, ad = "Çay", alt = "Su +10, uyku +4", f = "10 TL", dugme = "Al", fn = () => G.Para(-10, "çay") }, new Satir { ikon = Ikon.bardak, ad = "Limonata", alt = "Su +30", f = "25 TL", dugme = "Al", fn = () => G.Para(-25, "limonata") }, new Satir { ikon = Ikon.hediye, ad = "Gümüş kaplama fincan takımı", alt = "Altı kişilik. Beşincisi kırık, altıncısı hiç gelmedi.", f = "1.450 TL", dugme = "Satın al", kapali = true } }; if (t == "uzun") for (int i = 1; i < 10; i++) l.Add(new Satir { ikon = Ikon.paket, ad = "Koli " + i, alt = "Ne olduğu yazmıyor", f = i * 15 + " TL", dugme = "Al", fn = () => G.Para(-15, "koli") }); return l; }, "Afiyet olsun, veresiye yok."); });
            Test.Ekle("pencerekapat", a => { if (pencereler.Count > 0) pencereler[pencereler.Count - 1].Kapat(); }); Test.Ekle("gez", a => Gez(int.Parse(a[1]), int.Parse(a[2]))); Test.Ekle("perde", a => Oyun.Baslat(Perde("Gün bitti", Kalani(a, 1), 1.2f))); Test.Ekle("boyut", a => Screen.SetResolution(int.Parse(a[1]), int.Parse(a[2]), false));
        }
    }
}
