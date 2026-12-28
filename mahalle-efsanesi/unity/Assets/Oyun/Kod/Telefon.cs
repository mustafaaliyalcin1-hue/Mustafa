using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;
using static Mahalle.Arayuz;

namespace Mahalle
{
    /// Telefon: Harita, Defter (borç, işler, mahalle meseleleri), Para, Bildirimler, Rehber, Ayarlar. Açıkken dünya durur (G.duraklat).
    public static class Telefon
    {
        public static readonly List<Func<Satir>> isler = new List<Func<Satir>>(), meseleler = new List<Func<Satir>>(), rehber = new List<Func<Satir>>();   // null dönen satır gizlenir
        public static bool acik; public static string uyg;   // uyg: açık uygulama, null ana ekran
        static readonly (string id, string ad, string ik, int renk)[] UYG = { ("harita", "Harita", Ikon.harita, 0x2b6b44), ("defter", "Defter", Ikon.defter, 0x8a4b1e), ("para", "Para", Ikon.cuzdan, 0x957000), ("bildirim", "Bildirimler", Ikon.zil, 0xa3281e), ("rehber", "Rehber", Ikon.kisi, 0x1f6f86), ("ayar", "Ayarlar", Ikon.ayar, 0x4d5560), ("garaj", "Garaj", Ikon.garaj, 0x5a3f86), ("eglence", "Eğlence", Ikon.eglence, 0xb0466f) };
        static RectTransform kok, cihaz, ekran, sayfa, icerik, cerceve; static CanvasGroup kokG, sayfaG; static Image durumZemin, altZemin, perde; static ScrollRect kaydirak; static Sprite cerceveS; static Vector2 hedefBoy; static float acT, gecT; static int gecYon, satirSay; static bool dolu, genis, dogrudan, kapaniyor;
        const float DURUM = 30, BASLIK = 50;

        public static void Kur()
        {
            Olay.Dinle("oyunBasladi", () => { acik = kapaniyor = false; uyg = null; kok = null; }); boyutDegisti += () => { if (acik) { Insa(); Ekran(uyg, 0); acT = 1; Canlandir(0); } }; Olay.Dinle("ziyaret", o => { if (o is string id) G.IsaretKoy("tanis-" + id); });
            Test.Deger("telAcik", () => acik ? 1 : 0); Test.Deger("telUyg", () => uyg == null ? 0 : 1 + Array.FindIndex(UYG, u => u.id == uyg)); Test.Deger("telSatir", () => satirSay);
            Test.Ekle("telefon", a => { string s = a.Length > 2 ? string.Join(" ", a, 2, a.Length - 2) : null; switch (a[1]) { case "ac": Ac(s); break; case "kapat": Kapat(); break; case "geri": Geri(); break; case "bas": DenemeBas(s); break; case "ornek": Ornek(); break; case "ekran": DenemeEkran(Test.F(a[2]), Test.F(a[3])); break; case "is": if (s == "yok") Isler.Iptal(null); else Isler.Baslat(s); break; case "in": if (kaydirak) kaydirak.verticalNormalizedPosition = 1 - Test.F(s); break; default: BuyukHarita.Deneme(a[1], s); break; } });   // telefon ac [uyg] · kapat · geri · bas <düğme yazısı> · is <ad|yok> · in 1 · sec <yer> · dokun x z · yakin k · kay dx dy
        }
        static readonly List<RaycastResult> vuran = new List<RaycastResult>();
        static PointerEventData Isinla(Vector2 p) { var e = new PointerEventData(EventSystem.current) { position = p, button = PointerEventData.InputButton.Left }; vuran.Clear(); EventSystem.current.RaycastAll(e, vuran); return e; }
        /// Yazısı s içeren düğmeye basar; ekranda üstü örtülüyse sınama kalır.
        static void DenemeBas(string s)
        {
            if (kok != null) foreach (var b in cihaz.GetComponentsInChildren<Button>()) foreach (var t in b.GetComponentsInChildren<Text>()) if (t.text.Contains(s))
                        {
                            var r = (RectTransform)b.transform; Isinla(r.TransformPoint(r.rect.center)); if (vuran.Count > 0 && ExecuteEvents.GetEventHandler<IPointerClickHandler>(vuran[0].gameObject) != b.gameObject) Debug.LogError("[test] KALDI düğme örtülü: " + s + " üstünde " + vuran[0].gameObject.name);
                            if (b.interactable) b.onClick.Invoke(); else Debug.Log("[telefon] kapalı düğme: " + s); return;
                        }
            Debug.LogError("[test] KALDI telefonda düğme yok: " + s);
        }
        /// Ekranın (0..1) bir yerine gerçek dokunuş gibi basar.
        static void DenemeEkran(float x, float y) { var e = Isinla(new Vector2(Screen.width * x, Screen.height * y)); if (vuran.Count == 0) return; e.pointerCurrentRaycast = e.pointerPressRaycast = vuran[0]; Debug.Log("[telefon] dokunuldu: " + vuran[0].gameObject.name + " → " + ExecuteEvents.ExecuteHierarchy(vuran[0].gameObject, e, ExecuteEvents.pointerClickHandler)?.name); }
        static void Ornek() { var d = G.k.borc; d.odenen = 2; d.vade = 7; int g = G.k.gun; G.k.gun = 5; G.Para(1650, "Taksi vardiyası"); G.Para(-1600, "2. taksit"); G.k.gun = 6; G.Para(420, "Raf dizme"); G.Para(-85, "Dürüm ve ayran"); G.Para(260, "Çay servisi"); G.Para(-40, "Benzin"); G.Bildir("Kumbara Kadir", "Yarın taksit günü. Ben hatırladım, sen de hatırla.", Ikon.para); G.Bildir("Hayri Usta", "Dünkü yolcu beş yıldız verdi, altıncıyı arıyormuş.", Ikon.motor); }

        /// uygulama: null ana ekran, ya da harita defter para bildirim rehber ayar
        public static void Ac(string uygulama = null)
        {
            if (acik) { Ekran(uygulama, 1); return; } if (!G.basladi || G.mesgul > 0 || G.kilit || Acilis.acik) return;
            acik = true; kapaniyor = false; G.duraklat++; Girdi.FareBirak(); Ses.Cal("sec"); dogrudan = uygulama != null; acT = 0; Insa(); Ekran(uygulama, 0); Canlandir(0);
        }
        public static void Kapat() { if (!acik) return; acik = false; kapaniyor = true; G.duraklat = Mathf.Max(0, G.duraklat - 1); Ses.Cal("geri"); if (kokG != null) kokG.blocksRaycasts = false; }
        static void Geri() { if (uyg == null || dogrudan) Kapat(); else { Ses.Cal("geri"); Ekran(null, -1); } }
        /// Yol tarifi verir ve telefonu kapatır. İş sürüyorsa nedenini söyler, false döner.
        public static bool YolTarifi(float x, float z, string ad) { if (IsEngeli() is string n) { KisaMesaj(n, 2); Ses.Cal("kotu", .6f); return false; } Hedef.Koy(x, z, ad, true); return true; }
        /// Süren iş yüzünden hedef değiştirilemiyorsa nedeni, yoksa null.
        public static string IsEngeli() { if (G.isAdi == null) return null; string a = G.isAdi; return (a == "raf" ? "Raf dizme" : a == "cay" ? "Çay servisi" : a == "taksi" ? "Taksi vardiyası" : a == "yaris" ? "Yarış" : a == "kavga" ? "Kavga" : a == "bulusma" ? "Buluşma" : Oyuncak.suren != null ? Oyuncak.suren.ad : "İş") + " sürüyor. Önce onu bitir."; }

        public static void Adim(float dt)
        {
            if (acik) { if (pencereler.Count == 0) { if (Girdi.Bas(Tus.Tel)) Kapat(); else if (Girdi.Bas(Tus.Harita)) { if (uyg == "harita") Kapat(); else Ekran("harita", 1); } else if (Girdi.Bas(Tus.Geri)) Geri(); } }
            else if (G.OyuncuOzgur && !Acilis.acik) { if (Girdi.Bas(Tus.Tel)) Ac(); else if (Girdi.Bas(Tus.Harita)) Ac("harita"); }
            if (kok != null) Canlandir(dt);
        }
        static void Canlandir(float dt)
        {
            if (kapaniyor) { acT -= dt / .17f; if (acT <= 0) { UnityEngine.Object.Destroy(kok.gameObject); kok = null; kapaniyor = false; return; } } else acT = Mathf.Min(1, acT + dt / .26f); float e = 1 - (1 - acT) * (1 - acT) * (1 - acT); kokG.alpha = dolu ? 1 : Mathf.Min(1, acT * 3);
            cihaz.sizeDelta = Vector2.Lerp(cihaz.sizeDelta, hedefBoy, 1 - Mathf.Exp(-dt * 16)); if ((cihaz.sizeDelta - hedefBoy).sqrMagnitude < 1) cihaz.sizeDelta = hedefBoy; cihaz.anchoredPosition = new Vector2(0, -(1 - e) * (boyut.y + 40) * .5f - (1 - e) * hedefBoy.y * .5f);
            if (gecT < 1) { gecT = Mathf.Min(1, gecT + dt / .17f); float g = (1 - gecT) * (1 - gecT); sayfaG.alpha = 1 - g; sayfa.anchoredPosition = new Vector2(gecYon * 34 * g, 0); } if (uyg == "harita") BuyukHarita.Adim(dt);
        }

