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
            new An(0, 0x0b1533, 0x22305a, 0x8fa8e8, .34f, 0x6076c0, .3f, 1), new An(4.8f, 0x101c40, 0x3a3f68, 0x8fa8e8, .32f, 0x6076c0, .3f, 1), new An(6.2f, 0x4a72a8, 0xf3b489, 0xffb27a, .85f, 0xb9b4d0, .46f, .5f), new An(7.8f, 0x3f8ad0, 0xdfe6dc, 0xffe0b0, 1.3f, 0xcfe2f2, .56f, 0),
            new An(12.5f, 0x2f7ed2, 0xc4e0ee, 0xfff1d8, 1.55f, 0xd0e4f5, .6f, 0), new An(16.5f, 0x3d86cc, 0xead9bd, 0xffd99a, 1.5f, 0xd6dce8, .56f, 0), new An(18.8f, 0x4a66a6, 0xf79a5c, 0xff9450, 1.25f, 0xc9adb8, .5f, .2f), new An(20.1f, 0x26315f, 0xb8607a, 0xe08a90, .4f, 0x8a84b8, .38f, .85f), new An(21.3f, 0x0f1a3d, 0x2c3866, 0x8fa8e8, .34f, 0x6076c0, .3f, 1), new An(24, 0x0b1533, 0x22305a, 0x8fa8e8, .34f, 0x6076c0, .3f, 1) };
        public static float gece; public static Light gunes; public static Vector3 yon;
        static readonly int OU = Shader.PropertyToID("_OrtamUst"), OO = Shader.PropertyToID("_OrtamOrta"), OA = Shader.PropertyToID("_OrtamAlt"), GU = Shader.PropertyToID("_GokUst"), GF = Shader.PropertyToID("_GokUfuk"), GG = Shader.PropertyToID("_GokGunes"), SR = Shader.PropertyToID("_SisRenk"), SG = Shader.PropertyToID("_SisGunes"), SV = Shader.PropertyToID("_SisVeri"), GY = Shader.PropertyToID("_GunYon"), LR = Shader.PropertyToID("_LambaRenk"), PN = Shader.PropertyToID("_Pencere"), AY = Shader.PropertyToID("_AyYon"), GD = Shader.PropertyToID("_GunesDaire"), BV = Shader.PropertyToID("_BulutVeri"), BR = Shader.PropertyToID("_BulutRenk"), BA = Shader.PropertyToID("_BulutAlt"), DS = Shader.PropertyToID("_DenizSig"), DD = Shader.PropertyToID("_DenizDerin"), KY = Shader.PropertyToID("_Kiyi"), FK = Shader.PropertyToID("_FarKonum"), FY = Shader.PropertyToID("_FarYon"), FR = Shader.PropertyToID("_FarRenk");
        static Vector4 L(Rk r, float k = 1) => new Vector4(r.r * k, r.g * k, r.b * k, 1);

        public static void Kur()
        {
            var g = new GameObject("Gunes"); gunes = g.AddComponent<Light>(); gunes.type = LightType.Directional; gunes.shadows = LightShadows.Soft; gunes.shadowStrength = 1; gunes.shadowBias = .05f; gunes.shadowNormalBias = .35f; var ek = g.AddComponent<UniversalAdditionalLightData>(); ek.usePipelineSettings = false; ek.softShadowQuality = SoftShadowQuality.Medium;
            RenderSettings.skybox = Cizim.gok; RenderSettings.sun = gunes; RenderSettings.fog = false; RenderSettings.ambientMode = AmbientMode.Flat; RenderSettings.ambientLight = Color.black; RenderSettings.defaultReflectionMode = DefaultReflectionMode.Custom;
            Shader.SetGlobalVector(DS, L(0x4fbfb4)); Shader.SetGlobalVector(DD, L(0x135a78)); Shader.SetGlobalVector(KY, new Vector4(131.5f, 0, 0, 0)); FarKapat(); Deniz();
        }
        static void Deniz()
        {
            var xs = new System.Collections.Generic.List<float>(); var zs = new System.Collections.Generic.List<float>(); for (float x = -760; x <= 860;) { xs.Add(x); x += x < -200 || x > 300 ? 40 : 6; } for (float z = 122; z <= 900;) { zs.Add(z); z += z < 230 ? 5 : z < 400 ? 20 : 60; }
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
            bool gun = s > 5.6f && s < 20.4f; float q = gun ? (s - 5.6f) / 14.8f : ((s < 12 ? s + 24 : s) - 20.4f) / 9.2f, y = Mathf.Sin(q * Mathf.PI), dx = Mathf.Cos(q * Mathf.PI); yon = new Vector3(dx * .85f, .1f + y * .8f, gun ? .42f : -.3f).normalized; float guc = Mathf.Lerp(a.guc, b.guc, t) * Mathf.Min(1, y * 7 + .1f);
            gunes.transform.rotation = Quaternion.LookRotation(-yon); gunes.color = isik.C(); gunes.intensity = guc; float dusuk = gun ? 1 - Harita.Yum(.15f, .6f, y) : 0;
            Shader.SetGlobalVector(OU, L(Rk.Karis(ortam, tepe, .25f), og)); Shader.SetGlobalVector(OO, L(Rk.Karis(ortam, ufuk, .5f), og * .82f)); Shader.SetGlobalVector(OA, L(Rk.Karis(0xb09a78, 0x3a3f5e, gece), og * .62f));
            Shader.SetGlobalVector(GU, L(tepe)); Shader.SetGlobalVector(GF, L(ufuk)); Shader.SetGlobalVector(GG, L(isik, gun ? .35f + dusuk * .5f : .1f)); Rk sis = Rk.Karis(ufuk, tepe, .18f); Shader.SetGlobalVector(SR, L(sis)); Shader.SetGlobalVector(SG, L(isik, gun ? .12f + dusuk * .3f : 0)); Shader.SetGlobalVector(SV, new Vector4(Mathf.Lerp(.0031f, .0042f, gece), .004f, 0, 0));
            Shader.SetGlobalVector(GY, new Vector4(yon.x, yon.y, yon.z, gun ? 1 : 0)); float lamba = Harita.Yum(.3f, .8f, gece); Shader.SetGlobalVector(LR, new Vector4(1.35f, .82f, .4f, 1) * lamba); Shader.SetGlobalVector(PN, new Vector4(gece > .3f ? Mathf.Max(.046f, PencereOran(s)) : 0, lamba, 0, 0));
            Shader.SetGlobalVector(AY, new Vector4(-.42f, .5f, .76f, Harita.Yum(.6f, 1, gece))); Shader.SetGlobalVector(GD, L(isik, 9)); Shader.SetGlobalVector(BV, new Vector4(.47f, Time.time, Harita.Yum(.6f, 1, gece) * .9f, 0)); Shader.SetGlobalVector(BR, L(Rk.Karis(0xffffff, isik, .3f), Mathf.Lerp(1.05f, .16f, gece))); Shader.SetGlobalVector(BA, L(Rk.Karis(ufuk, tepe, .35f), Mathf.Lerp(.95f, .8f, gece)));
        }
    }
}
