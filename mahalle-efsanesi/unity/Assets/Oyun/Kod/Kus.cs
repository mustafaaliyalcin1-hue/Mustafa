using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;
using static Mahalle.Harita;

namespace Mahalle
{
    /// kuslar: cins sırası · adlar: aynı sırada adları · yem: kalan günlük yem · ac: aç geçen gün · gun: son uçuş günü · ucus: toplam uçuş
    [Serializable] public class KKus { public List<int> kuslar = new List<int>(); public int yem, gun, rekor; public List<string> adlar = new List<string>(); public int ac, ucus; }

    /// Güvercin: Kuşçu Dursun'dan alınır, evin kümesinde durur, yemlenir, günde bir uçurulur (ıslık çemberi mini oyunu).
    public static class Kus
    {
        const int COK = 6, YEM_TL = 20, YEM_GUN = 3, VURUS = 8, SATIS = 60; const float TK = .55f;
        static readonly (string ad, string alt, int tl, Rk renk, int hun)[] CINS = {
            ("Mahalle kırması", "Annesi posta, babası belirsiz. Adres sorma, her yere gider.", 120, (Rk)0x8d98a6, 1), ("Beyaz paçalı", "Ayağında paçalık var, çamura basmaz. Uçarken selam verir.", 220, (Rk)0xf3efe6, 2), ("Kızıl taklacı", "Takla atar, utanmaz, bir daha atar. Tam ıslıkta çemberi geniş tutar.", 350, (Rk)0xb0603c, 3) };
        static readonly string[] ADLAR = { "Paşa", "Komiser", "Badem", "Muhtar", "Tarçın", "Zeytin", "Kaptan", "Pamuk", "Şimşek", "Sultan", "Fıstık", "Bıdık" };
        sealed class K { public Nesne n; public float faz, x, z, yon, takla; public Vector3 p; public Quaternion don = Quaternion.identity; }
        static readonly List<K> l = new List<K>(); static K komsu; static readonly Mesh[] ag = new Mesh[4]; static bool ucuyor, donus, bas; static float ucT, yak, dagil; static int tam, oto; static float sans = -1;

        // ---- Kuruluş ve kayıt
        static Mesh Ag(int c) => ag[c] != null ? ag[c] : ag[c] = Arac.Guvercin(c < 3 ? CINS[c].renk : (Rk)0x44587a);
        static Vector3 Tunek(K k) => Dunya.kumes + new Vector3(k.x, -.062f, k.z);
        static K Yap(int c, int i) { var k = new K { n = new Nesne("Güvercin", Ag(c)), faz = i * 1.7f, x = (i - 2.5f) * .34f, z = (i % 2) * .24f - .1f, yon = i * 1.3f % 1.6f - .8f }; k.p = Tunek(k); return k; }
        static string AdBul() { foreach (var a in ADLAR) if (!G.k.kus.adlar.Contains(a)) return a; return "Isimsiz"; }
        static void Ekle(int c) { var q = G.k.kus; q.adlar.Add(AdBul()); q.kuslar.Add(c); l.Add(Yap(c, l.Count)); }
        static void Diz()
        {
            foreach (var k in l) k.n.Sil(); l.Clear(); if (komsu != null) komsu.n.Acik = false; ucuyor = donus = bas = false; var q = G.k.kus; while (q.adlar.Count > q.kuslar.Count) q.adlar.RemoveAt(q.adlar.Count - 1); while (q.adlar.Count < q.kuslar.Count) q.adlar.Add(AdBul()); for (int i = 0; i < q.kuslar.Count; i++) l.Add(Yap(Mathf.Clamp(q.kuslar[i], 0, 2), i));
        }
        public static void Kur()
        {
            var d = Kisiler.Al("dursun"); d.konus = Dursun; d.etiket = () => "Dursun'la konuş"; Olay.Dinle("oyunBasladi", Diz); Olay.Dinle("yeniGun", YeniGun); Kisiler.NoktaEkle(new Nokta { x = Dunya.kumes.x, z = Dunya.kumes.z + 1.7f, r = 1.8f, yazi = Yazi, sahne = Kumes }); Telefon.meseleler.Add(Mesele);
            Test.Deger("kus", () => G.k.kus.kuslar.Count); Test.Deger("yem", () => G.k.kus.yem); Test.Deger("kusac", () => G.k.kus.ac); Test.Deger("kusrekor", () => G.k.kus.rekor); Test.Deger("kusucuyor", () => ucuyor ? 1 : 0); Test.Deger("tam", () => tam);
            Test.Ekle("kus", a => { switch (a[1]) { case "al": Ekle(int.Parse(a[2]) - 1); break; case "oto": oto = int.Parse(a[2]); break; case "sans": sans = Test.F(a[2]); break; case "yem": G.k.kus.yem = int.Parse(a[2]); break; case "yarin": G.k.kus.gun = 0; break; } });
        }