        // ---- Cihaz
        static Vector2 CihazBoy(string u) { if (dolu) return ((RectTransform)ekranKok).rect.size; if (genis) return new Vector2(Mathf.Min(840, boyut.x - 20), boyut.y - 12); return u == "harita" && boyut.x > 700 ? new Vector2(Mathf.Min(1060, boyut.x - 48), Mathf.Min(680, boyut.y - 36)) : new Vector2(Mathf.Min(394, boyut.x - 20), Mathf.Min(760, boyut.y - 28)); }
        static Sprite Cerceve()
        {
            if (cerceveS != null) return cerceveS; const int N = 128; const float R1 = 44, KL = 14, R2 = 32; var q = new Color32[N * N]; float D(float x, float y, float ic, float r) { float ax = Mathf.Max(Mathf.Abs(x) - (64 - ic - r), 0), ay = Mathf.Max(Mathf.Abs(y) - (64 - ic - r), 0); return Mathf.Sqrt(ax * ax + ay * ay) - r; }
            for (int y = 0; y < N; y++) for (int x = 0; x < N; x++) { float X = x + .5f - 64, Y = y + .5f - 64, a = Mathf.Min(Mathf.Clamp01(.5f - D(X, Y, 0, R1)), Mathf.Clamp01(.5f + D(X, Y, KL, R2))), k = Mathf.Clamp01(D(X, Y, 2.5f, R1 - 2.5f) + .5f); var c = Color32.Lerp(H(0x14161a), H(0x3a3f47), k); c.a = (byte)(255 * a); q[y * N + x] = c; }
            var t = new Texture2D(N, N, TextureFormat.RGBA32, false) { wrapMode = TextureWrapMode.Clamp }; t.SetPixels32(q); t.Apply(false, true); return cerceveS = Sprite.Create(t, new Rect(0, 0, N, N), new Vector2(.5f, .5f), 100, 0, SpriteMeshType.FullRect, Vector4.one * 56);
        }
        static void Insa()
        {
            if (kok != null) { kok.gameObject.SetActive(false); UnityEngine.Object.Destroy(kok.gameObject); } dolu = dikey && boyut.x < 560; genis = kisa; sayfa = null; kok = Kutu(ekranKok, "Telefon"); Doldur(kok, -240, -240, -240, -240); kokG = kok.gameObject.AddComponent<CanvasGroup>(); var pr = Kutu(kok, "Perde"); Doldur(pr); perde = pr.gameObject.AddComponent<Image>(); perde.color = dolu ? PET : H(0x07151f, .62f); var zb = pr.gameObject.AddComponent<Button>(); zb.transition = Selectable.Transition.None; zb.onClick.AddListener(() => { if (!dolu) Kapat(); });
            cihaz = Kutu(kok, "Cihaz"); cihaz.gameObject.AddComponent<Image>().color = new Color(0, 0, 0, 0); float kl = dolu ? 0 : genis ? 8 : 10; if (dolu) { altZemin = Panel(cihaz, KAGIT, 0, "AltZemin"); Doldur(altZemin.rectTransform, -60, 300, -60, -240); } else foreach (var (y, b) in genis ? new[] { (0f, 0f) } : new[] { (150f, 38f), (82f, 64f) }) if (b > 0) { var d = Panel(cihaz, H(0x24282e), 2, "YanTus"); Yer(d.rectTransform, 1, .5f, 3, y, 6, b); }
            ekran = Kutu(cihaz, "Ekran"); Doldur(ekran, kl, kl, kl, kl); ekran.gameObject.AddComponent<RectMask2D>(); var eg = ekran.gameObject.AddComponent<Image>(); eg.color = KAGIT; DurumCubugu();
            if (!dolu) { cerceve = Kutu(cihaz, "Cerceve"); Doldur(cerceve); var c = cerceve.gameObject.AddComponent<Image>(); c.sprite = Cerceve(); c.type = Image.Type.Sliced; c.pixelsPerUnitMultiplier = 14 / (kl + .6f); c.raycastTarget = false; }
        }
        /// Saat, gün, operatör, çekim ve şarj. Şarj yalnızca süs: sabah 7'de dolu, gece biter.
        static void DurumCubugu()
        {
            durumZemin = Panel(ekran, PET, 0, "Durum"); var r = durumZemin.rectTransform; r.anchorMin = new Vector2(0, 1); r.anchorMax = Vector2.one; r.pivot = new Vector2(.5f, 1); r.offsetMin = new Vector2(0, -DURUM); r.offsetMax = Vector2.zero; float s = G.k.saat, q = ((s + 17) % 24) / 24; int sarj = Mathf.Clamp(Mathf.RoundToInt(100 - q * 118), 3, 100);
            var a = Metin(r, G.SaatYaz(s) + "   " + G.k.gun + ". gün", 15, KREM, kalin, TextAnchor.MiddleLeft); Doldur(a.rectTransform, dolu ? 16 : 24, 2); var sg = Kutu(r, "Sag"); Doldur(sg, 0, 2, dolu ? 14 : 22); Yatay(sg, 6, 0, 0, TextAnchor.MiddleRight); Metin(sg, "Kavaklıcell", 14, KREM, kalin, TextAnchor.MiddleRight);
            var ck = Kutu(sg, "Cekim"); Olcu(ck, 18, 12); for (int i = 0; i < 4; i++) Yer(Panel(ck, i < 3 ? KREM : Sf(KREM, .35f), 1).rectTransform, 0, 0, i * 4.6f, 0, 3.4f, 4 + i * 2.6f); Metin(sg, sarj + "%", 14, KREM, kalin, TextAnchor.MiddleRight);
            var pl = Kutu(sg, "Pil"); Olcu(pl, 25, 12); Yer(Panel(pl, KREM, 3).rectTransform, 0, .5f, 0, 0, 22, 12); Yer(Panel(pl, PET3, 2).rectTransform, 0, .5f, 1.5f, 0, 19, 9); Yer(Panel(pl, sarj < 16 ? H(0xff6a4d) : KREM, 1.5f).rectTransform, 0, .5f, 3, 0, Mathf.Max(2, 16 * sarj / 100f), 6); Yer(Panel(pl, KREM, 1).rectTransform, 0, .5f, 22.6f, 0, 2, 5);
            if (!dolu && !genis) { var km = Kutu(r, "Kamera").gameObject.AddComponent<Image>(); km.sprite = Daire(); km.color = H(0x0b0d10); km.raycastTarget = false; Yer(km.rectTransform, .5f, .5f, 0, -1, 11, 11); }
        }
        static RectTransform IkonDugme(Transform ust, string ik, Action fn, Color32 renk, int boy = 22) { var b = Dugme(ust, null, fn, Dt.Bos, ik, null, boy); b.GetComponentInChildren<Text>().color = renk; return (RectTransform)b.transform; }

        /// Uygulamayı açar (null: ana ekran). yon: 1 ileri, –1 geri, 0 geçişsiz.
        static void Ekran(string u, int yon)
        {
            uyg = u; satirSay = 0; kaydirak = null; if (sayfa != null) { sayfa.gameObject.SetActive(false); UnityEngine.Object.Destroy(sayfa.gameObject); } sayfa = Kutu(ekran, "Sayfa"); Doldur(sayfa); sayfa.SetAsFirstSibling(); sayfaG = sayfa.gameObject.AddComponent<CanvasGroup>(); gecYon = yon; gecT = yon == 0 ? 1 : 0; sayfaG.alpha = yon == 0 ? 1 : 0; hedefBoy = CihazBoy(u); if (yon == 0 || dolu || genis) cihaz.sizeDelta = hedefBoy;
            durumZemin.color = u == null ? new Color32(0, 0, 0, 0) : PET; if (dolu) perde.color = u == null ? DuvarKagidi.Ust() : PET; if (altZemin != null) altZemin.color = u == null ? DuvarKagidi.Alt() : KAGIT; if (u == null) { AnaEkran(); return; } int i = Array.FindIndex(UYG, q => q.id == u); if (i < 0) { Debug.LogWarning("[telefon] uygulama yok: " + u); Ekran(null, 0); return; }
            var b = Panel(sayfa, PET, 0, "Baslik").rectTransform; b.anchorMin = new Vector2(0, 1); b.anchorMax = Vector2.one; b.pivot = new Vector2(.5f, 1); b.offsetMin = new Vector2(0, -DURUM - BASLIK); b.offsetMax = Vector2.zero; Yer(IkonDugme(b, Ikon.geri, () => { dogrudan = false; Geri(); }, KREM, 24), 0, 0, 4, 2, 46, 46); Yer(IkonDugme(b, Ikon.kapat, Kapat, KREM), 1, 0, -6, 2, 46, 46); var ad = Metin(b, UYG[i].ad, 20, KREM, baslik, TextAnchor.MiddleLeft); Doldur(ad.rectTransform, 54, DURUM - 2, 56);
            icerik = Kutu(sayfa, "Icerik"); Doldur(icerik, 0, DURUM + BASLIK); switch (u) { case "harita": BuyukHarita.Kur(icerik, genis || !dolu); break; case "defter": Defter(); break; case "para": Para(); break; case "bildirim": Bildirimler(); break; case "rehber": Kisilerim(); break; case "ayar": Ayarlar(); break; case "garaj": Garajim(); break; case "eglence": Eglencem(); break; }
        }
        /// Aynı uygulamayı yerinde yeniden çizer (kaydırma yeri korunur).
        static void Yenile() { if (!acik) return; float y = kaydirak != null ? kaydirak.content.anchoredPosition.y : 0; Ekran(uyg, 0); if (kaydirak != null) { LayoutRebuilder.ForceRebuildLayoutImmediate(kaydirak.content); kaydirak.content.anchoredPosition = new Vector2(0, y); } }

