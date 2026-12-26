using UnityEngine;
using static Mahalle.Harita;

namespace Mahalle
{
    /// Tofaş'ın sürüşü: iki dingilli dönüş, yol tutuş sınırı, el freniyle kayma, yalpalayan gövde. Şahlanmaz, sürücüsünü fırlatmaz.
    public static partial class Motor
    {
        const float DINGIL = 2.44f; static float tutK = 1, donV, yanEg, gYunus, kopek, kopekV, bitSn; static bool elF;
        static readonly float[] DAIRE = { 1.22f, 0, -1.22f }; public const float ARABA_R = .8f;

        static void ArabaSifir() { tutK = 1; donV = gYunus = bitSn = 0; elF = false; }
        static void ArabaFizik(float dt, float gz, float fr)
        {
            bool bin = Oyuncu.mod == Mod.Motor; float ex = x, ez = z, v = Hip(vx, vz), eh = hiz, fx = Mathf.Sin(yon), fz = Mathf.Cos(yon), vf = vx * fx + vz * fz, vl = vx * fz - vz * fx, av = Mathf.Abs(vf);
            don = Yak(don, bin ? Girdi.yon.x : 0, Kar(9, 5, Kis(v / 20, 0, 1)), dt); if (vitesKes > 0) vitesKes -= dt; patinaj = false; zem = ZeminTur(x, z); elF = bin && Girdi.drift && !havada;
            if (!havada)
            {
                var q = G.k.motor; var A = Ozellik(q.hiz, q.fren, q.lastik); float vm = Vm(), b = v > 3 && vf > 0 ? Mathf.Atan2(-vl, vf) : 0; eg = (Rampa.Yer(x + fx * .3f, z + fz * .3f) - Rampa.Yer(x - fx, z - fz)) / 1.3f; egim = Yak(egim, eg, 8, dt);
                if (gz > 0) vf += Cekis(vf, vm) * gz * (vf < 0 ? 2.2f : 1) * (elF ? .35f : 1) * dt;
                if (fr > 0) { if (vf > .3f && !(gz > .5f && vf < 1.2f)) vf = Mathf.Max(0, vf - A.fren * fr * dt); else if (gz > .5f) { patinaj = true; vf *= Mathf.Exp(-30 * dt); } else vf = Mathf.Max(-6.5f, vf - 4.6f * fr * dt); }
                else if (gz <= 0) vf -= Mathf.Sign(vf) * Mathf.Min(Mathf.Abs(vf), (1.4f + Mathf.Abs(vf) * .05f) * dt);
                if (elF) vf -= Mathf.Sign(vf) * Mathf.Min(Mathf.Abs(vf), 5.2f * dt); if (vf > vm) vf -= (vf - vm) * 2.2f * dt; if (!bin) vf *= Mathf.Max(0, 1 - dt * 4); else if (Mathf.Abs(vf) > .15f) vf -= eg * 6.5f * dt;
                // yol tutuş: el freni arkayı bırakır; gazla kayma sürer, gaz kesilince toplanır
                float ab = Mathf.Abs(b); tutK = elF && v > 4 ? Yak(tutK, 0, 11, dt) : Mathf.Min(1, tutK + dt * (ab > .22f && gz > .3f ? .55f : 2.4f)); float yer = (zem == 0 || zem == 3 ? 1 : .72f), tut = A.tut * yer * Kar(.15f, 1, tutK * tutK);
                float w = vf / DINGIL * Mathf.Tan(don * Kar(.6f, .12f, Kis((av - 3) / 19, 0, 1))), wm = A.tut * 1.2f * yer / Mathf.Max(2, av); w = Kis(w, -wm, wm); if (tutK < .98f && vf > 2) { float wk = don * 2.15f * Kis(v / 9, .35f, 1); if (wk * b > 0) wk *= Kis(1.55f - ab, 0, 1); w = Kar(wk, w, tutK); }
                donV = Yak(donV, w, 10, dt); yon += donV * dt; if (patinaj) yon += don * .5f * dt; float e = vl; vl *= Mathf.Exp(-tut * dt); vf += Mathf.Sign(vf) * Mathf.Abs(e - vl) * .22f; vx = fx * vf + fz * vl; vz = fz * vf - fx * vl;
                // kayma puanı: burun ile gidiş arasındaki açı
                bool kay_ = v > 4 && ab > .19f; driftAci = kay_ ? b : 0; kay = Yak(kay, kay_ ? Kis(ab / .7f, 0, 1) : 0, 12, dt); if (kay_) { if (!drift && bitSn <= 0) { driftPuan = 0; frenli = false; } drift = true; bitSn = .4f; if (fr > 0) frenli = true; driftPuan += v * ab * 14 * dt; } else { drift = false; if (bitSn > 0 && (bitSn -= dt) <= 0) DriftBit(); }
                yatis = Yak(yatis, Kis(-donV * vf * .0062f, -.085f, .085f), 7, dt); gYunus = Yak(gYunus, Kis(-ivmeS * .0042f, -.05f, .06f), 8, dt);
            }
            else { drift = false; driftAci = 0; yon += don * .15f * dt; burunV += (-.25f - burunV * 1.2f) * dt; burun += burunV * dt; }
            x += vx * dt; z += vz * dt; if (bin || v > .05f) ArabaCarpis(dt); Dikey(dt, ex, ez); hiz = vx * Mathf.Sin(yon) + vz * Mathf.Cos(yon); ivmeS = Yak(ivmeS, Kis((hiz - eh) / dt, -16, 14), 14, dt);
            float ye = Mathf.Atan((Basamak.Yer(x - Mathf.Cos(yon) * .72f, z + Mathf.Sin(yon) * .72f) - Basamak.Yer(x + Mathf.Cos(yon) * .72f, z - Mathf.Sin(yon) * .72f)) / 1.44f); if (!havada) yanEg = Yak(yanEg, Kis(ye, -.3f, .3f), 9, dt); kopekV += (-kopek * 95 - kopekV * 2.6f + ivmeS * 1.6f + Mathf.Abs(donV) * 5) * dt; kopek = Kis(kopek + kopekV * dt, -1, 1);
        }
        /// Üç daireyle duvar: burun, orta, kuyruk. Sert vuruş ses, kıvılcım ve sarsıntıdır; kimse düşmez.
        static void ArabaCarpis(float dt)
        {
            float fx = Mathf.Sin(yon), fz = Mathf.Cos(yon); Vector2 nn = default; foreach (float u in DAIRE) { float px = x + fx * u, pz = z + fz * u, ox = px, oz = pz; var m = Carp(ref px, ref pz, ARABA_R, Mathf.Max(y, Rampa.Ek(px, pz) > 0 ? Rampa.Yer(px, pz) : y) + .3f); if (m == default) continue; float dx = px - ox, dz = pz - oz; x += dx; z += dz; nn += m; yon += Mathf.Sign(u) * (u == 0 ? 0 : .3f) * Kis(dx * fz - dz * fx, -.12f, .12f); }
            if (nn == default) return; nn.Normalize(); float k = vx * nn.x + vz * nn.y; if (k >= 0) return; float sert = -k; bool sinir = x < SX0 + 2.4f || x > SX1 - 2.4f || z < SZ0 + 2.4f; k *= sert > 2.5f ? 1.22f : 1; vx -= nn.x * k; vz -= nn.y * k;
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
        /// Verilen noktayı park hâlindeki arabanın dışına iter (yaya içinden geçmesin).
        public static bool GovdedenIt(ref float px, ref float pz, float r)
        {
            float dx = px - x, dz = pz - z; if (dx * dx + dz * dz > 7.5f) return false; float s = Mathf.Sin(yon), c = Mathf.Cos(yon), f = dx * s + dz * c, l = dx * c - dz * s, a = 2.05f + r, b = .84f + r; if (Mathf.Abs(f) >= a || Mathf.Abs(l) >= b) return false;
            if (a - Mathf.Abs(f) < b - Mathf.Abs(l)) f = Mathf.Sign(f) * a; else l = Mathf.Sign(l) * b; px = x + s * f + c * l; pz = z + c * f - s * l; return true;
        }
    }
}
