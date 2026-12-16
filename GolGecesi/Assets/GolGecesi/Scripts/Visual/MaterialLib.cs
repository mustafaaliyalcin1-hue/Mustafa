using System.Collections.Generic;
using UnityEngine;

namespace GolGecesi
{
    /// Malzemeler. Taban malzemeler Resources/GG klasöründe (editör kurulumu oluşturur) — böylece
    /// URP gölgelendiricileri yapıdan ayıklanmaz.
    public static class MaterialLib
    {
        static Material litBase, litNormalBase, unlitBase, transBase;
        static readonly Dictionary<Color, Material> litCache = new Dictionary<Color, Material>();
        static Font font;
        static Material fontMat;

        static Material LoadBase(string name, string shader)
        {
            var m = Resources.Load<Material>("GG/" + name);
            if (m == null)
            {
                var sh = Shader.Find(shader);
                if (sh == null) sh = Shader.Find("Universal Render Pipeline/Lit");
                m = new Material(sh);
            }
            return m;
        }

        public static Material Lit(Color c)
        {
            if (litBase == null) litBase = LoadBase("Lit", "Universal Render Pipeline/Lit");
            var m = new Material(litBase);
            m.SetColor("_BaseColor", c);
            m.color = c;
            return m;
        }

        /// Normal haritalı Lit (çim gibi yüzeyler).
        public static Material LitNormal(Texture2D tex, Texture2D normal, float bump, float smooth)
        {
            if (litNormalBase == null) litNormalBase = LoadBase("LitNormal", "Universal Render Pipeline/Lit");
            var m = new Material(litNormalBase);
            m.SetColor("_BaseColor", Color.white);
            m.SetTexture("_BaseMap", tex);
            m.mainTexture = tex;
            m.SetTexture("_BumpMap", normal);
            m.SetFloat("_BumpScale", bump);
            m.SetFloat("_Smoothness", smooth);
            m.EnableKeyword("_NORMALMAP");
            return m;
        }

        static Material litCutBase;
        /// Alfa kesmeli Lit (sırt numarası çıkartması).
        public static Material LitCutout(Texture2D tex, float smooth)
        {
            if (litCutBase == null) litCutBase = LoadBase("LitCutout", "Universal Render Pipeline/Lit");
            var m = new Material(litCutBase);
            m.SetColor("_BaseColor", Color.white);
            m.SetTexture("_BaseMap", tex);
            m.mainTexture = tex;
            m.SetFloat("_Smoothness", smooth);
            m.SetFloat("_AlphaClip", 1f);
            m.SetFloat("_Cutoff", 0.5f);
            m.EnableKeyword("_ALPHATEST_ON");
            return m;
        }

        public static Material LitShared(Color c)
        {
            if (litCache.TryGetValue(c, out var m) && m != null) return m;
            m = Lit(c); litCache[c] = m; return m;
        }

        public static Material LitTex(Texture2D tex, Vector2 tiling, float smooth = 0.2f)
        {
            var m = Lit(Color.white);
            m.SetTexture("_BaseMap", tex);
            m.mainTexture = tex;
            m.SetTextureScale("_BaseMap", tiling);
            m.SetFloat("_Smoothness", smooth);
            return m;
        }

        public static Material Unlit(Color c, Texture2D tex = null)
        {
            if (unlitBase == null) unlitBase = LoadBase("Unlit", "Universal Render Pipeline/Unlit");
            var m = new Material(unlitBase);
            m.SetColor("_BaseColor", c);
            m.color = c;
            if (tex != null) { m.SetTexture("_BaseMap", tex); m.mainTexture = tex; }
            return m;
        }

        /// Saydam (alfa karışımlı) unlit: çizgiler, file, gölge lekesi.
        public static Material Transparent(Color c, Texture2D tex = null)
        {
            if (transBase == null) transBase = LoadBase("UnlitTransparent", "Universal Render Pipeline/Unlit");
            var m = new Material(transBase);
            m.SetColor("_BaseColor", c);
            m.color = c;
            if (tex != null) { m.SetTexture("_BaseMap", tex); m.mainTexture = tex; }
            return m;
        }

        public static Material Emissive(Color c, float intensity)
        {
            var m = Lit(c);
            m.EnableKeyword("_EMISSION");
            m.SetColor("_EmissionColor", c * intensity);
            m.globalIlluminationFlags = MaterialGlobalIlluminationFlags.None;
            return m;
        }

        public static Font Font
        {
            get
            {
                if (font == null) font = Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf");
                return font;
            }
        }

        public static Material FontMaterial
        {
            get
            {
                if (fontMat == null)
                {
                    fontMat = new Material(Font.material);
                }
                return fontMat;
            }
        }
    }
}