        static void AnaEkran()
        {
            var dz = Kutu(sayfa, "DuvarKagidi"); Doldur(dz); dz.gameObject.AddComponent<CanvasRenderer>(); dz.gameObject.AddComponent<DuvarKagidi>().raycastTarget = false; RectTransform ustB = Kutu(sayfa, "Ozet"), alt = Kutu(sayfa, "Uygulamalar"); if (genis) { ustB.anchorMin = Vector2.zero; ustB.anchorMax = new Vector2(.44f, 1); ustB.offsetMin = new Vector2(20, 8); ustB.offsetMax = new Vector2(0, -DURUM); alt.anchorMin = new Vector2(.44f, 0); alt.anchorMax = Vector2.one; alt.offsetMin = new Vector2(6, 26); alt.offsetMax = new Vector2(-34, -DURUM - 22); } else { ustB.anchorMin = new Vector2(0, 1); ustB.anchorMax = Vector2.one; ustB.pivot = new Vector2(.5f, 1); ustB.offsetMin = new Vector2(20, -DURUM - 250); ustB.offsetMax = new Vector2(-20, -DURUM - 26); alt.anchorMin = Vector2.zero; alt.anchorMax = new Vector2(1, 0); alt.offsetMin = new Vector2(12, dolu ? 44 : 30); alt.offsetMax = new Vector2(-12, dolu ? 268 : 248); }
            Dikey(ustB, 2, 0, 0, genis ? TextAnchor.MiddleCenter : TextAnchor.UpperCenter); Golge(Metin(ustB, G.SaatYaz(G.k.saat), 58, KREM, baslik, TextAnchor.MiddleCenter), 3); Golge(Metin(ustB, G.k.gun + ". gün · Kavaklıdere", 17, KREM, kalin, TextAnchor.MiddleCenter), 1); Olcu(Kutu(ustB, "Ara"), -1, 12);
            int r = G.Rutbe(G.k.itibar); bool son = r + 1 >= G.RUTBE.Length; Golge(Metin(ustB, G.RUTBE[r].ad, 19, KREM, baslik, TextAnchor.MiddleCenter), 1); var cs = Kutu(ustB, "Cubuk"); Olcu(cs, -1, 14); var c0 = Panel(cs, H(0x07151f, .55f), 4).rectTransform; Yer(c0, .5f, .5f, 0, 0, 190, 8); var c1 = Panel(c0, KREM, 4).rectTransform; Yer(c1, 0, .5f, 0, 0, Mathf.Max(8, 190 * (son ? 1 : Mathf.InverseLerp(G.RUTBE[r].puan, G.RUTBE[r + 1].puan, G.k.itibar))), 8);
            Golge(Metin(ustB, son ? "Mahalle artık senden sorulur." : (G.RUTBE[r + 1].puan - G.k.itibar) + " itibar sonra: " + G.RUTBE[r + 1].ad, 15, KREM, null, TextAnchor.MiddleCenter), 1);
            if (Hedef.var) { Olcu(Kutu(ustB, "Ara"), -1, 8); var hs = Kutu(ustB, "HedefSira"); Yatay(hs, 0, 0, 0, TextAnchor.MiddleCenter); var hp = Panel(hs, H(0x07151f, .62f), 12, "Hedef"); Yatay(hp.rectTransform, 8, 14, 4); Olcu(Simge(hp.transform, Ikon.hedef, 18, H(0xff8a5c)), 18, 18); var ht = Metin(hp.transform, Hedef.ad + " · " + MiniHarita.Metre(Hedef.uzaklik), 15, KREM, kalin, TextAnchor.MiddleLeft); ht.horizontalOverflow = HorizontalWrapMode.Overflow; Olcu(ht, -1, 34); if (G.isAdi == null) { hp.GetComponent<HorizontalLayoutGroup>().padding.right = 0; Olcu(IkonDugme(hp.transform, Ikon.kapat, () => { Hedef.Sil(); Yenile(); }, KREM, 16), 44, 44); } }
            int yeni = MiniHarita.Okunmamis(); for (int i = 0; i < UYG.Length; i++)
            {
                var u = UYG[i]; var h = Kutu(alt, u.ad); float sx = i < 4 ? i / 4f : (i - 4) / 4f; h.anchorMin = new Vector2(sx, i < 4 ? .5f : 0); h.anchorMax = new Vector2(sx + .25f, i < 4 ? 1 : .5f); h.offsetMin = h.offsetMax = Vector2.zero; var hit = h.gameObject.AddComponent<Image>(); hit.color = new Color(0, 0, 0, 0); var k = Panel(h, H(u.renk), 17, "Simge"); Yer(k.rectTransform, .5f, .5f, 0, 13, 64, 64); Simge(k.transform, u.ik, 30, BEYAZ); var t = Metin(h, u.ad, 15, KREM, kalin, TextAnchor.MiddleCenter); Yer(t.rectTransform, .5f, .5f, 0, -32, 116, 20); Golge(t, 1);
                var b = h.gameObject.AddComponent<Button>(); b.targetGraphic = k; var c = b.colors; c.pressedColor = new Color(.72f, .72f, .72f); c.highlightedColor = new Color(1.12f, 1.12f, 1.12f); c.selectedColor = Color.white; c.fadeDuration = .05f; b.colors = c; b.onClick.AddListener(() => { Ses.Cal("tik"); dogrudan = false; Ekran(u.id, 1); }); string rz = u.id == "bildirim" && yeni > 0 ? (yeni > 9 ? "9+" : yeni.ToString()) : u.id == "defter" && !Borc.Bitti && (Borc.Gecikti || Borc.KalanGun <= 0) ? "!" : null; if (rz != null) { var rk = Panel(k.transform, KIR, 11, "Rozet"); Yer(rk.rectTransform, 1, 1, 8, 8, rz.Length > 1 ? 30 : 23, 23); var rt = Metin(rk.transform, rz, 15, BEYAZ, kalin, TextAnchor.MiddleCenter); Doldur(rt.rectTransform); }
            }
            Yer(IkonDugme(sayfa, Ikon.kapat, Kapat, KREM), 1, 1, -6, -DURUM - 2, 46, 46);
        }

        // ---- Yerleşim yardımcıları
        static RectTransform Sutun(RectTransform ust, float x0, float x1, int yan = 16) { var k = Kaydirak(ust, out var ic, 10, yan, 14); var r = (RectTransform)k.transform; r.anchorMin = new Vector2(x0, 0); r.anchorMax = new Vector2(x1, 1); r.offsetMin = r.offsetMax = Vector2.zero; k.movementType = ScrollRect.MovementType.Elastic; k.elasticity = .08f; k.inertia = true; if (kaydirak == null || x0 > 0) kaydirak = k; return ic; }
        /// Geniş ekranda yan yana iki sütun, dar ekranda alt alta tek sütun.
        static (RectTransform a, RectTransform b) Sutunlar() { if (!genis) { var s = Sutun(icerik, 0, 1); return (s, s); } return (Sutun(icerik, 0, .46f, 18), Sutun(icerik, .46f, 1, 18)); }
        static void Ara(RectTransform ic, string baslik_) { Olcu(Kutu(ic, "Bosluk"), -1, 2); Metin(ic, baslik_, 18, PET, Arayuz.baslik); }
        static List<Satir> Topla(List<Func<Satir>> l) { var r = new List<Satir>(); foreach (var f in l) try { var s = f(); if (s != null) r.Add(s); } catch (Exception e) { Debug.LogException(e); } return r; }
        static void Satirlar(RectTransform ic, List<Satir> l, string bos)
        {
            satirSay += l.Count; var k = Kutu(ic, "Liste"); Dikey(k, 0); if (l.Count == 0) { Metin(k, bos, 16, SOLUK); return; }
            for (int i = 0; i < l.Count; i++)
            {
                var s = l[i]; if (i > 0) Olcu(Panel(k, H(0xd9c79d), 0, "Cizgi"), -1, 1); var r = Kutu(k, "Satir"); Yatay(r, 12, 0, 10); if (s.ikon != null) Olcu(Simge(r, s.ikon, 23, PET), 26, 26); var o = Kutu(r, "Orta"); Dikey(o, 1); Olcu(o, -1, -1, 1); Metin(o, s.ad, 17, MUR, kalin); if (!string.IsNullOrEmpty(s.alt)) Metin(o, s.alt, 15, SOLUK); if (s.f != null) Metin(r, s.f, 17, s.fRenk ?? MUR, kalin, TextAnchor.MiddleRight).horizontalOverflow = HorizontalWrapMode.Overflow;
                if (s.dugme != null) { var b = Dugme(r, s.dugme, () => SatirBas(s), s.kapali ? Dt.Acik : Dt.Normal, null, null, 15); b.GetComponent<HorizontalLayoutGroup>().padding = new RectOffset(12, 12, 6, 6); b.GetComponentInChildren<Text>().horizontalOverflow = HorizontalWrapMode.Overflow; Kapali(b, s.kapali); }
            }
        }
        /// Satırın düğmesi: yol tarifiyse telefon kapanır, değilse liste yenilenir.
        static void SatirBas(Satir s) { s.fn?.Invoke(); if (acik && Hedef.var && Hedef.elle && G.isAdi == null) { Kapat(); KisaMesaj("Yol çizildi: " + Hedef.ad); } else Yenile(); }
        static string Zaman(int g, float s) => (g == G.k.gun ? "Bugün " : g == G.k.gun - 1 ? "Dün " : g + ". gün ") + G.SaatYaz(s);

