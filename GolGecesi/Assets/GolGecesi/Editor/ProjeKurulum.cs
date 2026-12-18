#if UNITY_EDITOR
using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Rendering;

namespace GolGecesi.EditorTools
{
    /// Sahneyi, taban malzemeleri ve yapı ayarlarını kurar. Menü: Gol Gecesi > Projeyi Kur
    /// Komut satırı: -executeMethod GolGecesi.EditorTools.ProjeKurulum.Kur / ...BuildLinux
    public static class ProjeKurulum
    {
        const string ScenePath = "Assets/GolGecesi/Sahneler/Mac.unity";

        [MenuItem("Gol Gecesi/Projeyi Kur")]
        public static void Kur()
        {
            Directory.CreateDirectory("Assets/GolGecesi/Resources/GG");
            Directory.CreateDirectory("Assets/GolGecesi/Sahneler");
            AssetDatabase.Refresh();

            MakeMat("Lit", "Universal Render Pipeline/Lit", false);
            MakeMat("Unlit", "Universal Render Pipeline/Unlit", false);
            MakeMat("UnlitTransparent", "Universal Render Pipeline/Unlit", true);
            MakeMat("LitNormal", "Universal Render Pipeline/Lit", false);
            MakeMat("LitCutout", "Universal Render Pipeline/Lit", false);
            AssetDatabase.SaveAssets();

            var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
            new GameObject("GolGecesi").AddComponent<GameRoot>();
            EditorSceneManager.SaveScene(scene, ScenePath);
            EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene(ScenePath, true) };

            PlayerSettings.productName = "Gol Gecesi";
            PlayerSettings.companyName = "GolGecesi";
            PlayerSettings.defaultInterfaceOrientation = UIOrientation.AutoRotation;
            PlayerSettings.allowedAutorotateToPortrait = false;
            PlayerSettings.allowedAutorotateToPortraitUpsideDown = false;
            PlayerSettings.allowedAutorotateToLandscapeLeft = true;
            PlayerSettings.allowedAutorotateToLandscapeRight = true;
            PlayerSettings.SetApplicationIdentifier(UnityEditor.Build.NamedBuildTarget.Android, "com.golgecesi.oyun");
            AssetDatabase.SaveAssets();
            Debug.Log("[GolGecesi] Kurulum tamam: " + ScenePath);
        }

        static void MakeMat(string name, string shader, bool transparent)
        {
            string path = $"Assets/GolGecesi/Resources/GG/{name}.mat";
            var sh = Shader.Find(shader);
            if (sh == null) { Debug.LogError("Gölgelendirici yok: " + shader); return; }
            var m = AssetDatabase.LoadAssetAtPath<Material>(path);
            if (m == null) { m = new Material(sh); AssetDatabase.CreateAsset(m, path); }
            m.shader = sh;
            if (transparent)
            {
                m.SetFloat("_Surface", 1f);
                m.SetFloat("_Blend", 0f);
                m.SetFloat("_SrcBlend", (float)BlendMode.SrcAlpha);
                m.SetFloat("_DstBlend", (float)BlendMode.OneMinusSrcAlpha);
                m.SetFloat("_SrcBlendAlpha", (float)BlendMode.One);
                m.SetFloat("_DstBlendAlpha", (float)BlendMode.OneMinusSrcAlpha);
                m.SetFloat("_ZWrite", 0f);
                m.SetFloat("_Cull", 0f);
                m.EnableKeyword("_SURFACE_TYPE_TRANSPARENT");
                m.renderQueue = (int)RenderQueue.Transparent;
                m.SetOverrideTag("RenderType", "Transparent");
            }
            // emisyon varyantı yapıdan atılmasın diye taban Lit'te açık bırakılır (siyah emisyon)
            if (name == "LitNormal") m.EnableKeyword("_NORMALMAP"); // çimin normal haritalı varyantı yapıda kalsın
            if (name == "LitCutout")
            {
                m.SetFloat("_AlphaClip", 1f); m.SetFloat("_Cutoff", 0.5f);
                m.EnableKeyword("_ALPHATEST_ON"); // sırt numarası çıkartmasının varyantı yapıda kalsın
                m.renderQueue = (int)RenderQueue.AlphaTest;
                m.SetOverrideTag("RenderType", "TransparentCutout");
            }
            if (name == "Lit")
            {
                m.EnableKeyword("_EMISSION");
                m.SetColor("_EmissionColor", Color.black);
            }
            EditorUtility.SetDirty(m);
        }

