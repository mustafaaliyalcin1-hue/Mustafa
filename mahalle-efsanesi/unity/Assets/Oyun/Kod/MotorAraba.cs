using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    /// Tofaş'ın sürüşü: iki dingilli dönüş, yol tutuş sınırı, el freniyle kayma, yalpalayan gövde. Şahlanmaz, sürücüsünü fırlatmaz.
    /// Kolay sürülsün diye: tam kırınca kendiliğinden yavaşlar, direksiyon bırakılınca yola hizalanır, gaz kesilince motor freni tutar.
    public static partial class Motor
    {
        const float DINGIL = 2.44f; static float tutK = 1, donV, yanEg, gYunus, kopek, kopekV, bitSn, temas, sikT, kurT, kurY, kurSon, gercek; static bool elF;
        static readonly float[] DAIRE = { 1.22f, 0, -1.22f }; public const float ARABA_R = .8f;

        static void ArabaSifir() { tutK = 1; donV = gYunus = bitSn = temas = sikT = kurT = kurSon = 0; elF = false; }
        static void ArabaFizik(float dt, float gz, float fr)
        {
            bool bin = Oyuncu.mod == Mod.Motor; float ex = x, ez = z, v = Hip(vx, vz), eh = hiz, fx = Mathf.Sin(yon), fz = Mathf.Cos(yon), vf = vx * fx + vz * fz, vl = vx * fz - vz * fx, av = Mathf.Abs(vf);
            float gi = bin ? Girdi.yon.x : 0; don = Yak(don, gi, gi * don < 0 || Mathf.Abs(gi) < Mathf.Abs(don) ? 16 : Kar(11, 7, Kis(v / 20, 0, 1)), dt); if (vitesKes > 0) vitesKes -= dt; patinaj = false; zem = ZeminTur(x, z); elF = bin && Girdi.drift && !havada;
            // sıkışma: gaza basılıyken yarım saniye kıpırdayamazsa kendiliğinden geri çıkar, burnunu direksiyonun (yoksa boş yanın) tarafına çevirir
            temas -= dt; kurSon -= dt; sikT = bin && gz > .5f && fr <= 0 && temas > 0 && gercek < .9f ? sikT + dt : Mathf.Max(0, sikT - dt * 2); if (sikT > .45f) { sikT = 0; kurT = .8f; kurSon = 5; if (Mathf.Abs(don) > .2f) kurY = Mathf.Sign(don); } if (kurT > 0) { kurT -= dt; if (!bin || fr > 0 || gz <= 0 || havada) kurT = 0; else gz = 0; }
            if (!havada)
            {
                var q = G.k.motor; var A = Ozellik(q.hiz, q.fren, q.lastik); float vm = Vm(), b = v > 3 && vf > 0 ? Mathf.Atan2(-vl, vf) : 0; eg = (Rampa.Yer(x + fx * .3f, z + fz * .3f) - Rampa.Yer(x - fx, z - fz)) / 1.3f; egim = Yak(egim, eg, 8, dt);
                float kir = elF || tutK < .6f ? 0 : Kis((Mathf.Abs(don) - .4f) / .5f, 0, 1) * Kis((vf - 8.5f) / 4, 0, 1);   // hızlıyken tam kırınca: gaz kısılır, ön tekerler yavaşlatır
                float yk = Hava.Tutus; if (gz > 0) vf += Cekis(vf, vm) * gz * (vf < 0 ? 2.2f : 1) * (elF ? .35f : 1 - kir * .85f) * Mathf.Lerp(1, yk, .5f) * dt; vf -= kir * 15 * yk * dt;
                if (fr > 0) { if (vf > .3f && !(gz > .5f && vf < 1.2f)) vf = Mathf.Max(0, vf - A.fren * 1.35f * Hava.Fren * fr * dt); else if (gz > .5f) { patinaj = true; vf *= Mathf.Exp(-30 * dt); } else vf = Mathf.Max(-6.5f, vf - 4.6f * fr * dt); }
                else if (gz <= 0) vf -= Mathf.Sign(vf) * Mathf.Min(Mathf.Abs(vf), (2.6f + Mathf.Abs(vf) * .16f) * dt);
                if (elF) vf -= Mathf.Sign(vf) * Mathf.Min(Mathf.Abs(vf), 5.2f * yk * dt); if (vf > vm) vf -= (vf - vm) * 2.2f * dt; if (!bin) vf *= Mathf.Max(0, 1 - dt * 4); else if (Mathf.Abs(vf) > .15f) vf -= eg * 6.5f * dt;
                // yol tutuş: el freni arkayı bırakır; gazla kayma sürer, gaz kesilince toplanır
                float ab = Mathf.Abs(b); tutK = elF && v > 4 ? Yak(tutK, 0, 11, dt) : Mathf.Min(1, tutK + dt * (ab > .22f && gz > .3f && Mathf.Abs(don) > .3f ? .55f : 3.2f)); float yer = (zem == 0 || zem == 3 ? 1 : .72f) * Mathf.Lerp(1, yk, .6f), tut = A.tut * yer * Kar(.15f, 1.5f, tutK * tutK);
                float w = vf / DINGIL * Mathf.Tan(don * Kar(.6f, .12f, Kis((av - 3) / 19, 0, 1))), wm = A.tut * 2.1f * yer / Mathf.Max(2, av); w = Kis(w, -wm, wm); if (bin && vf > 4 && !elF && tutK > .9f) w += Hizala() * Kis(1 - Mathf.Abs(gi) / .15f, 0, 1) * Kis((vf - 4) / 5, 0, 1); if (tutK < .98f && vf > 2) { float wk = don * 2.15f * Kis(v / 9, .35f, 1); if (wk * b > 0) wk *= Kis(1.3f - ab, 0, 1); w = Kar(wk, w, tutK); }
                if (kurT > 0) { vf = Yak(vf, -3.6f, 8, dt); w = kurY * 1.3f; } donV = Yak(donV, w, 14, dt); yon += donV * dt; if (patinaj) yon += don * .5f * dt; float e = vl; vl *= Mathf.Exp(-tut * dt); kayan = Mathf.Abs(vl); vf += Mathf.Sign(vf) * Mathf.Abs(e - vl) * .22f; vx = fx * vf + fz * vl; vz = fz * vf - fx * vl;
                // kayma puanı: burun ile gidiş arasındaki açı
                bool kay_ = v > 4 && ab > .19f; driftAci = kay_ ? b : 0; kay = Yak(kay, kay_ ? Kis(ab / .7f, 0, 1) : 0, 12, dt); if (kay_) { if (!drift && bitSn <= 0) { driftPuan = 0; frenli = false; } drift = true; bitSn = .4f; if (fr > 0) frenli = true; driftPuan += v * ab * 14 * dt; } else { drift = false; if (bitSn > 0 && (bitSn -= dt) <= 0) DriftBit(); }
                yatis = Yak(yatis, Kis(-donV * vf * .0062f, -.085f, .085f), 7, dt); gYunus = Yak(gYunus, Kis(-ivmeS * .0042f, -.05f, .06f), 8, dt);
            }
            else { drift = false; driftAci = 0; yon += don * .15f * dt; burunV += (-.25f - burunV * 1.2f) * dt; burun += burunV * dt; }
            x += vx * dt; z += vz * dt; if (bin || v > .05f) ArabaCarpis(dt); gercek = Hip(x - ex, z - ez) / dt; if (temas > .1f && gercek < v * .5f) { float yv = Mathf.Exp(-9 * dt); vx *= yv; vz *= yv; }   // iki engelin arasında boşa hız birikmesin
            Dikey(dt, ex, ez); hiz = vx * Mathf.Sin(yon) + vz * Mathf.Cos(yon); ivmeS = Yak(ivmeS, Kis((hiz - eh) / dt, -16, 14), 14, dt);
            float ye = Mathf.Atan((Basamak.Yer(x - Mathf.Cos(yon) * .72f, z + Mathf.Sin(yon) * .72f) - Basamak.Yer(x + Mathf.Cos(yon) * .72f, z - Mathf.Sin(yon) * .72f)) / 1.44f); if (!havada) yanEg = Yak(yanEg, Kis(ye, -.3f, .3f), 9, dt); kopekV += (-kopek * 95 - kopekV * 2.6f + ivmeS * 1.6f + Mathf.Abs(donV) * 5) * dt; kopek = Kis(kopek + kopekV * dt, -1, 1);
        }
        /// Direksiyon bırakılınca gereken dönüş hızı: burun sokağa ≈25 dereceden yakınsa sokağa paralel olur, kaldırıma yanaşmışsa hafifçe içeri kırar.
        static float Hizala()
        {
            int c = Mathf.RoundToInt(yon / (Mathf.PI / 2)); float f = AciFark(yon, c * Mathf.PI / 2); if (Mathf.Abs(f) > .44f) return 0; bool yatay = (c & 1) != 0; float en = 6.3f, sap = 0;
            for (int i = 0; i < Kenarlar.Count; i++) { var k = Kenarlar[i]; if (k.yatay != yatay) continue; float a = yatay ? x : z, b0 = yatay ? k.x0 : k.z0, b1 = yatay ? k.x1 : k.z1; if (a < b0 - 4 || a > b1 + 4) continue; float d = yatay ? z - k.z0 : x - k.x0; if (Mathf.Abs(d) < Mathf.Abs(en)) { en = d; sap = 1; } }
            if (sap == 0) return 0; int s = c & 3; float sag = s == 0 ? en : s == 1 ? -en : s == 2 ? -en : en;   // sag: sokağın ortasından gidiş yönüne göre sağa uzaklık
            return Kis((f - Mathf.Sign(sag) * Kis((Mathf.Abs(sag) - 2.6f) * .14f, 0, .2f)) * 3.2f, -.9f, .9f);
        }
        /// Üç daireyle duvar: burun, orta, kuyruk. Sert vuruş ses, kıvılcım ve sarsıntıdır; kimse düşmez.
        static void ArabaCarpis(float dt)
        {
            float fx = Mathf.Sin(yon), fz = Mathf.Cos(yon); Vector2 nn = default; foreach (float u in DAIRE) { float px = x + fx * u, pz = z + fz * u, ox = px, oz = pz; var m = Carp(ref px, ref pz, ARABA_R, Mathf.Max(y, Rampa.Ek(px, pz) > 0 ? Rampa.Yer(px, pz) : y) + .3f); if (m == default) continue; float dx = px - ox, dz = pz - oz; x += dx; z += dz; nn += m; yon += Mathf.Sign(u) * (u == 0 ? 0 : .3f) * Kis(dx * fz - dz * fx, -.12f, .12f); }
            if (nn == default) return; nn.Normalize(); float k = vx * nn.x + vz * nn.y;
            // burundan dayanmışsa saplanmaz: gazla birlikte direksiyonun (yoksa yakın olan yanın) tarafına sıyrılır
            if (Oyuncu.mod == Mod.Motor) temas = .15f; if (temas > 0 && kurT <= 0 && nn.x * fx + nn.y * fz < -.3f) { float ta = Mathf.Atan2(-nn.y, nn.x), u1 = AciFark(yon, ta), u2 = AciFark(yon, ta + Mathf.PI), uf = Mathf.Abs(u1) < Mathf.Abs(u2) ? u1 : u2; if (sikT < .1f && kurSon <= 0) kurY = Mathf.Sign(uf); if (Girdi.gaz > .1f && Girdi.fren < .1f && Hip(vx, vz) < 3.5f && Mathf.Abs(uf) > .5f) yon += (Mathf.Abs(don) > .2f ? Mathf.Sign(don) : Mathf.Sign(uf)) * 1.5f * dt; }
            if (k >= 0) return; float sert = -k; bool sinir = x < SX0 + 2.4f || x > SX1 - 2.4f || z < SZ0 + 2.4f; k *= sert > 2.5f ? 1.22f : 1; vx -= nn.x * k; vz -= nn.y * k;
            if (sert > 2.5f && !sinir && Oyuncu.mod == Mod.Motor) { Tosla(sert, new Vector3(x - nn.x * 1.2f, y + .5f, z - nn.y * 1.2f)); if (sert > 4) { driftPuan = 0; drift = false; bitSn = 0; } }
            float tx = -nn.y, tz = nn.x; if (tx * fx + tz * fz < 0) { tx = -tx; tz = -tz; } float f = AciFark(yon, Mathf.Atan2(tx, tz)); if (Mathf.Abs(f) < 1.1f) yon += f * Mathf.Min(1, dt * 3.2f);
        }
        static float lafSn;
        /// Arabayla çarpma: gürültü, sarsıntı, içeriden bir laf.
        public static void Tosla(float sert, Vector3 p)
        {
            kopekV += 9; if (carpSn > 0) return; carpSn = .35f; Ses.Cal("carp", Mathf.Min(1, .45f + sert * .05f)); Kamera.sars = Mathf.Max(Kamera.sars, Mathf.Min(.5f, sert * .045f)); Kopru.Titret(35); for (int i = 0; i < 6; i++) Kivilcim(p); Olay.Yay("carpti", sert);
            if (sert > 9.5f && G.t > lafSn) { lafSn = G.t + 7; n.parla = .15f; Arayuz.KisaMesaj(G.Sec("Tampon görevini yaptı. Sen de yap, frene bas.", "Köpek hâlâ kafa sallıyor. Demek ki haklısın.", "Kaportacı Çekiç uzaktan duydu, gülümsedi.", "Duvar durdu, araba durdu, radyo devam ediyor."), 2); }
        }
        static void ArabaGoster(float dt, float gz)
        {
            bool bin = Oyuncu.mod == Mod.Motor; float v = Hip(vx, vz), ti = bin ? Kar(1, .3f, Kis(v / 8, 0, 1)) * (1 + gz) : 0; n.t.SetPositionAndRotation(new Vector3(x, y, z), Quaternion.AngleAxis(yon * Mathf.Rad2Deg, Vector3.up) * Quaternion.AngleAxis(-burun * Mathf.Rad2Deg, Vector3.right) * Quaternion.AngleAxis(-yanEg * Mathf.Rad2Deg, Vector3.forward));
            gidon = Yak(gidon, drift ? Kis(-driftAci * 1.1f, -1, 1) : bin ? don * Kar(1, .4f, Kis(v / 16, 0, 1)) : -.3f, 12, dt); if (!elF) tek += (hiz + (patinaj ? 16 : 0)) * dt / D.rOn; Arac.TofasKemik(n.m, gidon, tek, gYunus, yatis, kopek, Mathf.Sin(G.t * 74) * .0022f * ti - (on.fark + ar.fark) * -.25f); n.Yaz(dt);
        }
        /// Dükkânda duran araç: tekerler dönmez, gidon hafif kırık.
        public static void DurKemik(Nesne q, int tip) { if (tip == Arac.TOFAS) Arac.TofasKemik(q.m, -.35f, 0, 0, 0, Mathf.Sin(G.t * 2.2f) * .25f); else Arac.MotorKemik(q.m, Quaternion.identity, -.22f, 0, 0, tip); }
        /// Deneme sürücüsü: tuşla süren, 0,2 sn gecikmeli tepki veren biri; sekiz çizerek mahalleyi dolaşır. Yoldan taşma, çarpma ve düzeltme sayısını yazar (surucu <sn> [usta|acemi]).
        static readonly int[,] TURU = { { 1, 3 }, { 2, 3 }, { 2, 4 }, { 3, 4 }, { 3, 3 }, { 2, 3 }, { 2, 2 }, { 1, 2 } };
        static float olTas, olSap, olHiz; static int olCarp, olTus, olKose, olKayip;
        static System.Collections.IEnumerator SurucuDene(float sn, bool acemi)
        {
            int N = TURU.GetLength(0); Vector2 No(int i) { i = (i % N + N) % N; return new Vector2(VX[TURU[i, 0]], HZ[TURU[i, 1]]); } Vector2 Yn(int i) => (No(i + 1) - No(i)).normalized; Vector2 Sg(Vector2 v) => new Vector2(v.y, -v.x);   // Yn(i): i→i+1 kenarının yönü
            Vector2 Ko(int i) { Vector2 a = Yn(i - 1), b = Yn(i); return No(i) + (Sg(a) + Sg(b)) * (Mathf.Abs(Vector2.Dot(a, b)) > .5f ? 1 : 2); } int k = 0; Vector2 p0 = Ko(0) + Yn(0) * 6; Getir(p0.x, p0.y, Mathf.Atan2(Yn(0).x, Yn(0).y)); if (Oyuncu.mod != Mod.Motor) { Oyuncu.Isinla(p0.x, p0.y, yon); Oyuncu.Bin(); } yield return new WaitForSeconds(.8f);
            float t = 0, tut = 0, yol = 0, dur = 0, sapT = 0, sapS = 0, enT = 0, tk = 0; int tus = 0; olCarp = olTus = olKose = olKayip = 0; olTas = 0; float gz = 1, fr = 0; var gec = new System.Collections.Generic.Queue<(float t, float e, float w, float m, float v)>(); (float t, float e, float w, float m, float v) g = default; g.m = 99;
            Girdi.oto = () => { Girdi.yon = new Vector2(tus, 0); Girdi.gaz = gz; Girdi.fren = fr; Girdi.teker = Girdi.drift = false; };
            while (t < sn && Oyuncu.mod == Mod.Motor)
            {
                float dt = Time.deltaTime; t += dt; tut -= dt; yol += Mathf.Abs(hiz) * dt; tk -= dt; Vector2 p = new Vector2(x, z), A = Ko(k), B = Ko(k + 1), u = (B - A).normalized; float L = (B - A).magnitude, s = Vector2.Dot(p - A, u), v = Hip(vx, vz); Vector2 u2 = Yn(k + 1); if (s > L - 2.5f || s > L - 14 && Vector2.Dot(p - B, u2) > 0 && Mathf.Abs(Vector2.Dot(p - B, new Vector2(-u2.y, u2.x))) < Mathf.Abs(Vector2.Dot(p - A, new Vector2(-u.y, u.x)))) { k++; olKose++; continue; }
                float dis = Mathf.Abs(Vector2.Dot(p - A, new Vector2(-u.y, u.x))); dur = v < 1.2f ? dur + dt : 0; if (dis > 7 || s < -9 || dur > 3) { olKayip++; Debug.Log($"[surucu] {t:0.0} kayıp k{k} ({x:0},{z:0}) s {s:0.0}/{L:0} dis {dis:0.0} v {v:0.0} dur {dur:0.0} yon {yon:0.00}"); dur = 0; s = Kis(s, 4, L - 16); Getir((A + u * s).x, (A + u * s).y, Mathf.Atan2(u.x, u.y)); gec.Clear(); g = default; g.m = 99; continue; }
                float bak = 4 + v * .55f; Vector2 h = s + bak < L ? A + u * (s + bak) : B + (Ko(k + 2) - B).normalized * (s + bak - L); gec.Enqueue((t, AciFark(yon, Mathf.Atan2(h.x - x, h.y - z)), donH, L - s, v)); while (gec.Count > 0 && gec.Peek().t < t - .2f) g = gec.Dequeue();
                float e = g.e - g.w * .18f; int y = Mathf.Abs(e) > (tus == 0 ? .11f : .04f) ? (int)Mathf.Sign(e) : 0; if (y != tus && tut <= 0) { tus = y; tut = .09f; if (y != 0) olTus++; }
                if (acemi) { gz = g.m < 9 && g.v > 13 ? 0 : 1; fr = 0; } else { gz = g.m < 5 + g.v * .9f && g.v > 9.5f ? 0 : 1; fr = g.m < 2 + g.v * .55f && g.v > 10.5f ? 1 : 0; }
                float ta = YolUzak(x, z) - (YOL - .5f); if (ta > 0) { olTas += dt; enT = Mathf.Max(enT, ta); } if (s > 14 && L - s > 14) { sapT += dt; sapS += Mathf.Abs(Vector2.Dot(p - A, new Vector2(-u.y, u.x))) * dt; } if (carpSn > .3f && tk <= 0) { olCarp++; tk = .4f; var tc = Trafik.EnYakin(x, z, 6); Debug.Log($"[surucu] {t:0.0} çarpma k{k} ({x:0},{z:0}) s {s:0.0}/{L:0} v {v:0.0} trafik {(tc == null ? "yok" : tc.tip)}"); } yield return null;
            }
            Girdi.oto = null; olSap = sapS / Mathf.Max(.1f, sapT); olHiz = yol / t; Debug.Log($"[test] surucu {T.ad} {(acemi ? "acemi" : "usta")}: {olKose} köşe, yoldan çıkma {olKayip}, ort {olHiz:0.0} m/sn, taşma %{olTas / t * 100:0.0} (en çok {enT:0.0} m), çarpma {olCarp}, düz yolda sapma {olSap:0.00} m, düzeltme/dk {olTus / t * 60:0}");
        }
        static float donH, donE; static void DonOlc(float dt) { if (dt > 0) { donH = AciFark(donE, yon) / dt; donE = yon; } }
        static void SurucuKur() { Test.EkleSira("surucu", a => SurucuDene(Test.F(a[1]), a.Length > 2 && a[2] == "acemi")); Test.Deger("srtasma", () => olTas); Test.Deger("srcarpma", () => olCarp); Test.Deger("srsapma", () => olSap); Test.Deger("srkose", () => olKose); Test.Deger("srkayip", () => olKayip); }
        /// Verilen noktayı park hâlindeki arabanın dışına iter (yaya içinden geçmesin).
        public static bool GovdedenIt(ref float px, ref float pz, float r)
        {
            float dx = px - x, dz = pz - z; if (dx * dx + dz * dz > 7.5f) return false; float s = Mathf.Sin(yon), c = Mathf.Cos(yon), f = dx * s + dz * c, l = dx * c - dz * s, a = 2.05f + r, b = .84f + r; if (Mathf.Abs(f) >= a || Mathf.Abs(l) >= b) return false;
            if (a - Mathf.Abs(f) < b - Mathf.Abs(l)) f = Mathf.Sign(f) * a; else l = Mathf.Sign(l) * b; px = x + s * f + c * l; pz = z + c * f - s * l; return true;
        }
    }
}