        // ---- Defter: bakkal defteri gibi çizgili sayfa, taksit kutucukları, işler, meseleler
        static void Defter()
        {
            var (a, b) = Sutunlar(); var d = G.k.borc; bool bitti = Borc.Bitti; var s = Panel(a, H(0xfffaf0), 10, "Sayfa"); var cz = Kutu(s.transform, "Cizgiler"); cz.gameObject.AddComponent<CanvasRenderer>(); cz.gameObject.AddComponent<DefterCizgi>().raycastTarget = false; Doldur(cz); Olcu(cz).ignoreLayout = true; var v = Dikey(s.rectTransform, 5); v.padding = new RectOffset(44, 14, 13, 15);
            Metin(s.transform, "Kumbara Kadir'e kalan", 16, SOLUK, kalin); Metin(s.transform, bitti ? "Borç bitti" : G.Tl((Borc.TAKSIT_N - d.odenen) * Borc.TAKSIT + d.ceza), 32, bitti ? YES : MUR, baslik); var ks = Kutu(s.transform, "Taksitler"); var ky = Yatay(ks, 5); ky.childForceExpandWidth = true; Olcu(ks, -1, 62);
            for (int i = 0; i < Borc.TAKSIT_N; i++)
            {
                bool od = i < d.odenen, sira = i == d.odenen; Color32 ze = od ? H(0xefe6d2) : sira ? H(0xffe7a6) : H(0xfffaf0); var k = Panel(ks, sira ? CAY : H(0x8b7a5e), 7, "Taksit"); Olcu(k, 0, 62, 1); Doldur(Panel(k.transform, ze, 6).rectTransform, 1.6f, 1.6f, 1.6f, 1.6f); var n = Metin(k.transform, (i + 1) + ".", 15, SOLUK, kalin, TextAnchor.UpperCenter); Doldur(n.rectTransform, 0, 8); var t = Metin(k.transform, G.Sayi(Borc.TAKSIT), 16, od ? SOLUK : MUR, kalin, TextAnchor.LowerCenter); Doldur(t.rectTransform, 0, 0, 0, 10); t.horizontalOverflow = HorizontalWrapMode.Overflow; if (!od) continue;
                Yer(Panel(k.transform, SOLUK, 1, "Ustu").rectTransform, .5f, 0, 0, 18, 42, 2); var ka = Kutu(k.transform, "Kase"); Yer(ka, .5f, .5f, 0, 5, 56, 21); ka.localRotation = Quaternion.Euler(0, 0, i % 2 == 0 ? 13 : 8); Doldur(Panel(ka, H(0xb5231f), 4).rectTransform); Doldur(Panel(ka, H(0xf8ece0), 3).rectTransform, 1.6f, 1.6f, 1.6f, 1.6f); var kt = Metin(ka, "ÖDENDİ", 14, H(0xb5231f), kalin, TextAnchor.MiddleCenter); Doldur(kt.rectTransform); kt.horizontalOverflow = HorizontalWrapMode.Overflow;
            }
            int kl = Borc.KalanGun; Metin(s.transform, bitti ? "Senet yırtıldı. Kadir ağladı, sevinçten değil." : d.cekildi ? "Motor kilitli. Gecikeni öde, açılsın." : Borc.Gecikti ? "Taksit gecikti! Vadesi " + d.vade + ". gün saat " + Borc.VADE_SAAT + ":00'di." : (d.odenen + 1) + ". taksit: " + d.vade + ". gün, saat " + Borc.VADE_SAAT + ":00. " + (kl <= 0 ? "Yani bugün." : kl == 1 ? "Yani yarın." : kl + " gün kaldı."), 16, !bitti && (d.cekildi || Borc.Gecikti) ? KIR : MUR, kalin); if (d.ceza > 0 && !bitti) Metin(s.transform, "Gecikme cezası: +" + G.Tl(d.ceza), 16, KIR, kalin);
            if (!bitti) Dugme(a, "Kadir'e yol tarifi", () => Git("kadir"), Dt.Ana, Ikon.pusula, G.Tl(Borc.Odenecek), 16).GetComponentsInChildren<Text>()[2].color = KREM;
            Ara(b, "İşler"); var l = Topla(isler); if (l.Count == 0) { Satir I(string ik, string ad, string alt, string yer) => new Satir { ikon = ik, ad = ad, alt = alt, dugme = "Yol tarifi", fn = () => Git(yer) }; l.Add(I(Ikon.paket, "Raf dizme", "Bakkal Hilmi. Elin hızlıysa cebin dolar.", "bakkal")); l.Add(I(Ikon.cay, "Çay servisi", "Demli Emin. Dökülen bardak senden gider.", "cay")); l.Add(I(Ikon.motor, "Motor taksi", "Hayri Usta, park köşesi. Yolcu düşürmek yok.", "durak")); }
            Satirlar(b, l, ""); Ara(b, "Mahalle meseleleri"); Satirlar(b, Topla(meseleler), "Şimdilik mesele yok. Mahalle rahat duramaz, birazdan çıkar.");
        }
        static void Git(string id) { var y = Rehber.yerler[id]; if (YolTarifi(y.x, y.z, y.ad) && acik) { Kapat(); KisaMesaj("Yol çizildi: " + y.ad); } }

        // ---- Para: cepteki, bugünkü gelir gider, gün gün hareketler
        static void Para()
        {
            var (a, b) = Sutunlar(); int gel = 0, git = 0; foreach (var h in G.k.hesap) if (h.g == G.k.gun) { if (h.n > 0) gel += h.n; else git -= h.n; } var c = Panel(a, PET, 14, "Cep"); Dikey(c.rectTransform, 2, 18, 15); Metin(c.transform, "Cepteki", 16, KREM, kalin); Metin(c.transform, G.Tl(G.k.para), 36, SARI, baslik); Olcu(Kutu(c.transform, "Ara"), -1, 6);
            int en = Mathf.Max(1, Mathf.Max(gel, git)); foreach (var (ad, n, im, renk) in new[] { ("Bugün gelen", gel, "+", H(0x8fd0a4)), ("Bugün giden", git, "–", H(0xf0997f)) }) { var r = Kutu(c.transform, "Gun"); Yatay(r, 8); Olcu(Metin(r, ad, 15, KREM), -1, -1, 1); Metin(r, (n == 0 ? "" : im) + G.Tl(n), 16, renk, kalin, TextAnchor.MiddleRight).horizontalOverflow = HorizontalWrapMode.Overflow; var z = Kutu(c.transform, "Cubuk"); Olcu(z, -1, 7); var z0 = Panel(z, PET3, 3).rectTransform; Doldur(z0); if (n > 0) { var z1 = Panel(z, renk, 3).rectTransform; Doldur(z1); z1.anchorMax = new Vector2(Mathf.Max(.03f, n / (float)en), 1); } }
            if (!Borc.Bitti) { int eks = Borc.Odenecek - G.k.para; Metin(a, eks > 0 ? "Taksit için " + G.Tl(eks) + " daha lazım." : "Sıradaki taksit cebinde. Harcamadan Kadir'e uğra.", 16, SOLUK, kalin); }
            if (G.k.hesap.Count == 0) { Ara(b, "Hareketler"); Metin(b, "Henüz giren çıkan yok. Cüzdan da şaşkın.", 16, SOLUK); } var gun = new List<Satir>(); for (int i = 0; i < G.k.hesap.Count; i++) { var h = G.k.hesap[i]; gun.Add(new Satir { ad = h.neden, alt = G.SaatYaz(h.s), f = (h.n > 0 ? "+" : "–") + G.Tl(Mathf.Abs(h.n)), fRenk = h.n > 0 ? YES : KIR }); if (i + 1 == G.k.hesap.Count || G.k.hesap[i + 1].g != h.g) { Ara(b, h.g == G.k.gun ? "Bugün" : h.g == G.k.gun - 1 ? "Dün" : h.g + ". gün"); Satirlar(b, gun, ""); gun = new List<Satir>(); } }
        }

        // ---- Bildirimler: açılınca okunmuş sayılır
        static void Bildirimler()
        {
            var ic = Sutun(icerik, 0, 1, genis ? 24 : 16); var l = G.k.bildirim; satirSay = l.Count; if (l.Count == 0) { Olcu(Kutu(ic, "Ara"), -1, 40); var z = Simge(ic, Ikon.zil, 40, H(0xb9a57c)); Olcu(z, 44, 50); Metin(ic, "Bildirim yok", 20, PET, baslik, TextAnchor.MiddleCenter); Metin(ic, "Kadir bile yazmamış. Demek ki bir şey biliyor.", 16, SOLUK, null, TextAnchor.MiddleCenter); return; }
            foreach (var b in l) { var p = Panel(ic, b.y ? H(0xfffaf0) : H(0xefe2c2), 12, "Bildirim"); Yatay(p.rectTransform, 12, 14, 11, TextAnchor.UpperLeft); Olcu(Simge(p.transform, b.t ?? Ikon.zil, 23, b.y ? CAY : SOLUK), 26, 26); var o = Kutu(p.transform, "Yazi"); Dikey(o, 2); Olcu(o, -1, -1, 1); Metin(o, b.b, 17, MUR, kalin); if (!string.IsNullOrEmpty(b.m)) Metin(o, b.m, 16, MUR); Metin(o, (b.y ? "Yeni · " : "") + Zaman(b.g, b.s), 14, b.y ? CAY2 : SOLUK, kalin); b.y = false; }
        }