        // ---- Bakım: her sabah bir günlük yem yerler; yem yoksa küserler, üç gün aç kalan biri Dursun'a döner
        static void YeniGun()
        {
            var q = G.k.kus; if (q.kuslar.Count == 0) return; if (q.yem > 0) { q.yem--; q.ac = 0; if (q.yem == 0) G.Bildir("Kuş yemi bitti", "Yarına bir şey kalmadı. Torbası Dursun'da " + YEM_TL + " TL.", Ikon.kus); return; }
            q.ac++; if (q.ac < 3) { G.Bildir("Kuşlar küstü", q.ac == 1 ? "Yemlik boş. " + q.adlar[0] + " sana sırtını döndü." : "İkinci gün de yem yok. Aralarında toplantı yaptılar.", Ikon.kus); return; }
            int i = q.kuslar.Count - 1; string ad = q.adlar[i]; q.kuslar.RemoveAt(i); q.adlar.RemoveAt(i); q.ac = 1; if (!ucuyor && i < l.Count) { l[i].n.Sil(); l.RemoveAt(i); } G.Bildir(ad + " Dursun'a döndü", "Üç gün aç kalınca eski evini hatırlamış. Dursun karnını doyurdu.", Ikon.kus);
        }
        static bool Kus_ => G.k.kus.ac > 0; static bool Gece => G.k.saat < 6 || G.k.saat >= 20;
        static string Yazi() { if (G.isAdi != null || ucuyor) return null; var q = G.k.kus; return q.kuslar.Count == 0 ? "Boş kümese bak" : Kus_ ? (q.yem > 0 ? "Kuşlara yem ver" : "Küs kuşlara bak") : Gece || q.gun == G.k.gun ? "Kuşlara bak" : "Kuşları uçur"; }
        static IEnumerator Kumes()
        {
            var q = G.k.kus; Func<Vector3> y = () => Dunya.kumes - Vector3.up * 1.5f; if (q.kuslar.Count == 0) { Konusma.Balon(y, "Kümes boş. Kuşçu Dursun çarşıda, ilk kuş 120 TL.", 3.6f); if (!Hedef.var) Rehber.Git("dursun"); yield break; }
            if (Kus_) { if (q.yem > 0) { q.yem--; q.ac = 0; Yemle(); Ses.Cal("kanat", .6f); Konusma.Balon(y, "Gurrr. Barıştınız.", 2.4f); Arayuz.KisaMesaj("Kuşlar doydu. Kalan yem: " + q.yem + " gün", 1); G.Kaydet(); } else Konusma.Balon(y, "Sırtları dönük. Yem getirmeden konuşmazlar.", 3.2f); yield break; }
            if (Gece) { Konusma.Balon(y, "Uyuyorlar. " + q.adlar[0] + " horluyor. Sabah gel.", 3); yield break; } if (q.gun == G.k.gun) { Konusma.Balon(y, G.Sec("Bugün uçtular. " + q.adlar[q.adlar.Count - 1] + " kanadını dinlendiriyor.", q.adlar[0] + " seni tanıdı. Belli etmedi.", "Gurr. Çevirisi: yarın yine gel."), 3.2f); Yemle(); yield break; }
            yield return Ucur();
        }
        static void Yemle() { for (int i = 0; i < 14; i++) Oyun.parca.Ekle(Dunya.kumes + new Vector3(G.Ras(-.9f, .9f), .5f, G.Ras(-.1f, .4f)), new Vector3(0, .4f, -.3f), .7f, .018f, .018f, new Color32(226, 184, 92, 255), 1, 5); }

