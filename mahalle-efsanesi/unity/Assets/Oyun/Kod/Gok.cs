using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

namespace Mahalle
{
    /// Saate göre gökyüzü, güneş/ay ışığı, dolgu ışığı, sis, lambalar ve deniz.
    public static class Gok
    {
        struct An { public float s; public Rk tepe, ufuk, isik, ortam; public float guc, og, gece; public An(float s, int t, int u, int i, float g, int o, float og, float gece) { this.s = s; tepe = t; ufuk = u; isik = i; guc = g; ortam = o; this.og = og; this.gece = gece; } }
        static readonly An[] ANA = {
            new An(0, 0x0c1a44, 0x263a72, 0x9db4f2, .4f, 0x5f7cd0, .36f, 1), new An(4.8f, 0x122250, 0x46487a, 0x9db4f2, .38f, 0x5f7cd0, .36f, 1), new An(6.2f, 0x4f7cc0, 0xffbf92, 0xffb27a, 1f, 0xa9acd8, .48f, .45f), new An(7.6f, 0x3f8fdc, 0xfbe6c4, 0xffd9a0, 1.5f, 0xbcd8f4, .54f, 0),
            new An(12.5f, 0x2a80dc, 0xbfe3f2, 0xfff0d2, 1.7f, 0xc4def6, .58f, 0), new An(16.5f, 0x3a88d6, 0xf4e0ba, 0xffdc9c, 1.65f, 0xc4d2ec, .54f, 0), new An(18.7f, 0x4a68b4, 0xffb070, 0xffa35c, 1.6f, 0x9c98d2, .5f, .18f), new An(19.8f, 0x35427e, 0xe8808a, 0xff9a80, .7f, 0x8488cc, .44f, .7f), new An(21, 0x10204c, 0x34437c, 0x9db4f2, .4f, 0x5f7cd0, .37f, 1), new An(24, 0x0c1a44, 0x263a72, 0x9db4f2, .4f, 0x5f7cd0, .36f, 1) };
        public static float gece; public static Light gunes; public static Vector3 yon;
        static readonly int OU = Shader.PropertyToID("_OrtamUst"), OO = Shader.PropertyToID("_OrtamOrta"), OA = Shader.PropertyToID("_OrtamAlt"), GU = Shader.PropertyToID("_GokUst"), GF = Shader.PropertyToID("_GokUfuk"), GG = Shader.PropertyToID("_GokGunes"), SR = Shader.PropertyToID("_SisRenk"), SG = Shader.PropertyToID("_SisGunes"), SV = Shader.PropertyToID("_SisVeri"), GY = Shader.PropertyToID("_GunYon"), LR = Shader.PropertyToID("_LambaRenk"), PN = Shader.PropertyToID("_Pencere"), AY = Shader.PropertyToID("_AyYon"), GD = Shader.PropertyToID("_GunesDaire"), BV = Shader.PropertyToID("_BulutVeri"), BR = Shader.PropertyToID("_BulutRenk"), BA = Shader.PropertyToID("_BulutAlt"), DS = Shader.PropertyToID("_DenizSig"), DD = Shader.PropertyToID("_DenizDerin"), KY = Shader.PropertyToID("_Kiyi"), FK = Shader.PropertyToID("_FarKonum"), FY = Shader.PropertyToID("_FarYon"), FR = Shader.PropertyToID("_FarRenk");
        static Vector4 L(Rk r, float k = 1) => new Vector4(r.r * k, r.g * k, r.b * k, 1);

