using System.Collections.Generic;
using UnityEngine;

namespace Mahalle
{
    /// Dünyadaki yazılar (tabelalar, sokak levhaları). Yazı tipinin sabit dokusundan dörtgenlerle dizilir.
    public static class Yazi
    {
        static readonly Font[] tip = new Font[2]; static readonly List<Vector3>[] p = { new List<Vector3>(), new List<Vector3>() }; static readonly List<Vector3>[] n = { new List<Vector3>(), new List<Vector3>() }; static readonly List<Color32>[] c = { new List<Color32>(), new List<Color32>() }; static readonly List<Vector2>[] uv = { new List<Vector2>(), new List<Vector2>() };
        public static void Yukle() { tip[0] = Resources.Load<Font>("Yazi/TabelaBungee"); tip[1] = Resources.Load<Font>("Yazi/TabelaBarlow"); }
        static float Boy(Font f) => f.fontSize > 0 ? f.fontSize : 64;
        public static float Genislik(string s, int t) { float w = 0; var f = tip[t]; foreach (char ch in s) if (f.GetCharacterInfo(ch, out var i)) w += i.advance; return w / Boy(f); }
        /// yon: yazının baktığı açı (radyan). punto: harf boyu (m). enCok: sığacağı genişlik.
        public static void Ekle(string s, int t, Vector3 merkez, float yon, float punto, float enCok, Rk renk, float gece = .5f, float egim = 0)
        {
            var f = tip[t]; if (f == null) return; float w = Genislik(s, t) * punto; if (w > enCok) { punto *= enCok / w; w = enCok; }
            Vector3 nr = new Vector3(Mathf.Sin(yon), 0, Mathf.Cos(yon)), sag = new Vector3(-nr.z, 0, nr.x), ust = Vector3.up; float k = punto / Boy(f); if (egim != 0) { var q = Quaternion.AngleAxis(egim * Mathf.Rad2Deg, nr); sag = q * sag; ust = q * ust; }
            Vector3 o = merkez - sag * (w / 2) - ust * (punto * .36f); var r = renk.C32((byte)(gece * 255));
            foreach (char ch in s)
            {
                if (!f.GetCharacterInfo(ch, out var i)) continue;
                if (i.maxX > i.minX)
                {
                    Vector3 P(float x, float y) => o + sag * (x * k) + ust * (y * k);
                    p[t].Add(P(i.minX, i.minY)); p[t].Add(P(i.minX, i.maxY)); p[t].Add(P(i.maxX, i.maxY)); p[t].Add(P(i.maxX, i.minY)); uv[t].Add(i.uvBottomLeft); uv[t].Add(i.uvTopLeft); uv[t].Add(i.uvTopRight); uv[t].Add(i.uvBottomRight); for (int q = 0; q < 4; q++) { n[t].Add(nr); c[t].Add(r); }
                }
                o += sag * (i.advance * k);
            }
        }
        /// Sonradan değişen yazı (duvar yazısı): ortası (0,0,0), yüzü +z olan tek ağ. Bas'tan sonra çağrılır.
        public static Mesh TekAg(string s, float enCok, float punto, Rk renk)
        {
            if (tip[0] == null || p[0].Count > 0) return null; Ekle(s, 0, Vector3.zero, 0, punto, enCok, renk, .25f); if (p[0].Count == 0) return null; var g = AgKur(0, "TekYazi"); p[0].Clear(); n[0].Clear(); c[0].Clear(); uv[0].Clear(); return g;
        }
        static Mesh AgKur(int t, string ad)
        {
            var g = new Mesh { name = ad }; g.SetVertices(p[t]); g.SetNormals(n[t]); g.SetColors(c[t]); g.SetUVs(0, uv[t]); int k = p[t].Count / 4; var ix = new int[k * 6];
            for (int i = 0; i < k; i++) { int q = i * 6, v = i * 4; ix[q] = v; ix[q + 1] = v + 1; ix[q + 2] = v + 2; ix[q + 3] = v; ix[q + 4] = v + 2; ix[q + 5] = v + 3; } g.SetTriangles(ix, 0); return g;
        }
        /// Toplanan yazıları tek ağa çevirir; yazı dokusunu küçültme katmanlı (mip) kopyayla değiştirir.
        public static void Bas()
        { if (SystemInfo.graphicsDeviceType == UnityEngine.Rendering.GraphicsDeviceType.Null) return;
            for (int t = 0; t < 2; t++)
            {
                if (p[t].Count == 0) continue; var g = AgKur(t, "Yazi" + t); var m = t == 0 ? Cizim.yazi1 : Cizim.yazi2; var kay = tip[t].material.mainTexture; var rt = new RenderTexture(kay.width, kay.height, 0, RenderTextureFormat.ARGB32, RenderTextureReadWrite.Linear) { useMipMap = true, autoGenerateMips = true, filterMode = FilterMode.Trilinear, anisoLevel = 4, name = "TabelaYazi" + t };
                Graphics.Blit(kay, rt); m.mainTexture = rt; Cizim.Koy("Yazi" + t, g, m, false, false); p[t].Clear(); n[t].Clear(); c[t].Clear(); uv[t].Clear();
            }
        }
    }
}