        // ---- Kuşların canlandırması
        public static void Adim(float dt)
        {
            if (ucuyor) { Suru(dt); return; } if (l.Count == 0) return; float u = G.Uzak(Dunya.kumes.x, Dunya.kumes.z); bool g = !G.icerde && u < 75; for (int i = 0; i < l.Count; i++) l[i].n.Acik = g; if (!g || (u > 25 && (G.kare & 3) != 0)) return; bool gece = Gece, kus = Kus_;
            for (int i = 0; i < l.Count; i++)
            {
                var k = l[i]; float s = Mathf.Sin(G.t * .7f + k.faz * 3), cirp = !gece && Mathf.Sin(G.t * .43f + k.faz * 5) > .95f ? Mathf.Sin(G.t * 26) * 40 : 0, gaga = gece ? 38 : !kus && s > .25f ? Mathf.Abs(Mathf.Sin(G.t * 8 + k.faz)) * 58 : Mathf.Sin(G.t * 2.1f + k.faz) * 8; k.p = Tunek(k);
                k.don = Quaternion.AngleAxis((k.yon + (kus ? Mathf.PI : 0) + (gece ? 0 : Mathf.Sin(G.t * .37f + k.faz) * .5f)) * Mathf.Rad2Deg, Vector3.up); k.n.t.SetPositionAndRotation(k.p + Vector3.up * (cirp != 0 ? .05f : gece ? -.02f : 0), k.don); k.n.t.localScale = Vector3.one * 1.15f; Arac.KusKemik(k.n.m, cirp, cirp == 0, gaga); k.n.Yaz(dt);
            }
        }
        static Vector3 Orta => new Vector3(Dunya.kumes.x - (Arayuz.dikey ? .8f : 2.4f), Dunya.kumes.y + 5.2f, EV_Z - 3.2f);
        static void Suru(float dt)
        {
            ucT += dt; yak = Mathf.MoveTowards(yak, donus ? 0 : 1, dt / 1.7f); dagil = Mathf.MoveTowards(dagil, 0, dt * .9f); float w = Yum(0, 1, yak), R = (Arayuz.dikey ? 1.9f : 3.4f) * (1 + dagil * .45f); for (int i = 0; i < l.Count; i++) Uc(l[i], i, Orta, R, w, dt, 1);
            if (komsu != null && komsu.n.Acik) Uc(komsu, 9, Orta + new Vector3(-.4f, 1.2f, -1.5f), R * 1.35f, 1, dt, -1);
        }
        static void Uc(K k, int i, Vector3 o, float R, float w, float dt, int yn)
        {
            float a = yn * ucT * 1.25f + i * .46f; var g = o + new Vector3(Mathf.Cos(a) * R, Mathf.Sin(ucT * 1.9f + i * 1.3f) * .28f + i % 3 * .3f, Mathf.Sin(a) * R * .5f); Vector3 p = Vector3.Lerp(Tunek(k), g, w), d = p - k.p; k.p = p; if (d.sqrMagnitude > 1e-7f) k.don = Quaternion.Slerp(k.don, Quaternion.LookRotation(d), 1 - Mathf.Exp(-dt * 9));
            if (k.takla > 0) k.takla -= dt; float t = k.takla > 0 ? Mathf.Clamp01(1 - k.takla / TK) : 0; k.n.Acik = true; k.n.t.SetPositionAndRotation(p + Vector3.up * (Mathf.Sin(t * Mathf.PI) * .5f), k.don * Quaternion.AngleAxis(-360 * t, Vector3.right)); k.n.t.localScale = Vector3.one * Mathf.Lerp(1.15f, 2.5f, w); Arac.KusKemik(k.n.m, t > 0 ? 62 : Mathf.Sin(ucT * 17 + k.faz) * 48, false, 0); k.n.Yaz(dt);
        }

