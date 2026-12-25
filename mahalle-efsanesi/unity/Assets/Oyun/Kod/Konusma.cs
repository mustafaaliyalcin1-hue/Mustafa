using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UI;

namespace Mahalle
{
    /// Konuşma seçeneği: y yazı, s sağdaki küçük yazı (fiyat/süre), kapali seçilemez.
    public class Secenek { public string y, s; public bool kapali; public Secenek(string y, string s = null, bool kapali = false) { this.y = y; this.s = s; this.kapali = kapali; } public static implicit operator Secenek(string y) => new Secenek(y); }

    /// Konuşma kutusu ve karakterlerin üstündeki balonlar.
    public static class Konusma
    {
        public static int secim = -1;                       // son konuşmada seçilen (0'dan başlar)
        public static readonly Queue<int> testSecim = new Queue<int>();   // deneme betiği: sıradaki yanıtlar
        public static void Kur() { }
        public static IEnumerator Konus(Kisi k, string metin, params Secenek[] sec) => Konus(k, new[] { metin }, sec);
        public static IEnumerator Konus(Kisi k, string[] metin, params Secenek[] sec) => Yurut(k?.ad ?? "", k, metin, sec);
        public static IEnumerator Anlat(string ad, string metin, params Secenek[] sec) => Yurut(ad, null, new[] { metin }, sec);
        static IEnumerator Yurut(string ad, Kisi k, string[] l, Secenek[] sec)
        {
            G.mesgul++; Girdi.FareBirak(); secim = -1; if (k != null) k.konusuyor = true; var p = Arayuz.Panel(Arayuz.ekranKok, Arayuz.KAGIT, 14, "Konusma"); p.raycastTarget = true; var r = p.rectTransform; Arayuz.Yer(r, .5f, 0, 0, 18, Mathf.Min(700, Arayuz.boyut.x - 24), 100); Arayuz.Dikey(r, 8, 20, 18); Arayuz.Sigdir(r, false, true);
            Arayuz.Metin(r, ad, 17, Arayuz.PET, Arayuz.baslik); var m = Arayuz.Metin(r, "", 18, Arayuz.MUR); bool ileri = false; var d = p.gameObject.AddComponent<Button>(); d.transition = Selectable.Transition.None; d.onClick.AddListener(() => ileri = true); bool Ileri() { bool v = ileri || Girdi.Bas(Tus.Etk) || Girdi.Bas(Tus.Onay) || Girdi.Bas(Tus.Zipla) || G.test; ileri = false; return v; }
            for (int i = 0; i < l.Length; i++) { m.text = l[i]; Debug.Log($"[konuş] {ad}: {l[i]}"); yield return null; if (i == l.Length - 1 && sec.Length > 0) break; while (!Ileri()) yield return null; }
            if (sec.Length > 0) { for (int i = 0; i < sec.Length; i++) { int q = i; var b = Arayuz.Dugme(r, (Girdi.mobil ? "" : (i + 1) + ". ") + sec[i].y, () => secim = q, Dt.Normal, null, sec[i].s, 16); Arayuz.Kapali(b, sec[i].kapali); } while (secim < 0) { if (testSecim.Count > 0) { int q = testSecim.Dequeue(); if (q < sec.Length && !sec[q].kapali) secim = q; else { Debug.Log("[konuş] kapalı seçenek " + q); secim = sec.Length - 1; } Debug.Log("[konuş] seçim: " + sec[secim].y); } int n = Girdi.rakam - 1; if (n >= 0 && n < sec.Length && !sec[n].kapali) secim = n; yield return null; } }
            else secim = 0; if (k != null) k.konusuyor = false; UnityEngine.Object.Destroy(p.gameObject); G.mesgul--; yield return null;
        }
        /// Başının üstünde konuşma balonu. yer: takip edilecek nokta (ayak hizası). vur: büyük sarı "ŞLAAAP!" yazısı.
        public static void Balon(Func<Vector3> yer, string metin, float sn = 2.4f, bool vur = false) { }
        public static void Adim(float dt) { }
    }
}