        public static void Kur()
        {
            var g = new GameObject("Gunes"); gunes = g.AddComponent<Light>(); gunes.type = LightType.Directional; gunes.shadows = LightShadows.Soft; gunes.shadowStrength = 1; gunes.shadowBias = .05f; gunes.shadowNormalBias = .35f; var ek = g.AddComponent<UniversalAdditionalLightData>(); ek.usePipelineSettings = false; ek.softShadowQuality = SoftShadowQuality.Medium;
            RenderSettings.skybox = Cizim.gok; RenderSettings.sun = gunes; RenderSettings.fog = false; RenderSettings.ambientMode = AmbientMode.Flat; RenderSettings.ambientLight = Color.black; RenderSettings.defaultReflectionMode = DefaultReflectionMode.Custom;
            Shader.SetGlobalVector(DS, L(0x43c6ba)); Shader.SetGlobalVector(DD, L(0x0f628c)); Shader.SetGlobalVector(KY, new Vector4(131.5f, 0, 0, 0)); FarKapat(); Deniz();
        }
        static void Deniz()
        {
            var xs = new System.Collections.Generic.List<float>(); var zs = new System.Collections.Generic.List<float>(); for (float x = -760; x <= 1120;) { xs.Add(x); x += x < -200 || x > 560 ? 40 : 6; } for (float z = 122; z <= 900;) { zs.Add(z); z += z < 230 ? 5 : z < 400 ? 20 : 60; }
            var v = new Vector3[xs.Count * zs.Count]; var ix = new int[(xs.Count - 1) * (zs.Count - 1) * 6]; int q = 0; for (int i = 0; i < xs.Count; i++) for (int j = 0; j < zs.Count; j++) { int k = i * zs.Count + j; v[k] = new Vector3(xs[i], Harita.DENIZ, zs[j]); if (i == xs.Count - 1 || j == zs.Count - 1) continue; int b = k + zs.Count; ix[q++] = k; ix[q++] = k + 1; ix[q++] = b + 1; ix[q++] = k; ix[q++] = b + 1; ix[q++] = b; }
            var g = new Mesh { name = "Deniz" }; g.vertices = v; g.triangles = ix; g.RecalculateBounds(); Cizim.Koy("Deniz", g, Cizim.deniz, false, false);
        }
        public static void Far(Vector3 yer, Vector3 yon, float guc) { Shader.SetGlobalVector(FK, yer); Shader.SetGlobalVector(FY, new Vector4(yon.x, yon.y, yon.z, .78f)); Shader.SetGlobalVector(FR, new Vector4(1.5f, 1.25f, .85f, 0) * guc); }
        public static void FarKapat() => Shader.SetGlobalVector(FR, Vector4.zero);

        /// Yanan pencere oranı: akşam dolar, gece yarısından sonra seyrelir.
        static float PencereOran(float s) { if (s < 12) s += 24; (float, float)[] e = { (17.6f, 0), (19, .4f), (21, .85f), (23, .62f), (25, .25f), (28, .1f), (30, .2f), (31, 0) }; for (int i = 0; i < e.Length - 1; i++) if (s >= e[i].Item1 && s < e[i + 1].Item1) return Mathf.Lerp(e[i].Item2, e[i + 1].Item2, (s - e[i].Item1) / (e[i + 1].Item1 - e[i].Item1)); return 0; }

