using UnityEngine;

namespace GolGecesi
{
    /// Kodla üretilen dokular (fotoğraf yok, telifsiz).
    public static class TexGen
    {
        static float Hash(int x, int y, int s)
        {
            unchecked
            {
                int h = x * 374761393 + y * 668265263 + s * 982451653;
                h = (h ^ (h >> 13)) * 1274126177;
                return ((h ^ (h >> 16)) & 0xffffff) / (float)0xffffff;
            }
        }

        /// Çim: ince yaprak dokusu + leke gürültüsü (döşenebilir).
        public static Texture2D Grass(int size = 512, int seed = 1)
        {
            var t = new Texture2D(size, size, TextureFormat.RGBA32, true);
            t.wrapMode = TextureWrapMode.Repeat;
            t.filterMode = FilterMode.Trilinear;
            t.anisoLevel = 8;
            var px = new Color32[size * size];
            Color baseC = new Color(0.17f, 0.36f, 0.12f);
            for (int y = 0; y < size; y++)
                for (int x = 0; x < size; x++)
                {
                    float n = Mathf.PerlinNoise((x + seed * 31) * 0.02f, y * 0.02f) * 0.5f
                            + Mathf.PerlinNoise(x * 0.08f + 100, (y + seed * 7) * 0.08f) * 0.3f
                            + Hash(x, y, seed) * 0.35f;
                    // yaprak çizgileri (dikey kısa çizgiler)
                    float blade = Hash(x, y / 3, seed + 9) > 0.86f ? 0.18f : 0f;
                    float v = 0.72f + n * 0.45f + blade;
                    Color c = baseC * v;
                    c.r += (Hash(x, y, seed + 3) - 0.5f) * 0.03f;
                    c.a = 1;
                    px[y * size + x] = c;
                }
            // döşenebilirlik için kenarları karıştır
            for (int y = 0; y < size; y++)
                for (int x = 0; x < 24; x++)
                {
                    float k = x / 24f;
                    var a = px[y * size + x]; var b = px[y * size + (size - 1 - x)];
                    px[y * size + x] = Color32.Lerp(b, a, 0.5f + k * 0.5f);
                }
            for (int x = 0; x < size; x++)
                for (int y = 0; y < 24; y++)
                {
                    float k = y / 24f;
                    var a = px[y * size + x]; var b = px[(size - 1 - y) * size + x];
                    px[y * size + x] = Color32.Lerp(b, a, 0.5f + k * 0.5f);
                }
            t.SetPixels32(px);
            t.Apply(true);
            return t;
        }

        /// Seyirci dokusu: sıra sıra kafa + gövde lekeleri.
        public static Texture2D Crowd(int w, int h, Color home, Color away, int seed)
        {
            var t = new Texture2D(w, h, TextureFormat.RGBA32, true);
            t.wrapMode = TextureWrapMode.Repeat;
            t.filterMode = FilterMode.Bilinear;
            var px = new Color32[w * h];
            Color seat = new Color(0.12f, 0.13f, 0.16f);
            for (int i = 0; i < px.Length; i++) px[i] = seat;
            int cell = 8;
            for (int cy = 0; cy < h / cell; cy++)
                for (int cx = 0; cx < w / cell; cx++)
                {
                    if (Hash(cx, cy, seed) < 0.12f) continue; // boş koltuk
                    float r = Hash(cx, cy, seed + 1);
                    Color shirt = r < 0.4f ? home : r < 0.7f ? away : Color.HSVToRGB(Hash(cx, cy, seed + 2), 0.4f, 0.6f);
                    shirt *= 0.6f + Hash(cx, cy, seed + 4) * 0.5f;
                    Color skin = Color.Lerp(new Color(0.85f, 0.68f, 0.55f), new Color(0.4f, 0.28f, 0.2f), Hash(cx, cy, seed + 5));
                    int ox = cx * cell + (int)(Hash(cx, cy, seed + 6) * 2);
                    int oy = cy * cell;
                    for (int y = 0; y < cell; y++)
                        for (int x = 0; x < cell; x++)
                        {
                            int X = ox + x, Y = oy + y;
                            if (X >= w || Y >= h) continue;
                            Color c = seat;
                            if (y < 5 && x >= 1 && x <= 6) c = shirt;              // gövde
                            else if (y >= 5 && y <= 7 && x >= 2 && x <= 5) c = skin; // kafa
                            px[Y * w + X] = c;
                        }
                }
            t.SetPixels32(px);
            t.Apply(true);
            return t;
        }

        /// Kale filesi: şeffaf zemin üzerinde ızgara.
        public static Texture2D Net(int size = 128)
        {
            var t = new Texture2D(size, size, TextureFormat.RGBA32, true);
            t.wrapMode = TextureWrapMode.Repeat;
            var px = new Color32[size * size];
            for (int y = 0; y < size; y++)
                for (int x = 0; x < size; x++)
                {
                    bool line = (x % 16) < 2 || (y % 16) < 2;
                    px[y * size + x] = line ? new Color32(240, 240, 240, 230) : new Color32(255, 255, 255, 0);
                }
            t.SetPixels32(px);
            t.Apply(true);
            return t;
        }

        /// Yumuşak daire (oyuncu seçim halkası / gölge lekesi)
        public static Texture2D Ring(int size, bool filled)
        {
            var t = new Texture2D(size, size, TextureFormat.RGBA32, false);
            t.wrapMode = TextureWrapMode.Clamp;
            var px = new Color32[size * size];
            float c = (size - 1) * 0.5f;
            for (int y = 0; y < size; y++)
                for (int x = 0; x < size; x++)
                {
                    float d = Mathf.Sqrt((x - c) * (x - c) + (y - c) * (y - c)) / c;
                    float a = filled ? Mathf.Clamp01(1 - d) : Mathf.Clamp01(1 - Mathf.Abs(d - 0.82f) / 0.12f);
                    px[y * size + x] = new Color(1, 1, 1, a);
                }
            t.SetPixels32(px);
            t.Apply();
            return t;
        }

        /// Reklam panosu: koyu zemin üzerinde hayali sponsor yazısı yerine soyut şeritler.
        public static Texture2D Board(int w, int h, Color a, Color b, int seed)
        {
            var t = new Texture2D(w, h, TextureFormat.RGBA32, true);
            t.wrapMode = TextureWrapMode.Repeat;
            var px = new Color32[w * h];
            for (int y = 0; y < h; y++)
                for (int x = 0; x < w; x++)
                {
                    float u = x / (float)w;
                    float stripe = Mathf.Repeat(u * 6f + y / (float)h * 0.6f, 1f);
                    Color c = stripe < 0.5f ? a : b;
                    if (y < 3 || y > h - 4) c = Color.white * 0.9f;
                    px[y * w + x] = c;
                }
            t.SetPixels32(px);
            t.Apply(true);
            return t;
        }
    }
}