        // ---- Uçurma: dış çember içtekine oturunca ıslık. Sekiz ıslık.
        static Sprite halka;
        static Sprite Halka() { if (halka != null) return halka; const int n = 256; var t = new Texture2D(n, n, TextureFormat.RGBA32, true) { wrapMode = TextureWrapMode.Clamp }; var p = new Color32[n * n]; for (int y = 0; y < n; y++) for (int x = 0; x < n; x++) { float r = Hip(x + .5f - n / 2, y + .5f - n / 2); p[y * n + x] = new Color32(255, 255, 255, (byte)(255 * Mathf.Clamp01(n / 2 - 1 - r) * Mathf.Clamp01(r - n / 2 + 15))); } t.SetPixels32(p); t.Apply(); return halka = Sprite.Create(t, new Rect(0, 0, n, n), new Vector2(.5f, .5f), 100); }
        static Image HalkaKoy(Transform u, float b, Color32 c) { var i = Arayuz.Panel(u, c, 0, "Halka"); i.sprite = Halka(); Arayuz.Yer(i.rectTransform, .5f, .5f, 0, 0, b, b); return i; }
        static IEnumerator Ucur()
        {
            var q = G.k.kus; ucuyor = true; donus = bas = false; ucT = yak = dagil = 0; tam = 0; int puan = 0, zincir = 0, vurulan = 0; bool cik = false; G.kilit = true; G.mesgul++; float px = Dunya.kumes.x - 2.9f, pz = EV_Z + 1.1f, h = Dunya.kumes.y - 2.4f; bool d = Arayuz.dikey; Oyuncu.Isinla(px, pz, Mathf.PI); Oyuncu.hedefYon = Mathf.PI; Oyuncu.ozel = Poz.El;
            Kamera.Sahne(new Vector3(Dunya.kumes.x - (d ? 1.6f : 1.9f), h + 1.15f, EV_Z + (d ? 6.2f : 5.4f)), new Vector3(Dunya.kumes.x - (d ? 1 : 2.2f), h + (d ? 4.2f : 4.4f), EV_Z - 2.6f), d ? 66 : 60); if (komsu == null) komsu = Yap(3, 9); komsu.n.Acik = true; komsu.p = Orta + new Vector3(-14, 2, -4); Hayvanlar.KusUcur(16); Ses.Cal("kanat"); Ses.Cal("duduk", .6f);
            var p = Arayuz.Panel(Arayuz.ekranKok, new Color32(0, 0, 0, 0), 0, "KusUcur"); p.raycastTarget = true; Arayuz.Doldur(p.rectTransform); var et = p.gameObject.AddComponent<EventTrigger>(); var e = new EventTrigger.Entry { eventID = EventTriggerType.PointerDown }; e.callback.AddListener(_ => bas = true); et.triggers.Add(e);
            const float B = 104; var gb = Arayuz.Kutu(p.transform, "Gobek"); Arayuz.Yer(gb, .5f, 0, 0, d ? 150 : Arayuz.kisa ? 58 : 84, B, B); var zem = Arayuz.Panel(gb, Arayuz.Sf(Arayuz.PET3, .82f), 0, "Zemin"); zem.sprite = Arayuz.Daire(); Arayuz.Yer(zem.rectTransform, .5f, .5f, 0, 0, B, B); var ic = HalkaKoy(gb, B, Arayuz.KREM); var dis = HalkaKoy(gb, B * 3, Arayuz.SARI); dis.gameObject.SetActive(false);
            Arayuz.Yer(Arayuz.Simge(gb, Ikon.kus, 34, Arayuz.KREM).rectTransform, .5f, .5f, 0, 0, 40, 40); var ust = Arayuz.Golge(Arayuz.Metin(p.transform, "Sürü havalanıyor", 26, Arayuz.KREM, Arayuz.baslik, TextAnchor.MiddleCenter), 3); Arayuz.Yer(ust.rectTransform, .5f, 1, 0, Arayuz.kisa ? -14 : d ? -70 : -26, 340, 34); var alt = Arayuz.Golge(Arayuz.Metin(p.transform, Girdi.mobil ? "Sarı çember oturunca dokun" : "Sarı çember oturunca " + Girdi.TusAd(Tus.Etk) + " ya da tık", 17, Arayuz.KREM, Arayuz.kalin, TextAnchor.MiddleCenter), 2); Arayuz.Yer(alt.rectTransform, .5f, 1, 0, Arayuz.kisa ? -48 : d ? -106 : -62, 340, 24);
            var not = Arayuz.Golge(Arayuz.Metin(gb, "", 30, Arayuz.SARI, Arayuz.baslik, TextAnchor.MiddleCenter), 3); Arayuz.Yer(not.rectTransform, .5f, 0, 0, B + 12, 300, 40); float hun = 0; foreach (int c in q.kuslar) hun += CINS[Mathf.Clamp(c, 0, 2)].hun; hun /= q.kuslar.Count; float pay = .07f + .016f * (hun - 1), g; for (g = 0; g < 1.9f; g += G.dt) yield return null;
            for (int i = 0; i < VURUS && !cik; i++)
            {
                float D = 1.35f - i * .075f, t = 0; bas = false; dis.gameObject.SetActive(true); ust.text = "Islık " + (i + 1) + "/" + VURUS; if (i == 3) alt.text = "";
                while (true)
                {
                    dis.rectTransform.sizeDelta = Vector2.one * (B * Mathf.Max(.7f, Mathf.LerpUnclamped(3.1f, 1, t / D))); float f = Mathf.Abs(t - D); dis.color = f <= pay ? Arayuz.BEYAZ : Arayuz.SARI; yield return null; t += G.dt; f = Mathf.Abs(t - D); if (Girdi.Bas(Tus.Geri)) { cik = true; break; }
                    bool b = bas || Girdi.Bas(Tus.Etk) || Girdi.Bas(Tus.Onay) || (oto == 1 && t >= D); bas = false; if (!b && t <= D + .2f) continue; vurulan++;
                    if (b && f <= pay) { tam++; puan += 100 + 25 * zincir++; not.text = zincir > 1 ? "Tam! ×" + zincir : "Tam!"; not.color = Arayuz.SARI; for (int n = 0; n < l.Count; n++) l[n].takla = TK + n * .06f; Ses.Cal("duduk", .8f); Ses.Cal("iyi", .6f); Kopru.Titret(22); foreach (var k in l) for (int n = 0; n < 2; n++) Oyun.parca.Ekle(k.p, UnityEngine.Random.insideUnitSphere * .8f, 1.1f, .06f, .03f, new Color32(250, 246, 236, 255), .9f, .8f); }
                    else if (b && f <= .2f) { puan += 40; zincir = 0; not.text = t < D ? "İyi, biraz erken" : "İyi, biraz geç"; not.color = Arayuz.KREM; Ses.Cal("duduk", .5f); Ses.Cal("kanat", .4f); }
                    else { zincir = 0; dagil = 1; not.text = b ? "Erken üfledin" : "Kaçtı"; not.color = new Color32(255, 150, 130, 255); Ses.Cal("iska"); } break;
                }
                dis.gameObject.SetActive(false); for (g = 0; g < .4f && !cik; g += G.dt) { gb.localScale = Vector3.one * (1 + .12f * Mathf.Max(0, 1 - g / .18f)); yield return null; } gb.localScale = Vector3.one; not.text = "";
            }
            UnityEngine.Object.Destroy(p.gameObject); string kat = null; if (vurulan > 0)
            {
                q.gun = G.k.gun; q.ucus++; bool rek = puan > q.rekor; if (rek) q.rekor = puan; int it = 4 + tam, tl = tam >= 3 ? tam * 5 : 0; Gosterge.NumaraYaz(tam == 0 ? "Sürü döndü" : tam == VURUS ? "Sekizde sekiz!" : tam + " takla", puan + " puan" + (rek ? ", yeni rekor" : "")); G.Itibar(it, "Güvercin uçurma"); if (tl > 0) G.Para(tl, "Seyir bahşişi");
                if (tam >= 4 && UnityEngine.Random.value < (sans >= 0 ? sans : tam >= 6 ? .6f : .35f)) { if (q.kuslar.Count < COK) { int c = UnityEngine.Random.value < .6f ? 0 : UnityEngine.Random.value < .7f ? 1 : 2; Ekle(c); l[l.Count - 1].p = komsu.p; komsu.n.Acik = false; kat = "Komşunun güvercini peşine takıldı. Sahibi \"gönlü sizdeyse kalsın\" dedi. Adı artık " + q.adlar[q.adlar.Count - 1] + "."; } else { G.Para(SATIS, "Dursun'a kuş"); kat = "Komşunun güvercini de geldi ama kümes dolu. Dursun yer açtı, zarf bıraktı."; } }
            }
            donus = true; for (g = 0; g < 1.9f; g += G.dt) yield return null; komsu.n.Acik = false; ucuyor = false; Oyuncu.ozel = null; Oyuncu.hedefYon = null; Kamera.SahneBit(); G.kilit = false; G.mesgul--; if (kat != null) G.Bildir("Sürüye biri katıldı", kat, Ikon.kus); if (vurulan > 0) { Olay.Yay("kusUctu", tam); G.Kaydet(); }
        }