        public static void Guncelle(float s, Vector3 odak)
        {
            int i = 0; while (i < ANA.Length - 2 && s >= ANA[i + 1].s) i++; An a = ANA[i], b = ANA[i + 1]; float t = Mathf.Clamp01((s - a.s) / (b.s - a.s)); gece = Mathf.Lerp(a.gece, b.gece, t); Rk tepe = Rk.Karis(a.tepe, b.tepe, t), ufuk = Rk.Karis(a.ufuk, b.ufuk, t), isik = Rk.Karis(a.isik, b.isik, t), ortam = Rk.Karis(a.ortam, b.ortam, t); float og = Mathf.Lerp(a.og, b.og, t);
            float kp = Hava.kapali, ss = Hava.sis; Hava.Yaz(odak); if (kp > .001f) { Rk gt = Rk.Karis(0x8f9ba8, 0x151c30, gece), gu = Rk.Karis(0xc2cad0, 0x252d42, gece); tepe = Rk.Karis(tepe, gt, kp * .85f); ufuk = Rk.Karis(ufuk, gu, kp * .85f); isik = Rk.Karis(isik, 0xd6dee8, kp * .6f); ortam = Rk.Karis(ortam, Rk.Karis(0xc2ccd8, 0x5f74a8, gece), kp * .6f); og *= 1 + kp * .1f; }
            bool gun = s > 5.6f && s < 20.4f; float q = gun ? (s - 5.6f) / 14.8f : ((s < 12 ? s + 24 : s) - 20.4f) / 9.2f, y = Mathf.Sin(q * Mathf.PI), dx = Mathf.Cos(q * Mathf.PI); yon = new Vector3(dx * .85f, .1f + y * .8f, gun ? .42f : -.3f).normalized; float guc = Mathf.Lerp(a.guc, b.guc, t) * Mathf.Min(1, y * 7 + .1f) * (1 - kp * .66f);
            gunes.transform.rotation = Quaternion.LookRotation(-yon); gunes.color = isik.C(); gunes.intensity = guc; float dusuk = gun ? 1 - Harita.Yum(.15f, .6f, y) : 0;
            Shader.SetGlobalVector(OU, L(Rk.Karis(ortam, tepe, .25f), og)); Shader.SetGlobalVector(OO, L(Rk.Karis(ortam, ufuk, .5f), og * .82f)); Shader.SetGlobalVector(OA, L(Rk.Karis(0xb09a78, 0x3a3f5e, gece), og * .62f));
            Shader.SetGlobalVector(GU, L(tepe)); Shader.SetGlobalVector(GF, L(ufuk)); Shader.SetGlobalVector(GG, L(isik, gun ? .35f + dusuk * .5f : .1f)); Rk sis = Rk.Karis(ufuk, tepe, .3f); Shader.SetGlobalVector(SR, L(sis)); Shader.SetGlobalVector(SG, L(isik, gun ? .12f + dusuk * .3f : 0)); Shader.SetGlobalVector(SV, new Vector4(Mathf.Lerp(.0019f, .0023f, gece) + ss * ss * .016f + kp * .0004f, Mathf.Lerp(.004f, .001f, ss), Mathf.Lerp(.9f, .97f, ss), 0));
            if (G.icerde)   // evin içi: sis yok, pencereden vuran ılık ışık, akşam ampul
            {
                Rk amp = Rk.Karis(0xfff0d8, 0xffc88a, gece); float ac = Mathf.Lerp(.62f, .5f, gece); Shader.SetGlobalVector(OU, L(Rk.Karis(amp, 0xffffff, .2f), ac)); Shader.SetGlobalVector(OO, L(amp, ac * .9f)); Shader.SetGlobalVector(OA, L(Rk.Karis(amp, 0xb07a4a, .6f), ac * .75f)); Shader.SetGlobalVector(SV, Vector4.zero);
                gunes.transform.rotation = Quaternion.LookRotation(new Vector3(.42f, -.78f, -.46f)); gunes.color = Rk.Karis(isik, amp, .3f + gece * .6f).C(); gunes.intensity = Mathf.Lerp(1.1f, .55f, gece);
            }
            Shader.SetGlobalVector(GY, new Vector4(yon.x, yon.y, yon.z, gun ? 1 : 0)); float lamba = Harita.Yum(.3f, .8f, gece); Shader.SetGlobalVector(LR, new Vector4(1.7f, 1f, .46f, 1) * lamba); Shader.SetGlobalVector(PN, new Vector4(gece > .3f ? Mathf.Max(.046f, PencereOran(s)) : 0, lamba, 0, 0));
            Shader.SetGlobalVector(AY, new Vector4(-.42f, .5f, .76f, Harita.Yum(.6f, 1, gece))); Shader.SetGlobalVector(GD, L(isik, 9 * (1 - kp))); Shader.SetGlobalVector(BV, new Vector4(.43f + kp * .32f, Time.time, Harita.Yum(.6f, 1, gece) * .9f, 0)); Shader.SetGlobalVector(BR, L(Rk.Karis(0xffffff, isik, .25f + dusuk * .45f), Mathf.Lerp(1.75f, .2f, gece) * (1 - kp * .45f))); Shader.SetGlobalVector(BA, L(Rk.Karis(Rk.Karis(ufuk, 0xffffff, .3f), tepe, .3f), Mathf.Lerp(1.15f, .8f, gece) * (1 - kp * .3f)));
        }
    }
}