        // ---- Rehber: tanışılan kişiler
        static readonly (string id, string yer, string ik, string tanim)[] KISI = {
            ("kadir", "kadir", Ikon.para, "Tefeci değil, abin. Borcunu senden iyi hatırlar."), ("nuri", "bakkal", Ikon.dukkan, "Bakkalın adı Veresiye, veresiyesi yok."), ("hayri", "durak", Ikon.motor, "Taksi durağının ustası. Kask ondan, dua senden."), ("cemal", "cay", Ikon.cay, "Çaycı. Açık çay isteyenle konuşmaz."), ("sevim", "kafe", Ikon.ye, "Tombik Kafe. Porsiyonu gözüyle değil gönlüyle ölçer."), ("defne", "defne", Ikon.cicek, "Pati Veteriner'in önünde. Kediler sıraya girer."), ("fikret", "fikret", Ikon.makas, "Berber. Saç kısa, hikâye uzun."), ("selami", "selami", Ikon.koltuk, "Spotçu. Eşya ikinci el, pazarlık birinci sınıf."),
            ("dursun", "dursun", Ikon.kus, "Kuşçu. Güvercinle konuşur, cevap da alır."), ("ekrem", "ekrem", Ikon.anahtar, "Egzozcu, sanayide. Sessiz motoru hasta sanır."), ("sakir", "silahci", Ikon.nisan, "Silahçı. Tabancadan roketatara, sorusuz değil ama indirimsiz."), ("duran", "duran", Ikon.davul, "Davulcu, parkta. Halayın başı hep boş, seni bekler."), ("necmi", "galeri", Ikon.araba, "Galerici. Beş çeşit motor, bir tane Tofaş."), ("ramazan", "doner", Ikon.alev, "Dönerci. Döner durursa mahalle durur."), ("naim", "manav", Ikon.dukkan, "Manav. Domatesi sıkanı affetmez."), ("midye", "midye", Ikon.ye, "Sahilde midye tablası. Limon bol, laf daha bol."), ("saban", "zabita", Ikon.kalkan, "Zabıta. Düdüğü yastığının altında."), ("tarik", "tarik", Ikon.uyku, "Baykuşlar'ın başı. Gündüz uyur, gece ahkâm keser."), ("riza", "riza", Ikon.bayrak, "Kırmızı Kasklılar'ın başı. Kaskla yüzer.") };
        public static string Tanim(string yer) { foreach (var k in KISI) if (k.yer == yer) return k.tanim; return yer == "kopek" ? "Sahipsiz ama fikri çok. Salamı reddetmez." : yer == "bilek" ? "Beş rakip, bir masa. Sonuncusu masanın sahibi." : yer == "terzi" ? "Şapka, gözlük, pantolon. Lafı da kendisi diker." : yer == "balik" ? "Olta hazır. Balık da gelir, terlik de." : yer == "ciftlik" ? "Tavuk toplayana para var. Horoza dikkat." : yer == "pullu" ? "Balığını değerine alır. Tazesini de satar, seninkini." : yer == "saha" ? "Beşe beş maç. Krampon şart, yetenek değil." : yer == "lunapark" ? "Dönme dolap, atlıkarınca, gemi. Mideni evde bırak." : yer == "rampa" ? "Motorla uçulan yer. İnişi sana kalmış." : yer == "ev" ? "Geçici krallığın. Kirası az, yokuşu çok." : yer == "cesme" ? "Buz gibi su. Bedava, faizsiz." : yer == "atm" ? "Yastıkbank. Kartın yoksa kodun olsun." : null; }
        public static string YerIkon(string yer) { foreach (var k in KISI) if (k.yer == yer) return k.ik; return yer == "kopek" ? Ikon.pati : yer == "bilek" ? Ikon.bilek : yer == "terzi" ? Ikon.gomlek : yer is "balik" or "pullu" ? Ikon.balik : yer == "ciftlik" ? Ikon.kus : yer == "saha" ? Ikon.top : yer == "lunapark" ? Ikon.donmeDolap : yer == "rampa" ? Ikon.kupa : yer == "ev" ? Ikon.ev : yer == "cesme" ? Ikon.bardak : yer == "atm" ? Ikon.para : Ikon.hedef; }
        static void Kisilerim()
        {
            var ic = Sutun(icerik, 0, 1, genis ? 24 : 16); var l = Topla(rehber); int yok = 0; foreach (var k in KISI) { string ad = Kisiler.Al(k.id)?.ad; if (ad == null || l.Exists(s => s.ad == ad)) continue; if (k.id != "kadir" && !G.Isaret("tanis-" + k.id)) { yok++; continue; } string y = k.yer; l.Add(new Satir { ikon = k.ik, ad = ad, alt = k.tanim, dugme = "Yol tarifi", fn = () => Git(y) }); }
            Satirlar(ic, l, "Rehber boş."); if (yok > 0) { Olcu(Panel(ic, H(0xd9c79d), 0, "Cizgi"), -1, 1); Metin(ic, "Mahallede tanışmadığın " + yok + " kişi daha var. Selam ver, eklensin.", 15, SOLUK); }
        }

        // ---- Garaj: sahip olunan araçlar, istediğini yanına çağırma
        /// Yirmi yenilik: günün işleri, küçük oyunlar, mahalledeki öbür eğlenceler ve rozetler.
        static void Eglencem()
        {
            var (a, b) = Sutunlar(); Metin(a, "Günün işleri", 18, PET, Arayuz.baslik); Satirlar(a, Rozet.Isler_(), ""); Ara(a, "Mahallede"); Satirlar(a, Eglence.Mahalle(), "");
            void Oyunlar(string ad, int i0, int i1) { Ara(b, ad); var l = new List<Satir>(); for (int i = i0; i < i1; i++) l.Add(Eglence.Satir(Eglence.L[i])); Satirlar(b, l, ""); } Oyunlar("Martı Adası ve yeni oyunlar", Eglence.ESKI, Eglence.L.Length); Oyunlar("Oyunlar ve seyyar işler", 0, Eglence.ESKI); Ara(b, "Rozetler " + Rozet.Ozet); Satirlar(b, Rozet.Rozetler(), "");
        }
        static void Garajim()
        {
            var ic = Sutun(icerik, 0, 1, genis ? 24 : 16); var l = new List<Satir>(); for (int i = 0; i < Garaj.TIP.Length; i++)
            {
                int t = i; var q = Garaj.TIP[i]; var m = Garaj.Bul(i); if (m == null) continue; bool alt = m == G.k.motor, zin = i == 0 && G.k.borc.cekildi; var o = Motor.Ozellik(m.hiz, m.fren, m.lastik, i); string yer = zin ? "kilitli, anahtar Kadir'de" : alt ? Oyuncu.mod == Mod.Motor ? "altında" : MiniHarita.Metre(G.Uzak(Motor.x, Motor.z)) + " ötede" : "galeride bekliyor";
                l.Add(new Satir { ikon = q.ik, ad = q.ad + ", " + q.tur.ToLowerInvariant(), alt = Mathf.RoundToInt(o.vmax * 3.6f) + " km/sa · " + yer, dugme = alt && Oyuncu.mod == Mod.Motor ? null : "Yanıma getir", kapali = Garaj.Engel(i) != null, fn = () => { if (Garaj.Getirt(t)) Kapat(); } });
            }
            Satirlar(ic, l, "Garaj boş."); string en = Garaj.Engel(-1); if (en != null) Metin(ic, en, 15, KIR, kalin); int kal = Garaj.TIP.Length - Garaj.Say; if (kal <= 0) { Metin(ic, "Necmi'de satacak araç kalmadı. Galeride çay içiyor.", 15, SOLUK); return; }
            Olcu(Panel(ic, H(0xd9c79d), 0, "Cizgi"), -1, 1); Satirlar(ic, new List<Satir> { new Satir { ikon = Ikon.dukkan, ad = "Necmi'nin galerisi", alt = kal + " araç seni bekliyor. Deneme turu bedava, sanayide.", dugme = "Yol tarifi", fn = () => Git("galeri") } }, "");
        }

        // ---- Ayarlar
        static void SurguSatir(RectTransform ic, string ad, float az, float cok, float d, Func<float, string> yaz, Action<float> fn) { var r = Kutu(ic, ad); Yatay(r, 12); Olcu(Metin(r, ad, 17, MUR, kalin, TextAnchor.MiddleLeft), 92); Text t = null; Surgu(r, 0, az, cok, d, v => { fn(v); G.AyarYaz(); Ses.Duzey(); string s = yaz(v); if (t.text != s) t.text = s; }); t = Metin(r, yaz(d), 16, SOLUK, kalin, TextAnchor.MiddleRight); Olcu(t, 40); }
        static void Secmeli(RectTransform ic, string ad, string[] l, int secili, Action<int> fn) { Metin(ic, ad, 17, MUR, kalin); var r = Kutu(ic, "Secmeli"); Yatay(r, 6).childForceExpandWidth = true; for (int i = 0; i < l.Length; i++) { int q = i; var b = Dugme(r, l[i], () => { fn(q); G.AyarYaz(); Ses.Duzey(); Yenile(); }, i == secili ? Dt.Normal : Dt.Acik, null, null, 15); b.GetComponent<HorizontalLayoutGroup>().padding = new RectOffset(2, 2, 6, 6); b.GetComponentInChildren<Text>().horizontalOverflow = HorizontalWrapMode.Overflow; Olcu(b, 0, 46, 1); } }
        static void Ayarlar()
        {
            var (a, b) = Sutunlar(); string Yuzde(float v) => Mathf.RoundToInt(v * 100) + "%"; SurguSatir(a, "Ses", 0, 1, G.ayar.ses, Yuzde, v => G.ayar.ses = v); SurguSatir(a, "Müzik", 0, 1, G.ayar.muzik, Yuzde, v => G.ayar.muzik = v); SurguSatir(a, "Bakış hızı", .3f, 2.2f, G.ayar.hassas, Yuzde, v => G.ayar.hassas = v);
            Secmeli(a, "Görüntü", new[] { "Hızlı", "Orta", "Güzel", "Otomatik" }, G.ayar.kalite < 0 ? 3 : G.ayar.kalite, i => { G.ayar.kalite = i == 3 ? -1 : i; Kalite.Uygula(); }); Secmeli(a, "Kamera", new[] { "Arkadan", "Kendi gözün" }, G.ayar.kam == 1 ? 1 : 0, i => { G.ayar.kam = i == 1 ? 1 : 3; Olay.Yay("kamera"); }); Olcu(Kutu(b, "Bosluk"), -1, genis ? 0 : 6);
            Button kay = null; kay = Dugme(b, "Oyunu kaydet", () => { bool o = G.Kaydet(); kay.GetComponentsInChildren<Text>()[0].text = o ? Ikon.tamam : Ikon.uyari; kay.GetComponentsInChildren<Text>()[1].text = o ? "Kaydedildi" : "Kaydedilemedi: tarayıcı izin vermiyor"; Ses.Cal(o ? "iyi" : "kotu"); }, Dt.Ana, Ikon.kaydet, null, 17); Dugme(b, "Tam ekran aç/kapa", Kopru.TamEkran, Dt.Acik, Ikon.buyut, null, 16); var yer = Kutu(b, "Bastan"); Dikey(yer, 8);
            void Bastan(bool sor) { for (int i = yer.childCount - 1; i >= 0; i--) { var c = yer.GetChild(i); c.gameObject.SetActive(false); UnityEngine.Object.Destroy(c.gameObject); } if (!sor) { Dugme(yer, "Baştan başla", () => Bastan(true), Dt.Acik, Ikon.cop, null, 16); return; } Metin(yer, "Para, motor, itibar, kuşlar: hepsi silinir. Kadir'in hafızası hariç.", 16, KIR, kalin); Dugme(yer, "Evet, sil ve baştan başla", () => { G.Sil(); Oyun.Basla(true); }, Dt.Kirmizi, Ikon.cop, null, 16); Dugme(yer, "Vazgeç", () => Bastan(false), Dt.Acik, null, null, 16); } Bastan(false);
            Metin(b, Girdi.mobil ? "Solda sürükle: yürü ya da gidonu çevir. Sağda sürükle: etrafa bak." : "WASD yürü/sür · E konuş, kullan · F motora bin/in · Boşluk zıpla, drift · Shift koş, tek teker · H korna · V kamera · J tokat · K kaçın · T telefon · M harita", 15, SOLUK);
        }
    }

