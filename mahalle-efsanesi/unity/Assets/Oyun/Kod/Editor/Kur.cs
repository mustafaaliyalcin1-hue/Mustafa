using System.IO;
using System.Linq;
using UnityEditor;
using UnityEditor.Build;
using UnityEditor.Build.Reporting;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

namespace Mahalle.EditorTools
{
    /// Projeyi baştan kurar (malzemeler, yazı tipleri, URP ayarı, sahne) ve derler.
    /// Komut satırı: -executeMethod Mahalle.EditorTools.Kur.Hazirla | LinuxDerle | WebDerle   (çıktı: -cikti <klasör>)
    public static class Kur
    {
        const string A = "Assets/Oyun/", R = A + "Resources/", AY = A + "Ayar/";
        const string TABELA = " ABCÇDEFGĞHIİJKLMNOÖPQRSŞTUÜVWXYZÂÎabcçdefgğhıijklmnoöpqrsştuüvwxyzâî0123456789.,:;!?'’\"()-–·/+%&*#₺";

        [MenuItem("Mahalle/Projeyi kur")]
        public static void Hazirla()
        {
            foreach (var d in new[] { R + "Malzeme", R + "Yazi", R + "Ayar", AY }) Directory.CreateDirectory(d); AssetDatabase.Refresh();
            Tabela(R + "Yazi/TabelaBungee.ttf", 72); Tabela(R + "Yazi/TabelaBarlow.ttf", 48); foreach (var f in new[] { "Baslik", "Govde", "Kalin", "Ikon" }) { var i = AssetImporter.GetAtPath(R + "Yazi/" + f + ".ttf") as TrueTypeFontImporter; if (i == null) continue; i.fontTextureCase = FontTextureCase.Dynamic; i.fontRenderingMode = FontRenderingMode.Smooth; i.includeFontData = true; i.SaveAndReimport(); }
            Malzeme("Yuzey", "Mahalle/Yuzey"); Malzeme("Kemikli", "Mahalle/Yuzey", "_KEMIK"); Malzeme("Parca", "Mahalle/Parca"); Malzeme("Deniz", "Mahalle/Deniz"); Malzeme("Gok", "Mahalle/Gok"); Malzeme("Yagis", "Mahalle/Yagis"); Malzeme("Yazi1", "Mahalle/Yazi"); Malzeme("Yazi2", "Mahalle/Yazi");
            Goruntu(); Urp(); Oyuncu(); Sahne(); AssetDatabase.SaveAssets(); Debug.Log("[kur] tamam");
        }
        static void Tabela(string yol, int boy)
        {
            var i = AssetImporter.GetAtPath(yol) as TrueTypeFontImporter; if (i == null) { Debug.LogError("[kur] yazı tipi yok " + yol); return; }
            i.fontSize = boy; i.fontTextureCase = FontTextureCase.CustomSet; i.customCharacters = TABELA; i.fontRenderingMode = FontRenderingMode.Smooth; i.characterPadding = 3; i.characterSpacing = 3; i.includeFontData = false; i.SaveAndReimport();
        }
        static void Malzeme(string ad, string golge, string anahtar = null)
        {
            string y = R + "Malzeme/" + ad + ".mat"; var s = Shader.Find(golge); if (s == null) { Debug.LogError("[kur] gölgelendirici yok " + golge); return; }
            var m = AssetDatabase.LoadAssetAtPath<Material>(y); if (m == null) { m = new Material(s); AssetDatabase.CreateAsset(m, y); } m.shader = s; if (anahtar != null) { m.EnableKeyword(anahtar); m.SetFloat("_Kemik", 1); } EditorUtility.SetDirty(m);
        }
        static T Ek<T>(VolumeProfile p) where T : VolumeComponent { if (p.TryGet<T>(out var c)) return c; c = p.Add<T>(false); c.name = typeof(T).Name; AssetDatabase.AddObjectToAsset(c, p); return c; }
        static void Goruntu()
        {
            string y = R + "Ayar/Goruntu.asset"; var p = AssetDatabase.LoadAssetAtPath<VolumeProfile>(y); if (p == null) { p = ScriptableObject.CreateInstance<VolumeProfile>(); AssetDatabase.CreateAsset(p, y); }
            var b = Ek<Bloom>(p); b.intensity.Override(.42f); b.threshold.Override(1.05f); b.scatter.Override(.62f); b.highQualityFiltering.Override(false); b.maxIterations.Override(5); var t = Ek<Tonemapping>(p); t.mode.Override(TonemappingMode.Neutral);
            var c = Ek<ColorAdjustments>(p); c.postExposure.Override(.12f); c.contrast.Override(9); c.saturation.Override(12); var v = Ek<Vignette>(p); v.intensity.Override(.2f); v.smoothness.Override(.45f); v.color.Override(new Color(.08f, .04f, .08f)); EditorUtility.SetDirty(p); foreach (var k in p.components) EditorUtility.SetDirty(k);
        }
        static void Yaz(SerializedObject o, string ad, object v) { var p = o.FindProperty(ad); if (p == null) { Debug.LogWarning("[kur] ayar yok: " + ad); return; } if (v is bool b) p.boolValue = b; else if (v is int i) { if (p.propertyType == SerializedPropertyType.Enum) p.intValue = i; else p.intValue = i; } else if (v is float f) p.floatValue = f; }
        static void Urp()
        {
            string y1 = AY + "Cizici.asset", y2 = AY + "Urp.asset"; var d = AssetDatabase.LoadAssetAtPath<UniversalRendererData>(y1); if (d == null) { d = ScriptableObject.CreateInstance<UniversalRendererData>(); AssetDatabase.CreateAsset(d, y1); ResourceReloader.ReloadAllNullIn(d, "Packages/com.unity.render-pipelines.universal"); }
            d.postProcessData = PostVeri(); d.renderingMode = RenderingMode.Forward; d.intermediateTextureMode = IntermediateTextureMode.Auto; EditorUtility.SetDirty(d);
            var u = AssetDatabase.LoadAssetAtPath<UniversalRenderPipelineAsset>(y2); if (u == null) { u = UniversalRenderPipelineAsset.Create(d); AssetDatabase.CreateAsset(u, y2); }
            u.supportsHDR = true; u.msaaSampleCount = 4; u.renderScale = 1; u.shadowDistance = 85; u.shadowCascadeCount = 2; u.supportsCameraDepthTexture = false; u.supportsCameraOpaqueTexture = false; u.useSRPBatcher = true; u.supportsDynamicBatching = false; u.colorGradingMode = ColorGradingMode.LowDynamicRange; u.colorGradingLutSize = 32; u.hdrColorBufferPrecision = HDRColorBufferPrecision._32Bits;
            var o = new SerializedObject(u); Yaz(o, "m_MainLightRenderingMode", 1); Yaz(o, "m_MainLightShadowsSupported", true); Yaz(o, "m_MainLightShadowmapResolution", 2048); Yaz(o, "m_AdditionalLightsRenderingMode", 0); Yaz(o, "m_AdditionalLightShadowsSupported", false); Yaz(o, "m_SoftShadowsSupported", true); Yaz(o, "m_SoftShadowQuality", 2); Yaz(o, "m_Cascade2Split", .28f); Yaz(o, "m_ShadowDepthBias", .6f); Yaz(o, "m_ShadowNormalBias", .6f); Yaz(o, "m_ReflectionProbeBlending", false); Yaz(o, "m_ReflectionProbeBoxProjection", false); Yaz(o, "m_SupportsLightCookies", false); Yaz(o, "m_SupportsLightLayers", false); Yaz(o, "m_SupportsTerrainHoles", false); Yaz(o, "m_EnableLODCrossFade", false); o.ApplyModifiedPropertiesWithoutUndo(); EditorUtility.SetDirty(u);
            GraphicsSettings.defaultRenderPipeline = u; int n = QualitySettings.names.Length; for (int i = 0; i < n; i++) { QualitySettings.SetQualityLevel(i, false); QualitySettings.renderPipeline = u; QualitySettings.vSyncCount = 0; }
        }
        static void Oyuncu()
        {
            PlayerSettings.companyName = "Kavaklidere"; PlayerSettings.productName = "Mahalle Efsanesi"; Surum(); PlayerSettings.colorSpace = ColorSpace.Linear; PlayerSettings.runInBackground = true; PlayerSettings.stripEngineCode = true; PlayerSettings.gcIncremental = true; PlayerSettings.defaultScreenWidth = 1280; PlayerSettings.defaultScreenHeight = 720; PlayerSettings.fullScreenMode = FullScreenMode.Windowed; PlayerSettings.resizableWindow = true; PlayerSettings.SplashScreen.show = false; PlayerSettings.SplashScreen.showUnityLogo = false;
            var w = NamedBuildTarget.WebGL; PlayerSettings.SetManagedStrippingLevel(w, ManagedStrippingLevel.High); PlayerSettings.SetIl2CppCodeGeneration(w, Il2CppCodeGeneration.OptimizeSize); PlayerSettings.SetUseDefaultGraphicsAPIs(BuildTarget.WebGL, false); PlayerSettings.SetGraphicsAPIs(BuildTarget.WebGL, new[] { GraphicsDeviceType.OpenGLES3 }); PlayerSettings.SetUseDefaultGraphicsAPIs(BuildTarget.StandaloneLinux64, false); PlayerSettings.SetGraphicsAPIs(BuildTarget.StandaloneLinux64, new[] { GraphicsDeviceType.OpenGLCore }); PlayerSettings.SetScriptingBackend(NamedBuildTarget.Standalone, ScriptingImplementation.Mono2x);
            PlayerSettings.WebGL.template = "PROJECT:Mahalle"; PlayerSettings.WebGL.compressionFormat = WebGLCompressionFormat.Gzip; PlayerSettings.WebGL.decompressionFallback = true; PlayerSettings.WebGL.dataCaching = true; PlayerSettings.WebGL.wasm2023 = true; PlayerSettings.WebGL.exceptionSupport = WebGLExceptionSupport.FullWithoutStacktrace; /* null ve dizi hataları oyunu çökertmesin; wasm2023 ile ucuz, iOS 16.4+ ister */ PlayerSettings.WebGL.initialMemorySize = 128; PlayerSettings.WebGL.maximumMemorySize = 1024; PlayerSettings.WebGL.memoryGrowthMode = WebGLMemoryGrowthMode.Geometric; PlayerSettings.WebGL.nameFilesAsHashes = false; PlayerSettings.WebGL.powerPreference = WebGLPowerPreference.HighPerformance; PlayerSettings.WebGL.showDiagnostics = false; PlayerSettings.WebGL.threadsSupport = false;
            var ps = new SerializedObject(AssetDatabase.LoadAllAssetsAtPath("ProjectSettings/ProjectSettings.asset")[0]); Yaz(ps, "activeInputHandler", 0); ps.ApplyModifiedPropertiesWithoutUndo();
        }
        static void Sahne()
        {
            string y = A + "Mahalle.unity"; var s = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single); new GameObject("Oyun").AddComponent<Oyun>(); EditorSceneManager.SaveScene(s, y); EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene(y, true) };
        }
        static string Cikti(string v) { var a = System.Environment.GetCommandLineArgs(); for (int i = 0; i < a.Length - 1; i++) if (a[i] == "-cikti") return a[i + 1]; return v; }
        static void Derle(BuildTarget t, string yol, BuildOptions o)
        {
            Hazirla(); var r = BuildPipeline.BuildPlayer(new BuildPlayerOptions { scenes = new[] { A + "Mahalle.unity" }, locationPathName = yol, target = t, options = o }); var s = r.summary; Debug.Log($"[kur] {s.result} {s.totalSize / 1048576f:0.0} MB {s.totalTime.TotalSeconds:0} sn hata {s.totalErrors}");
            if (s.result != BuildResult.Succeeded) { foreach (var m in r.steps.SelectMany(x => x.messages).Where(x => x.type == LogType.Error || x.type == LogType.Exception).Take(20)) Debug.LogError("[kur] " + m.content); if (Application.isBatchMode) EditorApplication.Exit(1); }
        }
        public static void LinuxDerle() => Derle(BuildTarget.StandaloneLinux64, Cikti("/tmp/mahalle-linux") + "/mahalle", BuildOptions.None);
        /// Sayfa yapı dosyalarını ?v=<sürüm> ile ister ve tarayıcı önbelleğine sürüm adıyla koyar: her derlemede değişmeli.
        static void Surum() => PlayerSettings.bundleVersion = "1.0." + System.DateTime.UtcNow.ToString("yyMMddHHmm", System.Globalization.CultureInfo.InvariantCulture);
        /// URP'nin son işlem verisinin kopyası: hiç kullanmadığımız film greni ve SMAA dokuları (yaklaşık 2,8 MB) yerine 4×4 boş doku. Boş bırakılamaz, URP geri doldurur.
        static PostProcessData PostVeri()
        {
            var asil = AssetDatabase.LoadAssetAtPath<PostProcessData>("Packages/com.unity.render-pipelines.universal/Runtime/Data/PostProcessData.asset");
            string yol = AY + "PostVeri.asset", dy = AY + "BosDoku.asset"; var bos = AssetDatabase.LoadAssetAtPath<Texture2D>(dy);
            if (bos == null) { bos = new Texture2D(4, 4, TextureFormat.RGBA32, false, true); bos.SetPixels32(new Color32[16]); bos.Apply(false, false); AssetDatabase.CreateAsset(bos, dy); }
            var v = AssetDatabase.LoadAssetAtPath<PostProcessData>(yol); if (v == null) { v = Object.Instantiate(asil); AssetDatabase.CreateAsset(v, yol); }
            if (v.textures.filmGrainTex != null) for (int i = 0; i < v.textures.filmGrainTex.Length; i++) v.textures.filmGrainTex[i] = bos;
            v.textures.smaaAreaTex = bos; v.textures.smaaSearchTex = bos; EditorUtility.SetDirty(v); return v;
        }
        public static void WebDerle() { UnityEditor.WebGL.UserBuildSettings.codeOptimization = UnityEditor.WebGL.WasmCodeOptimization.DiskSizeLTO; Surum(); Derle(BuildTarget.WebGL, Cikti("/tmp/mahalle-web"), BuildOptions.None); }
        public static void WebHizli() { UnityEditor.WebGL.UserBuildSettings.codeOptimization = UnityEditor.WebGL.WasmCodeOptimization.BuildTimes; Surum(); Derle(BuildTarget.WebGL, Cikti("/tmp/mahalle-web"), BuildOptions.None); }
    }

    /// Hiç kullanılmayan son işlem varyantları (film greni, bozulma, renk sapması, mercek kiri, hata ayıklama) derlemeye girmesin.
    class VaryantBuda : UnityEditor.Build.IPreprocessShaders
    {
        public int callbackOrder => 900;
        static readonly string[] AT = { "_FILM_GRAIN", "_DISTORTION", "_CHROMATIC_ABERRATION", "_BLOOM_HQ_DIRT", "_BLOOM_LQ_DIRT", "DEBUG_DISPLAY", "SCREEN_COORD_OVERRIDE", "_ENABLE_ALPHA_OUTPUT", "_DITHERING" };
        public void OnProcessShader(Shader s, UnityEditor.Rendering.ShaderSnippetData p, System.Collections.Generic.IList<UnityEditor.Rendering.ShaderCompilerData> l)
        {
            if (!s.name.StartsWith("Hidden/Universal")) return; var k = new System.Collections.Generic.List<UnityEngine.Rendering.LocalKeyword>();
            foreach (var a in AT) { var w = s.keywordSpace.FindKeyword(a); if (w.isValid) k.Add(w); }
            for (int i = l.Count - 1; i >= 0; i--) foreach (var w in k) if (l[i].shaderKeywordSet.IsEnabled(w)) { l.RemoveAt(i); break; }
        }
    }
}