        public static void BuildLinux()
        {
            Kur();
            string outDir = System.Environment.GetEnvironmentVariable("GG_BUILD") ?? "Build/Linux";
            var opts = new BuildPlayerOptions
            {
                scenes = new[] { ScenePath },
                locationPathName = Path.Combine(outDir, "GolGecesi.x86_64"),
                target = BuildTarget.StandaloneLinux64,
                options = BuildOptions.None,
            };
            var r = BuildPipeline.BuildPlayer(opts);
            Debug.Log("[GolGecesi] Yapı sonucu: " + r.summary.result + " " + r.summary.totalErrors + " hata");
            if (r.summary.result != UnityEditor.Build.Reporting.BuildResult.Succeeded) EditorApplication.Exit(1);
        }

        public static void BuildAndroid()
        {
            Kur();
            var nt = UnityEditor.Build.NamedBuildTarget.Android;
            PlayerSettings.SetScriptingBackend(nt, ScriptingImplementation.IL2CPP);
            PlayerSettings.Android.targetArchitectures = AndroidArchitecture.ARM64;
            PlayerSettings.Android.minSdkVersion = AndroidSdkVersions.AndroidApiLevel26;
            PlayerSettings.SetGraphicsAPIs(BuildTarget.Android, new[] { UnityEngine.Rendering.GraphicsDeviceType.Vulkan, UnityEngine.Rendering.GraphicsDeviceType.OpenGLES3 });
            PlayerSettings.bundleVersion = "1.0";
            PlayerSettings.Android.bundleVersionCode = 10;
            EditorUserBuildSettings.buildAppBundle = false;
            string outDir = System.Environment.GetEnvironmentVariable("GG_BUILD") ?? "Build/Android";
            var opts = new BuildPlayerOptions
            {
                scenes = new[] { ScenePath },
                locationPathName = Path.Combine(outDir, "GolGecesi.apk"),
                target = BuildTarget.Android,
            };
            var r = BuildPipeline.BuildPlayer(opts);
            Debug.Log("[GolGecesi] Android yapı sonucu: " + r.summary.result + " " + r.summary.totalErrors + " hata");
            if (r.summary.result != UnityEditor.Build.Reporting.BuildResult.Succeeded) EditorApplication.Exit(1);
        }

        /// GitHub Pages için: gzip + tarayıcıda açma yedeği (sunucu başlık ayarı gerekmez).
        public static void BuildWebGL()
        {
            Kur();
            PlayerSettings.WebGL.template = "PROJECT:GolGecesi";
            PlayerSettings.WebGL.compressionFormat = WebGLCompressionFormat.Gzip;
            PlayerSettings.WebGL.decompressionFallback = true;
            PlayerSettings.WebGL.dataCaching = true;
            PlayerSettings.WebGL.memorySize = 512;
            PlayerSettings.runInBackground = true;
            string outDir = System.Environment.GetEnvironmentVariable("GG_BUILD") ?? "Build/WebGL";
            var opts = new BuildPlayerOptions
            {
                scenes = new[] { ScenePath },
                locationPathName = outDir,
                target = BuildTarget.WebGL,
            };
            var r = BuildPipeline.BuildPlayer(opts);
            Debug.Log("[GolGecesi] WebGL yapı sonucu: " + r.summary.result + " " + r.summary.totalErrors + " hata");
            if (r.summary.result != UnityEditor.Build.Reporting.BuildResult.Succeeded) EditorApplication.Exit(1);
        }
    }
}
#endif