    /// Defter sayfasının mavi çizgileri ve kırmızı kenar payı.
    public sealed class DefterCizgi : HaritaKalem { protected override void OnPopulateMesh(VertexHelper v) { v.Clear(); var r = rectTransform.rect; for (float y = r.yMax - 32; y > r.yMin + 8; y -= 26) Dolu(v, r.xMin + 1, y, r.xMax - 1, y + 1, H(0xd3e0e2)); Dolu(v, r.xMin + 31, r.yMin + 1, r.xMin + 32, r.yMax - 1, H(0xe39a92)); Dolu(v, r.xMin + 34, r.yMin + 1, r.xMin + 35, r.yMax - 1, H(0xe39a92)); } }

    /// Ana ekranın duvar kâğıdı: mahallenin tepeleri, evleri; oyun saatine göre renk değiştirir.
    public sealed class DuvarKagidi : HaritaKalem
    {
        static readonly int[][] RENK = { new[] { 0x12283d, 0x17384c, 0x10303f, 0x0b222f }, new[] { 0x9c5b45, 0x6d4448, 0x4d3543, 0x33283a }, new[] { 0x33788c, 0x2d6a66, 0x235650, 0x19423f } }; static int Secim() { float s = G.k.saat; return s < 5.5f || s > 20.6f ? 0 : s < 7.2f || s > 18 ? 1 : 2; } public static Color32 Alt() => H(RENK[Secim()][3]); public static Color32 Ust() => H(RENK[Secim()][0]);
        protected override void OnPopulateMesh(VertexHelper v)
        {
            v.Clear(); var r = rectTransform.rect; int q = Secim(); var c = RENK[q]; Dolu(v, r.xMin, r.yMin, r.xMax, r.yMax, H(c[0])); float w = r.width, h = r.height, sx = r.xMin + w * (q == 0 ? .8f : .2f), sy = r.yMin + h * (q == 1 ? .53f : .6f); Daire(v, sx, sy, Mathf.Min(w, h) * .075f, H(q == 0 ? 0xe8e2cf : 0xf2b91f)); if (q == 0) Daire(v, sx - Mathf.Min(w, h) * .035f, sy + Mathf.Min(w, h) * .02f, Mathf.Min(w, h) * .065f, H(c[0]));
            for (int k = 0; k < 3; k++)
            {
                float T(float t) => r.yMin + h * (new[] { .5f, .42f, .33f }[k] + .045f * Mathf.Sin(t * (5 + k * 2) + k * 2.1f) + .025f * Mathf.Sin(t * 13 + k)); Color32 re = H(c[k + 1]); const int N = 30; if (k < 2) for (int i = 0; i < 9; i++) { float t = (i + .5f + .3f * Mathf.Sin(i * 7.3f + k * 3)) / 9, b = h * (.026f + .012f * Mathf.Abs(Mathf.Sin(i * 3.7f + k))), x = r.xMin + t * w, y = T(t) - b * .5f, e = b * .72f; Color32 ev = Color32.Lerp(re, H(0xfff3d6), .16f); Dolu(v, x - e, y, x + e, y + b * 1.6f, ev); int n = v.currentVertCount; var u = new Vector2(.5f / 8, .5f); Color32 ca = Color32.Lerp(re, H(0xb4553a), .55f); v.AddVert(new Vector3(x - e * 1.25f, y + b * 1.6f), ca, u); v.AddVert(new Vector3(x, y + b * 2.4f), ca, u); v.AddVert(new Vector3(x + e * 1.25f, y + b * 1.6f), ca, u); v.AddTriangle(n, n + 1, n + 2); if (q == 0 ? i % 3 != 1 : q == 1 && i % 2 == 0) Dolu(v, x - e * .45f, y + b * .75f, x + e * .1f, y + b * 1.25f, H(0xf2c14a)); }
                for (int i = 0; i < N; i++) { float a = i / (float)N, b = (i + 1) / (float)N, xa = r.xMin + a * w, xb = r.xMin + b * w; int n = v.currentVertCount; var u = new Vector2(.5f / 8, .5f); v.AddVert(new Vector3(xa, r.yMin), re, u); v.AddVert(new Vector3(xa, T(a)), re, u); v.AddVert(new Vector3(xb, T(b)), re, u); v.AddVert(new Vector3(xb, r.yMin), re, u); v.AddTriangle(n, n + 1, n + 2); v.AddTriangle(n, n + 2, n + 3); Serit(v, xa, T(a), xb, T(b), 2, re); }
            }
        }
    }

    /// Büyük haritada sürükleme, iki parmakla ve tekerlekle yakınlaştırma, dokunma.
    public sealed class HaritaDokun : MonoBehaviour, IPointerDownHandler, IPointerUpHandler, IDragHandler, IScrollHandler, IPointerClickHandler
    {
        int a = -99, b = -99; Vector2 pa, pb; bool cift;
        public void OnPointerDown(PointerEventData e) { if (a == -99) { a = e.pointerId; pa = e.position; cift = false; } else if (b == -99 && e.pointerId != a) { b = e.pointerId; pb = e.position; cift = true; } BuyukHarita.Tut(); }
        public void OnPointerUp(PointerEventData e) { if (e.pointerId == b) b = -99; else if (e.pointerId == a) { a = b; pa = pb; b = -99; } }
        public void OnDrag(PointerEventData e)
        {
            float o = Arayuz.olcek; if (b == -99) { if (e.pointerId == a) { BuyukHarita.Kay((e.position - pa) / o); pa = e.position; } return; } Vector2 m = (pa + pb) / 2; float u = Vector2.Distance(pa, pb); if (e.pointerId == a) pa = e.position; else if (e.pointerId == b) pb = e.position; BuyukHarita.Kay(((pa + pb) / 2 - m) / o); BuyukHarita.Yakinlas(Vector2.Distance(pa, pb) / Mathf.Max(20, u), Yerel((pa + pb) / 2));
        }
        public void OnScroll(PointerEventData e) { if (e.scrollDelta.y != 0) BuyukHarita.Yakinlas(e.scrollDelta.y > 0 ? 1.2f : 1 / 1.2f, Yerel(e.position)); }
        public void OnPointerClick(PointerEventData e) { if (!e.dragging && !cift) BuyukHarita.Dokun(Yerel(e.position)); }
        Vector2 Yerel(Vector2 p) { RectTransformUtility.ScreenPointToLocalPointInRectangle((RectTransform)transform, p, null, out var l); return l; }
    }
    /// Planın tamamı, ağ olarak (birim: metre): her yakınlıkta keskin.
    public sealed class PlanAg : HaritaKalem { protected override void OnPopulateMesh(VertexHelper v) { v.Clear(); foreach (var s in Plan.l) if (s.t == 0) Dolu(v, s.a, s.b, s.c, s.d, s.r); else if (s.t == 1) Daire(v, s.a, s.b, s.c, s.r); else Serit(v, s.a, s.b, s.c, s.d, s.w, s.r); } }
    /// Büyük haritanın üstündeki rota, işaret yuvarlakları, motor, rakipler ve oyuncu oku.
    public sealed class BuyukUst : HaritaKalem { protected override void OnPopulateMesh(VertexHelper v) { v.Clear(); BuyukHarita.Ciz(v); } }

    /// Telefondaki büyük harita: yerler ve kişiler simge + ad; dokununca "Yol tarifi al".
    public static class BuyukHarita
    {
        sealed class Nk { public string id, ad, alt, ik; public float x, z, px, pz, en; public int onem; public bool pin, yazi, gecici; public RectTransform r; public Text t, y; }
        sealed class Yz { public RectTransform r; public Text t; public float x, z, az, en; public bool dik, acik; }
        static readonly (string id, int onem)[] YERLER = { ("ev", 0), ("kadir", 0), ("bakkal", 0), ("durak", 0), ("ekrem", 0), ("galeri", 1), ("silahci", 0), ("saha", 1), ("lunapark", 1), ("bilek", 1), ("balik", 1), ("terzi", 1), ("ciftlik", 1), ("kopek", 2), ("pullu", 2), ("rampa", 2), ("duran", 2), ("atm", 2), ("cay", 1), ("kafe", 1), ("tarik", 1), ("riza", 1), ("zabita", 1), ("defne", 1), ("midye", 2), ("doner", 2), ("dursun", 2), ("selami", 2), ("fikret", 2), ("manav", 2), ("cesme", 2) };
        static readonly (string ad, float x, float z, string ik)[] EK = { ("Şifa Eczanesi", -25, 14, Ikon.arti), ("Hamur Akşam Fırını", 81, 6, Ikon.ye), ("Kırtasiye Silgi", -12.4f, 14, Ikon.defter), ("Çatlak Emlak", 106, 6, Ikon.ev) };
        static readonly (string ad, float x, float z, float az)[] SEMT = { ("Kavaklı Park", 28, 27, 1.2f), ("Çiftlik", 330, -66, 1), ("Liman", 285, 96, 0), ("Sanayi", 148, -20, 0), ("Depolar", 180, 82, 0), ("Boş Arsa", 209, 25, 1), ("Cami", 97, 28, 1), ("İskele", 44, 152, 0), ("Kavaklıdere Sahili", -40, 128, .9f), ("Deniz", 110, 190, 0), ("Martı Adası", 211, 238, 0), ("Ada Meydanı", 148, 262, 1), ("Ada Spor Alanı", 272, 262, 1), ("Zeytinlik", 148, 328, 1), ("Ada Köyü", 209, 328, 1), ("Üzüm Bağı", 272, 328, 1), ("Martı Tepesi", 211, 392, 0), ("Bostan", 144, 378, 1), ("Balon Alanı", 282, 396, 1), ("Lunapark", 335, 86, 1.2f), ("Ada İskelesi", 78, 284, 1) };
        static RectTransform gor, dunya, kart, tuslar; static PlanAg plan; static BuyukUst ust; static readonly List<Nk> yer = new List<Nk>(); static readonly List<Yz> yazi = new List<Yz>(); static readonly List<Rect> alan = new List<Rect>(); static Nk secili; static bool degisti, gidiyor, tutuldu, ilk; static float mx, mz, k = 1.8f, hx, hz, hk, gT; static Vector2 hiz, boy;
        static float EnAz => Mathf.Min(gor.rect.width / 700, gor.rect.height / 660);
        static Vector2 E(Vector2 d) => new Vector2((d.x - mx) * k, (d.y - mz) * k); static readonly Func<Vector2, Vector2> EF = E;

