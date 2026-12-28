using System;
using System.Collections;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using UnityEngine;

namespace Mahalle
{
    /// Deneme betiği: `-betik dosya` (Linux) ya da SendMessage('Oyun','Komut','...') (tarayıcı). Oyuncuya görünmez.
    /// Deneme sırasında yalnızca fotoğraf kareleri çizilir (hız için); her kare çizilsin istenirse `-hepciz 1`.
    /// Komutları noktalı virgül ya da satır ayırır. Sistemler Test.Ekle ile kendi komutlarını ekler.
    public static class Test
    {
        public static bool betik, kamera, tembel, cekiyor; static readonly Queue<string> kuyruk = new Queue<string>(); static MonoBehaviour mb; static bool calisiyor; static readonly Dictionary<string, Func<string[], IEnumerator>> ek = new Dictionary<string, Func<string[], IEnumerator>>();
        public static float F(string s) => float.Parse(s, CultureInfo.InvariantCulture);
        static string Arg(string ad) { var a = Environment.GetCommandLineArgs(); for (int i = 0; i < a.Length - 1; i++) if (a[i] == ad) return a[i + 1]; return null; }
        public static void Hazirla() { betik = Arg("-betik") != null; var s = Arg("-sanal"); if (s != null) Time.captureDeltaTime = 1f / F(s); G.test = Arg("-hizli") == "1"; tembel = betik && Arg("-hepciz") != "1"; }
        public static void Basla(MonoBehaviour m) { mb = m; if (betik) Komut(File.ReadAllText(Arg("-betik"))); }
        /// Yeni komut: Test.Ekle("defne", a => { ... });  a[0] komutun adıdır.
        public static void Ekle(string ad, Action<string[]> f) => ek[ad] = a => { f(a); return null; };
        public static void EkleSira(string ad, Func<string[], IEnumerator> f) => ek[ad] = f;
        /// Denetlenebilir değer: Test.Deger("defne", () => G.k.defne.asama);  sonra betikte: kontrol defne==1 · bekleol defne>=1 20
        public static void Deger(string ad, Func<float> f) => deger[ad] = f; static readonly Dictionary<string, Func<float>> deger = new Dictionary<string, Func<float>> {
            { "para", () => G.k.para }, { "itibar", () => G.k.itibar }, { "gun", () => G.k.gun }, { "saat", () => G.k.saat }, { "tok", () => G.k.tok }, { "su", () => G.k.su }, { "uyku", () => G.k.uyku }, { "x", () => Oyuncu.x }, { "y", () => Oyuncu.y }, { "z", () => Oyuncu.z }, { "hiz", () => Oyuncu.hiz }, { "mod", () => (int)Oyuncu.mod },
            { "teker", () => Motor.teker }, { "mesgul", () => G.mesgul }, { "duraklat", () => G.duraklat }, { "kilit", () => G.kilit ? 1 : 0 }, { "icerde", () => G.icerde ? 1 : 0 }, { "is", () => G.isAdi != null ? 1 : 0 }, { "hedef", () => Hedef.var ? 1 : 0 }, { "bildirim", () => G.k.bildirim.Count }, { "nokta", () => Kisiler.etkin != null ? 1 : 0 } };
        static bool Tamam(string e, out string neden) { foreach (var op in new[] { "==", "!=", ">=", "<=", ">", "<" }) { int i = e.IndexOf(op, StringComparison.Ordinal); if (i < 0) continue; string ad = e.Substring(0, i); if (!deger.TryGetValue(ad, out var f)) { neden = "bilinmeyen değer " + ad; return false; } float a = f(), b = F(e.Substring(i + op.Length)); neden = "şimdi " + a.ToString("0.###", CultureInfo.InvariantCulture); bool es = Mathf.Abs(a - b) < .0005f; return op == "==" ? es : op == "!=" ? !es : op == ">=" ? a >= b : op == "<=" ? a <= b : op == ">" ? a > b : a < b; } neden = "anlaşılmadı"; return false; }
        static void Kontrol(string e) { if (Tamam(e, out var n)) Debug.Log("[test] GEÇTİ " + e); else Debug.Log("[test] KALDI " + e + " (" + n + ")"); }
        static IEnumerator KonusBitir(float sn) { float t = 0, a = 0; while (t < sn && (G.mesgul > 0 || Konusma.acik)) { t += Time.deltaTime; if ((a -= Time.deltaTime) <= 0) { a = .3f; Girdi.Ver(Tus.Etk); } yield return null; } }
        static IEnumerator BekleOl(string e, float sn) { float t = 0; while (!Tamam(e, out _) && t < sn) { t += Time.deltaTime; yield return null; } Kontrol(e); }
        public static void Komut(string s) { foreach (var satir in s.Split('\n')) if (!satir.TrimStart().StartsWith("#")) foreach (var k in satir.Split(';')) if (k.Trim().Length > 0) kuyruk.Enqueue(k.Trim()); if (!calisiyor && mb != null) mb.StartCoroutine(Yurut()); }
        static void Tut(string ad, float v) { switch (ad) { case "gaz": Girdi.sGaz = v; break; case "fren": Girdi.sFren = v; break; case "kos": Girdi.sKos = v > 0; break; case "teker": Girdi.sTeker = v > 0; break; case "drift": Girdi.sDrift = v > 0; break; case "ates": Girdi.sAtes = v > 0; break; case "nisan": Girdi.sNisan = v > 0; break; case "sol": Girdi.sYon.x = -v; break; case "sag": Girdi.sYon.x = v; break; case "ileri": Girdi.sYon.y = v; break; case "geri": Girdi.sYon.y = -v; break; case "densol": Girdi.sDenSol = v > 0; break; case "densag": Girdi.sDenSag = v > 0; break; } }
        public static string Durum() { var c = CultureInfo.InvariantCulture; var k = G.k; return string.Format(c, "gün {0} saat {1} para {2} itibar {3} tok {4:0} su {5:0} uyku {6:0} | mod {7} yer {8:0.0},{9:0.0} y {10:0.0} yön {11:0.00} hız {12:0.0} | iş {13} hedef {14} | meşgul {15} durak {16} kilit {17} içerde {18} | etkin {19} | borç {20}/4 vade {21} ceza {22} kilitli {23} | defne {24}/{25} yıldız {26:0.0}", k.gun, G.SaatYaz(k.saat), k.para, k.itibar, k.tok, k.su, k.uyku, Oyuncu.mod, Oyuncu.x, Oyuncu.z, Oyuncu.y, Oyuncu.yon, Oyuncu.hiz, G.isAdi ?? "-", Hedef.var ? Hedef.ad : "-", G.mesgul, G.duraklat, G.kilit, G.icerde, Kisiler.etkin?.yazi?.Invoke() ?? "-", k.borc.odenen, k.borc.vade, k.borc.ceza, k.borc.cekildi, k.defne.asama, k.defne.puan, k.zabita.yildiz); }
        static IEnumerator Yurut()
        {
            calisiyor = true; while (kuyruk.Count > 0)
            {
                string satir = kuyruk.Dequeue(); var p = satir.Split(new[] { ' ' }, StringSplitOptions.RemoveEmptyEntries); IEnumerator bek = null;
                try
                {
                    switch (p[0])
                    {
                        case "saat": G.k.saat = F(p[1]); break;
                        case "gec": Yasam.ZamanGec(F(p[1])); break;                                         // gec 5 → 5 oyun saati ilerler (olaylar yayılır)
                        case "gun": G.k.gun = int.Parse(p[1]); break;
                        case "para": G.k.para = int.Parse(p[1]); break;
                        case "itibar": G.Itibar(int.Parse(p[1]), "deneme"); break;
                        case "ihtiyac": G.k.tok = F(p[1]); G.k.su = F(p[2]); G.k.uyku = F(p[3]); break;
                        case "git": Oyuncu.Isinla(F(p[1]), F(p[2]), p.Length > 3 ? F(p[3]) : 0); break;      // git x z [yön]
                        case "yer": { var y = Rehber.yerler[p[1]]; Oyuncu.Isinla(y.x, y.z, 0); } break;       // yer kadir
                        case "motor": G.k.motor.var = true; Motor.Getir(Oyuncu.x, Oyuncu.z, p.Length > 1 ? F(p[1]) : Oyuncu.yon); if (Oyuncu.mod != Mod.Motor) Oyuncu.Bin(); break;   // motor [yön]
                        case "in": Oyuncu.In(true); break;
                        case "bak": Kamera.yaw = F(p[1]); if (p.Length > 2) Kamera.egim = F(p[2]); break;
                        case "tus": Girdi.Ver((Tus)Enum.Parse(typeof(Tus), p[1])); break;                     // tus Etk
                        case "tut": bek = TutSn(p[1], p.Length > 3 ? F(p[3]) : 1, F(p[2])); break;            // tut gaz 3 [değer]
                        case "bas": Tut(p[1], p.Length > 2 ? F(p[2]) : 1); break;                             // bas gaz [değer] (bırakana kadar)
                        case "birak": Tut(p[1], 0); break;
                        case "yuru": bek = Gider(F(p[1]), F(p[2]), p.Length > 3 ? F(p[3]) : 6, false); break; // yuru x z  (koşarak, yolu izleyerek)
                        case "sur": bek = Gider(F(p[1]), F(p[2]), p.Length > 3 ? F(p[3]) : 13, true); break;   // sur x z [hız]  (motor üstündeyken)
                        case "sec": Konusma.testSecim.Clear(); for (int i = 1; i < p.Length; i++) Konusma.testSecim.Enqueue(int.Parse(p[i]) - 1); break;   // sec 1 2 → sıradaki konuşma seçimleri (1'den başlar)
                        case "konus": { var k = Kisiler.Al(p[1]); Oyuncu.Isinla(k.x + Mathf.Sin(k.yon) * 1.6f, k.z + Mathf.Cos(k.yon) * 1.6f, k.yon + Mathf.PI); Oyun.Baslat(Kisiler.Sahne(k, k.konus())); } break;   // konus kadir
                        case "konusbitir": bek = KonusBitir(p.Length > 1 ? F(p[1]) : 25); break;          // E'ye basarak konuşmayı sonuna götürür (seçimler: sec)
                        case "beklebos": bek = Bos(p.Length > 1 ? F(p[1]) : 30); break;                       // konuşma/pencere bitene kadar bekler
                        case "kontrol": Kontrol(p[1]); break;                                                 // kontrol para>=300 (boşluksuz)
                        case "bekleol": bek = BekleOl(p[1], p.Length > 2 ? F(p[2]) : 20); break;              // bekleol mesgul==0 30
                        case "durum": Debug.Log("[durum] " + Durum()); break;
                        case "yaz": Debug.Log("[yaz] " + satir.Substring(3)); break;
                        case "hizli": G.test = p.Length < 2 || p[1] == "1"; break;
                        case "kayit": Debug.Log("[kayit] " + G.Kaydet() + " " + JsonUtility.ToJson(G.k)); break;
                        case "yukle": Oyun.Basla(false); break;                                               // kayıttan yeniden başlar (kayit; yukle; durum)
                        case "yeni": Oyun.Basla(true); break;
                        case "kam": { kamera = true; var t = Oyun.kam.transform; t.SetPositionAndRotation(new Vector3(F(p[1]), F(p[2]) + (p.Length > 6 ? 0 : Harita.Yuk(F(p[1]), F(p[3]))), F(p[3])), Quaternion.Euler(F(p[5]), F(p[4]), 0)); } break;   // kam x yükseklik z yön° eğim°
                        case "kambirak": kamera = false; break;
                        case "bekle": bek = Bekle(F(p[1])); break;
                        case "foto": bek = Foto(p[1]); break;
                        case "cik": Debug.Log("[test] bitti"); Application.Quit(); break;
                        default: if (ek.TryGetValue(p[0], out var f)) bek = f(p); else Debug.LogError("[test] bilinmeyen komut " + p[0]); break;
                    }
                }
                catch (Exception e) { Debug.LogException(e); }
                if (bek != null) yield return bek; yield return null;
            }
            calisiyor = false;
        }
        /// Otomatik yürüyüş/sürüş: yolu izleyip hedefe gider (yalnızca Girdi üzerinden, gerçek oyuncu gibi).
        static IEnumerator Gider(float hx, float hz, float hiz, bool mo)
        {
            var r = Harita.Rota(Oyuncu.x, Oyuncu.z, hx, hz); int i = Mathf.Min(1, r.Count - 1); float sx = Oyuncu.x, sz = Oyuncu.z, sk = 0, geri = 0, t = 0, dur = 0, yan = 0, enCok = G.test ? 200 : 120; r[r.Count - 1] = new Vector2(hx, hz);
            if (!mo) { if (Harita.Hip(hx - Oyuncu.x, hz - Oyuncu.z) < 45) { r.Clear(); r.Add(new Vector2(Oyuncu.x, Oyuncu.z)); r.Add(new Vector2(hx, hz)); i = 1; } }
            Girdi.oto = () =>
            {
                float dx = r[i].x - Oyuncu.x, dz = r[i].y - Oyuncu.z, u = Harita.Hip(dx, dz), a = Mathf.Atan2(dx, dz) + yan; bool son = i == r.Count - 1;
                if (mo && geri > 0) { Girdi.yon = new Vector2(.8f, 0); Girdi.gaz = 0; Girdi.fren = 1; Girdi.teker = Girdi.drift = false; return; } if (!mo) { Kamera.yaw = a; Girdi.yon = new Vector2(0, 1); Girdi.kos = hiz > 3; return; }
                float f = Harita.AciFark(Motor.yon, a), v = Mathf.Min(hiz, son ? Mathf.Max(2.5f, u * .8f) : Mathf.Max(5, u * .7f)); if (Mathf.Abs(f) > .5f) v = Mathf.Min(v, 4); Girdi.yon = new Vector2(Mathf.Clamp(f * 2.2f, -1, 1), 0); Girdi.gaz = Motor.hiz < v ? 1 : 0; Girdi.fren = Motor.hiz > v + 1.5f ? 1 : 0; Girdi.teker = Girdi.drift = false;
            };
            while (t < enCok) { if (mo && Oyuncu.mod == Mod.Yaya && G.OyuncuOzgur) { if (!Oyuncu.MotorYakin) Motor.Getir(Oyuncu.x, Oyuncu.z, Oyuncu.yon); Oyuncu.Bin(); } float u = Harita.Hip(r[i].x - Oyuncu.x, r[i].y - Oyuncu.z); if (i < r.Count - 1 && u < (mo ? 5.5f : 1.5f)) i++; else if (i == r.Count - 1 && u < (mo ? 2.2f : .5f)) break; dur = Oyuncu.hiz < (mo ? 1.2f : .4f) ? dur + Time.deltaTime : Mathf.Max(0, dur - Time.deltaTime * 3); yan = dur > 1.5f ? (dur % 4 < 2.7f ? 1.2f : -1.2f) : Mathf.MoveTowards(yan, 0, Time.deltaTime * 2); t += Time.deltaTime; if (mo) { sk += Time.deltaTime; if (geri > 0 && (geri -= Time.deltaTime) <= 0) { r = Harita.Rota(Oyuncu.x, Oyuncu.z, hx, hz); r[r.Count - 1] = new Vector2(hx, hz); i = Mathf.Min(1, r.Count - 1); } if (sk > 2.5f) { if (geri <= 0 && Harita.Hip(Oyuncu.x - sx, Oyuncu.z - sz) < 1) geri = 1.8f; sx = Oyuncu.x; sz = Oyuncu.z; sk = 0; } } yield return null; }
            Girdi.oto = mo ? () => { Girdi.yon = default; Girdi.gaz = 0; Girdi.fren = Motor.hiz > .5f ? 1 : 0; } : (Action)null; if (mo) { float q = 0; while (Motor.hiz > .6f && q < 3) { q += Time.deltaTime; yield return null; } Girdi.oto = null; }
            Debug.Log("[test] " + (t < enCok ? "vardı" : "KALDI varamadı") + $" {Oyuncu.x:0.0},{Oyuncu.z:0.0} ({t:0} sn)");
        }
        static IEnumerator TutSn(string ad, float v, float sn) { Tut(ad, v); yield return new WaitForSeconds(sn); Tut(ad, 0); }
        static IEnumerator Bekle(float sn) { yield return new WaitForSeconds(sn); }
        static IEnumerator Bos(float enCok) { float t = 0; yield return null; yield return null; while ((G.mesgul > 0 || G.kilit) && t < enCok) { t += Time.deltaTime; yield return null; } if (t >= enCok) Debug.LogError("[test] beklebos süresi doldu: " + Durum()); }
        static IEnumerator Foto(string yol) { if (SystemInfo.graphicsDeviceType == UnityEngine.Rendering.GraphicsDeviceType.Null) { Debug.Log("[test] foto atlandı (ekransız)"); yield break; } cekiyor = true; for (int i = 0; i < 3; i++) yield return null; yield return new WaitForEndOfFrame(); var x = new Texture2D(Screen.width, Screen.height, TextureFormat.RGB24, false); x.ReadPixels(new Rect(0, 0, Screen.width, Screen.height), 0, 0); File.WriteAllBytes(yol, x.EncodeToPNG()); UnityEngine.Object.Destroy(x); cekiyor = false; Debug.Log("[test] foto " + yol); }
    }
}