        // ---- Kuşçu Dursun: kuşların adı, insanların numarası var
        static int laf; static List<Satir> satirlar;
        static readonly string[] LAF = { "Şu beyaz olan Nurhan Hanım. Sabahları asabidir, selamsız geçme.", "Sen 214 numarasın evlat. 213 askere gitti, özledik.", "İnsanın adını unuturum, kuşunkini asla. Neydi senin... Neyse, 214.", "Kadir mi? 3 numara. Halkası var, takmıyor.", "Selahattin dün karşı yakaya uçtu, akşam döndü. Fiş istedim, vermedi.", "Hanımın numarası 1. Yanlış söylersem ben 2 oluyorum.", "Martı kuş değil, esnaf. Simitsiz selam vermez.", "Güvercin kin tutmaz. Bir tek yem saatini tutar, onu da senden iyi.", "Zabıta 12 numara. Düdüğü çalınca benimkiler onu anneleri sanıyor.", "Mektupla güvercin yolladım. Cevabı getirdi, yüzünden belli okumuş." };
        static IEnumerator Dursun()
        {
            var k = Kisiler.Al("dursun"); var q = G.k.kus; string soz = q.kuslar.Count > 0 ? G.Sec(q.adlar[0] + " nasıl? Selamımı söyledin mi?", "Hoş geldin 214. Kuşların bereketi bol olsun.", "Gökyüzü bugün boş kalmış 214. Ayıp ediyorsun.") : "Yaklaş ama yavaş. Müzeyyen uyuyor, Rıza abdest alıyor. İkisi de güvercin.";
            if (!G.Isaret("dursun")) { G.IsaretKoy("dursun"); yield return Konusma.Konus(k, "Hoş geldin evlat. Ben insan adı tutamam, sana numara verdim: 214."); }
            while (true)
            {
                bool dolu = q.kuslar.Count >= COK, fakir = G.k.para < YEM_TL; yield return Konusma.Konus(k, soz, new Secenek("Kuş al", dolu ? "kümes dolu" : q.kuslar.Count + "/" + COK, dolu), new Secenek("Yem al, " + YEM_GUN + " günlük", G.Tl(YEM_TL), fakir || q.kuslar.Count == 0), "Kuşları anlat", "Eyvallah"); int c = Konusma.secim;
                if (c == 0) { int n = q.kuslar.Count; yield return Dukkan(); soz = q.kuslar.Count > n ? q.adlar[q.adlar.Count - 1] + " artık senin. Kümese kendi gider, adresi benden iyi bilir." : G.Sec("Acele yok. Kuş adamı seçer, adam kuşu değil.", "Bakman bile yetti. Müzeyyen seni beğendi."); }
                else if (c == 1) { G.Para(-YEM_TL, "Kuş yemi"); q.yem += YEM_GUN; soz = q.ac > 0 ? "Küsmüşler duydum. Yemi kümeste kendi elinle ver, sırtlarını dönerler ama yumuşarlar." : "Buğdayı bol, mısırı az. Yemlik her sabah kendiliğinden döker."; G.Kaydet(); }
                else if (c == 2) soz = LAF[laf++ % LAF.Length]; else yield break;
            }
        }
        static IEnumerator Dukkan()
        {
            var p = Arayuz.ListePenceresi("Kuşçu Dursun", _ => satirlar = Satirlar(), "Kümes " + COK + " kuş alır. İlk kuşa iki günlük yem hediye."); while (p.acik) { if (Konusma.testSecim.Count > 0) { int n = Konusma.testSecim.Dequeue(); if (n >= satirlar.Count) p.Kapat(); else if (!satirlar[n].kapali) satirlar[n].fn(); else Debug.Log("[kuş] kapalı: " + satirlar[n].ad); } yield return null; }
        }
        static List<Satir> Satirlar()
        {
            var s = new List<Satir>(); var q = G.k.kus; for (int i = 0; i < 3; i++) { int c = i; var a = CINS[i]; bool yok = G.k.para < a.tl, dolu = q.kuslar.Count >= COK; s.Add(new Satir { ikon = Ikon.kus, ad = a.ad, alt = a.alt, f = G.Tl(a.tl), fRenk = yok ? Arayuz.KIR : Arayuz.MUR, dugme = dolu ? "Dolu" : "Al", kapali = yok || dolu, fn = () => { G.Para(-CINS[c].tl, CINS[c].ad); if (q.kuslar.Count == 0 && q.yem == 0) q.yem = 2; Ekle(c); Ses.Cal("kanat"); G.Kaydet(); } }); } return s;
        }
        static Satir Mesele()
        {
            var q = G.k.kus; int n = q.kuslar.Count; bool dursun = n == 0 || (q.yem == 0 && Kus_); return new Satir { ikon = Ikon.kus, ad = "Güvercinler", alt = n == 0 ? "Evin kümesi boş. Kuşçu Dursun'da ilk kuş 120 TL." : n + " kuş, " + (Kus_ ? (q.yem > 0 ? "küsler. Yemi kümeste elinle ver." : "küsler ve yem yok.") : q.yem + " günlük yem. " + (q.gun == G.k.gun ? "Bugün uçtular." : "Bugün uçmadılar.")) + (q.rekor > 0 ? " Rekor " + G.Sayi(q.rekor) + " puan." : ""), dugme = "Yol tarifi", fn = () => { Telefon.Kapat(); Rehber.Git(dursun ? "dursun" : "ev"); } };
        }
    }
}