        public static void Kur(RectTransform icerik, bool yanKart)
        {
            yer.Clear(); yazi.Clear(); secili = null; hiz = default; gidiyor = false; ilk = true; gor = Kutu(icerik, "Harita"); Doldur(gor); gor.gameObject.AddComponent<RectMask2D>(); gor.gameObject.AddComponent<Image>().color = H(0xdcdfb8); gor.gameObject.AddComponent<HaritaDokun>(); T Ek<T>(string ad) where T : MaskableGraphic { var r = Kutu(gor, ad); r.gameObject.AddComponent<CanvasRenderer>(); var g = r.gameObject.AddComponent<T>(); g.raycastTarget = false; return g; }
            plan = Ek<PlanAg>("Plan"); dunya = plan.rectTransform; dunya.sizeDelta = new Vector2(2600, 2600); foreach (var q in Harita.Kenarlar) if (q.yatay ? q.i == 1 || q.i == 3 || (q.i == 5 && q.j != 2) : q.j == 1 || q.j == 3 || q.j == 5 || q.j == 6 && (q.i == 4 || q.i == 7)) YaziEkle(q.yatay && q.j == 3 && q.i > 3 ? "Sanayi Çarşısı" : Harita.SokakAdi(q), (q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2, 1.5f, !q.yatay, H(0x6f5f45)); foreach (var s in SEMT) YaziEkle(s.ad, s.x, s.z, s.az, false, s.z > 126 && s.z < 240 ? H(0x2c6573) : H(0x4b5a35)); ust = Ek<BuyukUst>("Ust"); ust.rectTransform.sizeDelta = new Vector2(4000, 4000);
            foreach (var y in YERLER) if (Rehber.yerler.TryGetValue(y.id, out var q)) Ekle(y.id, q.ad, Telefon.Tanim(y.id), Telefon.YerIkon(y.id), q.x, q.z, y.onem); foreach (var e in EK) Ekle(null, e.ad, null, e.ik, e.x, e.z, 3);
            Hizlilar(icerik); tuslar = Kutu(icerik, "Tuslar"); Yer(tuslar, 1, .5f, -10, 14, 46, 150); int n = 0; foreach (var (ik, fn) in new (string, Action)[] { (Ikon.arti, () => Git(mx, mz, k * 1.6f)), (null, () => Git(mx, mz, k / 1.6f)), (Ikon.pusula, () => { MiniHarita.Konum(out float ox, out float oz); Git(ox, oz, Mathf.Max(k, 2.2f)); }) }) { var b = Dugme(tuslar, null, fn, Dt.Normal, ik ?? "", null, 20); Yer((RectTransform)b.transform, .5f, 1, 0, -n++ * 52, 46, 46); if (ik == null) { var c = Panel(b.transform, KREM, 1, "Eksi"); Olcu(c).ignoreLayout = true; Yer(c.rectTransform, .5f, .5f, 0, 0, 16, 2.4f); } }
            kart = Kutu(icerik, "Kart"); if (yanKart) Yer(kart, 0, 0, 12, 12, 348, 100); else { kart.anchorMin = Vector2.zero; kart.anchorMax = new Vector2(1, 0); kart.pivot = new Vector2(.5f, 0); kart.offsetMin = new Vector2(10, 12); kart.offsetMax = new Vector2(-10, 100); } Sigdir(kart, false, true); Dikey(kart, 0); KartCiz();
        }
        static void YaziEkle(string s, float x, float z, float az, bool dik, Color32 renk) { var t = Metin(gor, s, 14, renk, kalin, TextAnchor.MiddleCenter, "Yazi"); t.horizontalOverflow = HorizontalWrapMode.Overflow; Hale(t); if (dik) t.rectTransform.localRotation = Quaternion.Euler(0, 0, 90); yazi.Add(new Yz { r = t.rectTransform, t = t, x = x, z = z, az = az, dik = dik, en = t.preferredWidth }); }
        static void Hale(Text t) { var o = t.gameObject.AddComponent<Outline>(); o.effectColor = H(0xfffaf0, .85f); o.effectDistance = new Vector2(1.3f, 1.3f); }
        static Nk Ekle(string id, string ad, string alt, string ik, float x, float z, int onem) { var y = new Nk { id = id, ad = ad, alt = alt, ik = ik, x = x, z = z, px = x, pz = z > 5 && z < 7 ? z - 8 : z > 13 && z < 15 ? z + 8 : z, onem = onem, r = Kutu(gor, ad) }; y.r.sizeDelta = new Vector2(24, 24); y.t = Simge(y.r, ik, 14, KREM); y.y = Metin(y.r, ad, 14, PET3, kalin, TextAnchor.MiddleCenter); y.y.horizontalOverflow = HorizontalWrapMode.Overflow; Arayuz.Yer(y.y.rectTransform, .5f, 1, 0, -26, 10, 17); Hale(y.y); y.en = y.y.preferredWidth; yer.Add(y); return y; }
        /// Üstteki hızlı seçenekler.
        static void Hizlilar(RectTransform icerik)
        {
            var k_ = Kutu(icerik, "Hizli"); k_.anchorMin = new Vector2(0, 1); k_.anchorMax = Vector2.one; k_.pivot = new Vector2(.5f, 1); k_.offsetMin = new Vector2(0, -60); k_.offsetMax = Vector2.zero; var ic = Kutu(k_, "Icerik"); ic.anchorMin = Vector2.zero; ic.anchorMax = new Vector2(0, 1); ic.pivot = new Vector2(0, .5f); Yatay(ic, 7, 10, 8); Sigdir(ic, true, false); ic.offsetMin = new Vector2(0, 0); ic.offsetMax = Vector2.zero; var s = k_.gameObject.AddComponent<ScrollRect>(); s.content = ic; s.viewport = k_; s.vertical = false; s.movementType = ScrollRect.MovementType.Clamped;
            foreach (var (id, ad) in new[] { ("bakkal", "Bakkal"), ("kafe", "Kafe"), ("durak", "Durak"), ("cay", "Çay ocağı"), ("ev", "Ev"), ("kadir", "Kadir") }) { var b = Dugme(ic, ad, () => Sec(id), Dt.Normal, Telefon.YerIkon(id), null, 15); b.GetComponent<HorizontalLayoutGroup>().padding = new RectOffset(11, 13, 6, 6); }
        }
        public static void Tut() { tutuldu = true; gidiyor = false; hiz = default; }
        public static void Kay(Vector2 d) { mx -= d.x / k; mz -= d.y / k; hiz = Vector2.Lerp(hiz, d / Mathf.Max(.008f, Time.unscaledDeltaTime), .5f); tutuldu = true; Sinirla(); }
        public static void Yakinlas(float c, Vector2 p) { gidiyor = false; float y = Mathf.Clamp(k * c, EnAz, 7), wx = mx + p.x / k, wz = mz + p.y / k; k = y; mx = wx - p.x / k; mz = wz - p.y / k; Ayikla(); Sinirla(); }
        static void Git(float x, float z, float kk) { gidiyor = true; gT = 0; hx = x; hz = z; hk = Mathf.Clamp(kk, EnAz, 7); hiz = default; }
        static void Sinirla() { float w = gor.rect.width / k / 2, h = gor.rect.height / k / 2; mx = Mathf.Clamp(mx, Mathf.Min(176, -168 + w), Mathf.Max(176, 522 - w)); mz = Mathf.Clamp(mz, Mathf.Min(140, -184 + h), Mathf.Max(140, 466 - h)); degisti = true; }
        /// Dokunulan yere en yakın simgeyi seçer; boş yere dokunulduysa iğne bırakır.
        public static void Dokun(Vector2 p)
        {
            Nk en = null; float e = 26; foreach (var y in yer) { var q = E(new Vector2(y.px, y.pz)); float u = Vector2.Distance(p, q); if (y.pin && y.yazi && Mathf.Abs(p.x - q.x) < y.en / 2 + 4 && p.y < q.y && p.y > q.y - 34) u = Mathf.Min(u, 14); if (!y.gecici && u < e) { e = u; en = y; } } if (en != null) { Sec(en); return; }
            float x = Harita.Kis(mx + p.x / k, Harita.SX0 + 2, Harita.SX1 - 2), z = Harita.Kis(mz + p.y / k, Harita.SZ0 + 2, 440); if (z > 132 && !(Mathf.Abs(x - Harita.ISKELE_X) < 3 && z < 165) && !Harita.Koprude(x, z) && Harita.AdaUzak(x, z) > -8) { var ky = Harita.Kiyi(x, z); x = ky.x; z = ky.y; } for (int i = 0; i < 4; i++) Harita.Carp(ref x, ref z, .7f, Harita.Yuk(x, z) + .3f); var n = Ekle(null, Harita.YerAdi(x, z), "Senin işaretin", null, x, z, 0); n.gecici = true; n.px = x; n.pz = z; n.y.enabled = false; Sec(n);
        }
        public static void Sec(string id) { foreach (var y in yer) if (y.id == id) { Sec(y); Git(y.px, y.pz - 14 / Mathf.Max(k, 2), Mathf.Max(k, 2)); return; } }
        static void Sec(Nk y) { if (secili != null && secili.gecici && secili != y) { yer.Remove(secili); secili.r.gameObject.SetActive(false); UnityEngine.Object.Destroy(secili.r.gameObject); } secili = y; Ses.Cal("sec"); Ayikla(); KartCiz(); }
        /// Alttaki kart: seçili yer ya da şu anki hedef.
        static void KartCiz()
        {
            for (int i = kart.childCount - 1; i >= 0; i--) { var c = kart.GetChild(i); c.gameObject.SetActive(false); UnityEngine.Object.Destroy(c.gameObject); } string eng = Telefon.IsEngeli(); bool h = secili == null && Hedef.var; var p = Panel(kart, KAGIT, 14, "Zemin"); p.raycastTarget = true; Dikey(p.rectTransform, 10, 14, 12);
            if (secili == null && !Hedef.var) { Metin(p.transform, eng ?? "Gitmek istediğin yere dokun.", 16, MUR, kalin, TextAnchor.MiddleCenter); return; } float x = h ? Hedef.x : secili.x, z = h ? Hedef.z : secili.z; bool ayni = Hedef.var && Harita.Hip(Hedef.x - x, Hedef.z - z) < 2; MiniHarita.Konum(out float ox, out float oz); float u = ayni ? Hedef.uzaklik : Harita.RotaUz(Harita.Rota(ox, oz, x, z));
            var r = Kutu(p.transform, "Bas"); Yatay(r, 12, 0, 0, TextAnchor.UpperLeft); var d = Kutu(r, "Daire").gameObject.AddComponent<Image>(); d.sprite = Arayuz.Daire(); d.color = ayni ? CAY : PET; Olcu(d, 38, 38); Simge(d.transform, h || secili.ik == null ? Ikon.hedef : secili.ik, 20, KREM); var o = Kutu(r, "Yazi"); Dikey(o, 1); Olcu(o, -1, -1, 1); Metin(o, h ? Hedef.ad : secili.ad, 18, MUR, kalin); string alt = h ? null : secili.alt; Metin(o, (alt != null && !secili.gecici ? alt : Harita.YerAdi(x, z)), 15, SOLUK); Metin(r, MiniHarita.Metre(u), 17, CAY2, kalin, TextAnchor.UpperRight).horizontalOverflow = HorizontalWrapMode.Overflow;
            var s = Kutu(p.transform, "Dugmeler"); Yatay(s, 8).childForceExpandWidth = true; if (eng != null) { Metin(p.transform, eng, 15, KIR, kalin); if (!ayni) Kapali(Dugme(s, "Yol tarifi al", null, Dt.Acik, Ikon.kilit, null, 16), true); else UnityEngine.Object.Destroy(s.gameObject); return; }
            if (ayni) { Dugme(s, "Yola çık", Telefon.Kapat, Dt.Ana, Ikon.pusula, null, 16); Dugme(s, "Hedefi sil", () => { Hedef.Sil(); degisti = true; KartCiz(); }, Dt.Acik, null, null, 16); } else Dugme(s, "Yol tarifi al", () => { if (Telefon.YolTarifi(secili.x, secili.z, secili.gecici ? "İşaretli yer" : secili.ad)) { Ses.Cal("iyi", .7f); Sigdir_(); } KartCiz(); }, Dt.Ana, Ikon.pusula, null, 16);
        }
        /// Rotanın tamamı görünecek kadar uzaklaşır.
        static void Sigdir_() { MiniHarita.Konum(out float ox, out float oz); float x0 = ox, x1 = ox, z0 = oz, z1 = oz; foreach (var q in Hedef.rota) { x0 = Mathf.Min(x0, q.x); x1 = Mathf.Max(x1, q.x); z0 = Mathf.Min(z0, q.y); z1 = Mathf.Max(z1, q.y); } float kk = Mathf.Min((gor.rect.width - 130) / Mathf.Max(20, x1 - x0), (gor.rect.height - 260) / Mathf.Max(20, z1 - z0)); Git((x0 + x1) / 2, (z0 + z1) / 2 - 24 / Mathf.Max(.5f, kk), Mathf.Min(Mathf.Min(k, 3), Mathf.Max(kk, EnAz))); }
        static bool Bos(Rect r) { for (int i = 0; i < alan.Count; i++) if (alan[i].Overlaps(r)) return false; return true; }
        /// Üst üste binen simge ve adları önem sırasına göre ayıklar (yakınlık değişince).
        static void Ayikla()
        {
            alan.Clear(); if (secili != null) alan.Add(new Rect(secili.px * k - 14, secili.pz * k - 14, 28, 28)); foreach (var y in yer) { var r = new Rect(y.px * k - 12.5f, y.pz * k - 12.5f, 25, 25); y.pin = y == secili || Bos(r); if (y.pin && y != secili) alan.Add(r); } foreach (var y in yer) { if (y.gecici) { y.yazi = false; continue; } var r = new Rect(y.px * k - y.en / 2 - 3, y.pz * k - 30, y.en + 6, 16); y.yazi = y.pin && (y == secili || Bos(r)); if (y.yazi) alan.Add(r); }
            foreach (var y in yazi) { var r = y.dik ? new Rect(y.x * k - 7, y.z * k - y.en / 2, 14, y.en) : new Rect(y.x * k - y.en / 2, y.z * k - 7, y.en, 14); y.acik = k >= y.az && Bos(r); if (y.acik) alan.Add(r); } degisti = true;
        }
        public static void Adim(float dt)
        {
            if (gor == null) return; if (gor.rect.size != boy || ilk) { boy = gor.rect.size; if (boy.x < 10) return; if (ilk) { ilk = false; MiniHarita.Konum(out mx, out mz); k = Mathf.Max(EnAz, Hedef.var ? 1.8f : 2.1f); } k = Mathf.Max(k, EnAz); Ayikla(); Sinirla(); }
            if (gidiyor) { gT += dt; float q = 1 - Mathf.Exp(-dt * 11); mx += (hx - mx) * q; mz += (hz - mz) * q; float e = k; k += (hk - k) * q; if (gT > .7f) { gidiyor = false; k = hk; mx = hx; mz = hz; } if (Mathf.Abs(e - k) > .0005f) Ayikla(); Sinirla(); } else if (!tutuldu && hiz.sqrMagnitude > 90) { mx -= hiz.x * dt / k; mz -= hiz.y * dt / k; hiz *= Mathf.Exp(-dt * 5); Sinirla(); } tutuldu = false; if (!degisti) return; degisti = false;
            dunya.localScale = new Vector3(k, k, 1); dunya.anchoredPosition = new Vector2(-mx * k, -mz * k); plan.canvasRenderer.SetColor(MiniHarita.Gece()); foreach (var y in yazi) { if (y.t.enabled != y.acik) y.t.enabled = y.acik; if (y.acik) y.r.anchoredPosition = E(new Vector2(y.x, y.z)); } foreach (var y in yer) { if (y.r.gameObject.activeSelf != y.pin) y.r.gameObject.SetActive(y.pin); if (!y.pin) continue; y.r.anchoredPosition = E(new Vector2(y.px, y.pz)); if (y.y.enabled != y.yazi) y.y.enabled = y.yazi; } ust.SetVerticesDirty(); Color32 a = Gok.gece > .5f ? KREM : PET3, b = Gok.gece > .5f ? H(0x0d2839, .85f) : H(0xfffaf0, .85f); foreach (var y in yer) if (y.y.color != a) { y.y.color = a; y.y.GetComponent<Outline>().effectColor = b; } foreach (var y in yazi) if (Gok.gece > .5f && y.t.color != a) { y.t.color = a; y.t.GetComponent<Outline>().effectColor = b; }
        }
        public static void Ciz(VertexHelper v)
        {
            Color32 kr = KREM, bz = BEYAZ; HaritaKalem.Rota(v, EF, 5, CAY, bz); foreach (var y in yer) { var p = E(new Vector2(y.px, y.pz)); if (y.gecici) { HaritaKalem.Igne(v, p.x, p.y, 20); continue; } if (y.pin) HaritaKalem.Nokta(v, p.x, p.y, y == secili ? 14.5f : 11.5f, y == secili ? CAY : y.id == "ev" ? H(0x2f6f6b) : PET, kr); else HaritaKalem.Nokta(v, p.x, p.y, 3, PET2, kr); } foreach (var q in MiniHarita.nokta) { var p = E(new Vector2(q.x, q.z)); HaritaKalem.Nokta(v, p.x, p.y, 5, q.renk, bz); } foreach (var b in Bot.hepsi) { var p = E(new Vector2(b.x, b.z)); HaritaKalem.Nokta(v, p.x, p.y, 5.5f, b.harita.C32(255), bz); }
            if (Motor.Var && Oyuncu.mod != Mod.Motor) { var p = E(new Vector2(Motor.x, Motor.z)); HaritaKalem.Nokta(v, p.x, p.y, 6.5f, ((Rk)G.k.motor.renk).C32(255), bz); } if (Hedef.var) { var p = E(new Vector2(Hedef.x, Hedef.z)); HaritaKalem.Igne(v, p.x, p.y, 20); } MiniHarita.Konum(out float ox, out float oz); var o = E(new Vector2(ox, oz)); HaritaKalem.Oyuncu(v, o.x, o.y, 19, G.icerde ? 0 : Oyuncu.yon);
        }
        public static void Deneme(string a, string s) { if (gor == null) return; var p = (s ?? "").Split(' '); if (a == "sec") Sec(s); else if (a == "yakin") Yakinlas(Test.F(p[0]) / k, default); else if (a == "dokun") Dokun(E(new Vector2(Test.F(p[0]), Test.F(p[1])))); else if (a == "kay") Kay(new Vector2(Test.F(p[0]), Test.F(p[1]))); else Debug.LogError("[test] KALDI telefon komutu yok: " + a); }
    }
}
