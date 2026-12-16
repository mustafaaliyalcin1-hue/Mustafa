using UnityEngine;

namespace GolGecesi
{
    /// MODEL SLOT: Oyuncu gövdesi. Varsayılan: gerçekçi insan modeli (FootballerBody.Real.cs, Quaternius CC0).
    /// Model yüklenemezse ya da -ilkel / -sim ise bu dosyadaki ilkel şekilli gövde + prosedürel animasyon kullanılır.
    /// Arayüz: Build, Tick, OnState, Dive, Header, CelebrateBig.
    public partial class FootballerBody : MonoBehaviour
    {
        Transform root, hips, torso, head, legL, legR, kneeL, kneeR, armL, armR, elbowL, elbowR;
        float phase, kickT = -1, headerT = -1, celebrateT = -1, diveSide;
        PState st;
        float stT;
        bool big;

        static Material Mat(Color c, float smooth = 0.25f)
        {
            var m = MaterialLib.Lit(c);
            m.SetFloat("_Smoothness", smooth);
            return m;
        }

        // ------------------------------------------------------------ pürüzsüz gövde parçaları (loft)
        // Her kesit: (y, yarıçap x, yarıçap z, z kayması). Uçta yarıçap 0 olan kesit ucu kapatır.
        static readonly System.Collections.Generic.Dictionary<string, Mesh> meshCache = new System.Collections.Generic.Dictionary<string, Mesh>();

        static Mesh Loft(string key, float[,] sec, int seg = 18, bool alongZ = false)
        {
            if (meshCache.TryGetValue(key, out var cached) && cached != null) return cached;
            int rings = sec.GetLength(0);
            float y0 = sec[0, 0], y1 = sec[rings - 1, 0];
            var v = new Vector3[rings * (seg + 1)];
            var uv = new Vector2[v.Length];
            var tri = new int[(rings - 1) * seg * 6];
            var rot = Quaternion.Euler(90f, 0, 0);
            for (int i = 0; i < rings; i++)
                for (int j = 0; j <= seg; j++)
                {
                    float a = j / (float)seg * Mathf.PI * 2f;
                    var p = new Vector3(Mathf.Sin(a) * sec[i, 1], sec[i, 0], Mathf.Cos(a) * sec[i, 2] + sec[i, 3]);
                    v[i * (seg + 1) + j] = alongZ ? rot * p : p;
                    uv[i * (seg + 1) + j] = new Vector2(j / (float)seg, Mathf.InverseLerp(y0, y1, sec[i, 0]));
                }
            int t = 0;
            for (int i = 0; i < rings - 1; i++)
                for (int j = 0; j < seg; j++)
                {
                    int a = i * (seg + 1) + j, b = a + 1, c = a + seg + 1, d = c + 1;
                    tri[t++] = b; tri[t++] = d; tri[t++] = c;
                    tri[t++] = b; tri[t++] = c; tri[t++] = a;
                }
            var m = new Mesh { name = key, vertices = v, uv = uv, triangles = tri };
            m.RecalculateNormals();
            var n = m.normals;
            for (int i = 0; i < rings; i++)
            {
                int a = i * (seg + 1), b = a + seg;
                var avg = (n[a] + n[b]).normalized; n[a] = n[b] = avg;
            }
            m.normals = n;
            m.RecalculateBounds();
            meshCache[key] = m;
            return m;
        }

        static Transform Piece(Transform parent, Mesh mesh, Material mat, string name, Vector3 pos = default, Vector3? scale = null, bool shadow = true)
        {
            var g = new GameObject(name);
            g.transform.SetParent(parent, false);
            g.transform.localPosition = pos;
            if (scale.HasValue) g.transform.localScale = scale.Value;
            g.AddComponent<MeshFilter>().sharedMesh = mesh;
            var r = g.AddComponent<MeshRenderer>();
            r.sharedMaterial = mat;
            r.shadowCastingMode = shadow ? UnityEngine.Rendering.ShadowCastingMode.On : UnityEngine.Rendering.ShadowCastingMode.Off;
            return g.transform;
        }

        static Mesh sphereMesh;
        static Mesh Sphere => sphereMesh != null ? sphereMesh : (sphereMesh = Loft("kure", new float[,] {
            { -0.5f, 0, 0, 0 }, { -0.433f, 0.25f, 0.25f, 0 }, { -0.25f, 0.433f, 0.433f, 0 }, { 0, 0.5f, 0.5f, 0 },
            { 0.25f, 0.433f, 0.433f, 0 }, { 0.433f, 0.25f, 0.25f, 0 }, { 0.5f, 0, 0, 0 } }, 14));

        // forma dokusu: desen + kumaş dokusu (takım başına bir kez) + sırt numarası (oyuncu başına, dokuya çizilir)
        const int KW = 256, KH = 128;
        static readonly System.Collections.Generic.Dictionary<string, Color[]> kitBase = new System.Collections.Generic.Dictionary<string, Color[]>();

        static Color[] KitPixels(string key, Color main, Color second, KitPattern pattern)
        {
            if (kitBase.TryGetValue(key, out var px)) return px;
            px = new Color[KW * KH];
            var rnd = new System.Random(key.GetHashCode());
            for (int y = 0; y < KH; y++)
                for (int x = 0; x < KW; x++)
                {
                    float u = x / (float)KW, v = y / (float)KH;
                    Color c = main;
                    switch (pattern)
                    {
                        case KitPattern.Yarim: if (u >= 0.5f) c = second; break;
                        case KitPattern.Cubuklu: if (((int)(u * 18f)) % 2 == 1) c = second; break;
                        case KitPattern.Yatay: if (v > 0.25f && v < 0.85f && ((int)(v * 9f)) % 2 == 1) c = second; break;
                    }
                    if (pattern == KitPattern.Cubuklu || pattern == KitPattern.Yatay)
                        if (Mathf.Abs(u - 0.5f) < 0.11f && v > 0.4f && v < 0.84f) c = main; // numara zemini
                    float weave = ((x + y) % 2 == 0 ? 1.0f : 0.965f) * (0.97f + (float)rnd.NextDouble() * 0.04f);
                    float fold = 1f - 0.05f * Mathf.Pow(Mathf.Abs(Mathf.Sin(v * 9f + Mathf.Sin(u * 12f) * 0.8f)), 6f);
                    c *= weave * fold; c.a = 1;
                    px[y * KW + x] = c;
                }
            kitBase[key] = px;
            return px;
        }

        // spor yazı tipi rakamları: 0..1 kutuda çizgi yolları (y yukarı)
        static readonly float[][] Digits =
        {
            new float[] { 0.2f,0, 0.8f,0, 1,0.2f, 1,0.8f, 0.8f,1, 0.2f,1, 0,0.8f, 0,0.2f, 0.2f,0 },
            new float[] { 0.2f,0.78f, 0.6f,1, 0.6f,0 },
            new float[] { 0,0.8f, 0.2f,1, 0.8f,1, 1,0.8f, 1,0.62f, 0,0, 1,0 },
            new float[] { 0,1, 1,1, 0.45f,0.56f, 0.8f,0.56f, 1,0.36f, 1,0.2f, 0.8f,0, 0.2f,0, 0,0.2f },
            new float[] { 0.75f,0, 0.75f,1, 0,0.3f, 1,0.3f },
            new float[] { 1,1, 0.05f,1, 0,0.56f, 0.75f,0.6f, 1,0.4f, 1,0.2f, 0.8f,0, 0.2f,0, 0,0.16f },
            new float[] { 0.9f,1, 0.3f,1, 0,0.7f, 0,0.2f, 0.2f,0, 0.8f,0, 1,0.2f, 1,0.4f, 0.8f,0.6f, 0.2f,0.6f, 0,0.45f },
            new float[] { 0,1, 1,1, 0.35f,0 },
            new float[] { 0.2f,0.55f, 0.05f,0.7f, 0.05f,0.85f, 0.2f,1, 0.8f,1, 0.95f,0.85f, 0.95f,0.7f, 0.8f,0.55f, 0.2f,0.55f, 0,0.4f, 0,0.15f, 0.2f,0, 0.8f,0, 1,0.15f, 1,0.4f, 0.8f,0.55f },
            new float[] { 0.1f,0, 0.7f,0, 1,0.3f, 1,0.8f, 0.8f,1, 0.2f,1, 0,0.8f, 0,0.6f, 0.2f,0.4f, 0.8f,0.4f, 1,0.55f },
        };

        static float SegDist(float px, float py, float ax, float ay, float bx, float by)
        {
            float dx = bx - ax, dy = by - ay;
            float t = Mathf.Clamp01(((px - ax) * dx + (py - ay) * dy) / Mathf.Max(1e-6f, dx * dx + dy * dy));
            float ex = ax + dx * t - px, ey = ay + dy * t - py;
            return Mathf.Sqrt(ex * ex + ey * ey);
        }

        static Texture2D KitTexture(string key, Color main, Color second, KitPattern pattern, int number, Color numC)
        {
            var src = KitPixels(key, main, second, pattern);
            var px = (Color[])src.Clone();
            string txt = number.ToString();
            // ölçüler metre cinsinden: gövde çevresi ~1.0 m (u), forma boyu 0.735 m (v)
            const float circ = 1.0f, tall = 0.735f, numH = 0.23f, digW = 0.13f, gap = 0.025f, thick = 0.032f;
            float vC = (0.3f + 0.15f) / tall;
            float totalW = txt.Length * digW + (txt.Length - 1) * gap;
            Color outline = numC.grayscale > 0.5f ? new Color(0.08f, 0.08f, 0.1f) : new Color(0.95f, 0.95f, 0.95f);
            for (int y = 0; y < KH; y++)
                for (int x = KW / 2 - 40; x < KW / 2 + 40; x++)
                {
                    float u = x / (float)KW, v = y / (float)KH;
                    float mx = -(u - 0.5f) * circ;            // sırtta izleyicinin sağı = +
                    float my = (v - vC) * tall;
                    if (Mathf.Abs(my) > numH * 0.5f + 0.02f || Mathf.Abs(mx) > totalW * 0.5f + 0.02f) continue;
                    float best = 9f;
                    for (int d = 0; d < txt.Length; d++)
                    {
                        float x0 = -totalW * 0.5f + d * (digW + gap);
                        // rakam kutusuna (iç boşluk payı ile) dönüştür
                        float lx = (mx - x0 - thick * 0.5f) / (digW - thick), ly = (my + numH * 0.5f - thick * 0.5f) / (numH - thick);
                        var path = Digits[txt[d] - '0'];
                        for (int k = 0; k + 3 < path.Length; k += 2)
                        {
                            float dist = SegDist(lx * (digW - thick), ly * (numH - thick),
                                path[k] * (digW - thick), path[k + 1] * (numH - thick), path[k + 2] * (digW - thick), path[k + 3] * (numH - thick));
                            if (dist < best) best = dist;
                        }
                    }
                    float aIn = Mathf.Clamp01((thick * 0.5f - best) / 0.004f + 0.5f);
                    float aOut = Mathf.Clamp01((thick * 0.5f + 0.006f - best) / 0.004f + 0.5f);
                    var c = px[y * KW + x];
                    c = Color.Lerp(c, outline, aOut * 0.85f);
                    c = Color.Lerp(c, numC, aIn);
                    px[y * KW + x] = c;
                }
            var tx = new Texture2D(KW, KH, TextureFormat.RGBA32, true) { wrapMode = TextureWrapMode.Repeat, filterMode = FilterMode.Trilinear, anisoLevel = 4 };
            tx.SetPixels(px); tx.Apply(true, true);
            return tx;
        }

        public static FootballerBody Build(GameObject go, TeamInfo team, bool keeper, int number)
        {
            if (UseReal) return BuildReal(go, team, keeper, number);
            var b = go.AddComponent<FootballerBody>();
            Material shirt, sleeveL, sleeveR;
            if (keeper)
            {
                shirt = MaterialLib.LitTex(KitTexture(team.name + "/k", team.keeper, team.keeper, KitPattern.Duz, number,
                    team.keeper.grayscale > 0.5f ? new Color(0.1f, 0.1f, 0.12f) : Color.white), Vector2.one, 0.3f);
                sleeveL = sleeveR = Mat(team.keeper, 0.3f);
            }
            else
            {
                shirt = MaterialLib.LitTex(KitTexture(team.name + "/" + team.shirt + team.pattern, team.shirt, team.shirt2, team.pattern, number, team.number), Vector2.one, 0.32f);
                sleeveL = sleeveR = Mat(team.shirt * 0.97f, 0.32f);
                if (team.pattern == KitPattern.Yarim) sleeveL = Mat(team.shirt2 * 0.97f, 0.32f); // sol yarım kolu da sarar
            }
            Color trimC = keeper ? team.keeper * 0.55f : team.number;
            var trim = Mat(trimC, 0.3f);
            var shorts = Mat(keeper ? team.keeper * 0.6f : team.shorts, 0.28f);
            var socks = Mat(keeper ? team.keeper * 0.8f : team.socks, 0.18f);
            float tone = Random.Range(0f, 1f);
            Color skinC = Color.Lerp(new Color(0.93f, 0.76f, 0.64f), new Color(0.42f, 0.28f, 0.2f), tone * tone);
            var skin = Mat(skinC, 0.38f);
            var hair = Mat(Color.Lerp(new Color(0.06f, 0.045f, 0.04f), new Color(0.42f, 0.3f, 0.18f), Random.value * Random.value), 0.2f);
            var boot = Mat(Random.value < 0.4f ? new Color(0.07f, 0.07f, 0.08f) :
                           Random.value < 0.5f ? new Color(0.95f, 0.95f, 0.96f) : Color.HSVToRGB(Random.value, 0.75f, 0.9f), 0.65f);
            var sole = Mat(new Color(0.1f, 0.1f, 0.1f), 0.2f);
            var glove = Mat(new Color(0.95f, 0.95f, 0.95f), 0.25f);
            var dark = Mat(new Color(0.05f, 0.04f, 0.04f), 0.6f);

            float h = Random.Range(0.95f, 1.05f);
            float bulk = Random.Range(0.94f, 1.08f);
            b.root = new GameObject("Govde").transform;
            b.root.SetParent(go.transform, false);
            b.root.localScale = new Vector3(bulk, 1f, bulk) * h;

            b.hips = Pivot(b.root, new Vector3(0, 0.95f, 0), "Kalca");
            Piece(b.hips, Loft("sort", new float[,] {
                { -0.17f, 0, 0, 0 }, { -0.16f, 0.175f, 0.125f, -0.005f }, { -0.06f, 0.18f, 0.13f, -0.01f },
                { 0.04f, 0.158f, 0.11f, 0 }, { 0.12f, 0.14f, 0.095f, 0 }, { 0.125f, 0, 0, 0 } }), shorts, "Sort");

            b.torso = Pivot(b.hips, new Vector3(0, 0.1f, 0), "Gogus");
            Piece(b.torso, Loft("forma", new float[,] {
                { -0.15f, 0, 0, 0 }, { -0.145f, 0.186f, 0.134f, 0 }, { -0.1f, 0.176f, 0.124f, 0.002f }, { 0.0f, 0.163f, 0.114f, 0.005f }, { 0.15f, 0.172f, 0.12f, 0.012f },
                { 0.3f, 0.198f, 0.132f, 0.015f }, { 0.43f, 0.222f, 0.125f, 0.0f }, { 0.5f, 0.205f, 0.112f, -0.01f },
                { 0.55f, 0.15f, 0.09f, -0.01f }, { 0.58f, 0.08f, 0.07f, -0.005f }, { 0.585f, 0, 0, 0 } }, 22), shirt, "Forma");
            Piece(b.torso, Loft("yaka", new float[,] { { 0.545f, 0.082f, 0.074f, 0.0f }, { 0.6f, 0.068f, 0.064f, -0.002f } }, 16), trim, "Yaka", default, null, false);
            Piece(b.torso, Loft("boyun", new float[,] { { 0.5f, 0.058f, 0.056f, -0.005f }, { 0.7f, 0.052f, 0.05f, 0.0f }, { 0.71f, 0, 0, 0 } }, 12), skin, "Boyun");

            // baş: çene, yanak, alın, ense; saç ayrı kapak
            b.head = Pivot(b.torso, new Vector3(0, 0.66f, 0), "Bas");
            Piece(b.head, Loft("kafa", new float[,] {
                { -0.01f, 0, 0, 0.035f }, { 0.0f, 0.04f, 0.035f, 0.04f }, { 0.04f, 0.075f, 0.08f, 0.022f }, { 0.09f, 0.09f, 0.1f, 0.01f },
                { 0.15f, 0.095f, 0.106f, 0.004f }, { 0.21f, 0.088f, 0.1f, 0 }, { 0.255f, 0.06f, 0.072f, -0.004f }, { 0.28f, 0, 0, -0.005f } }, 18), skin, "Yuz");
            int hairStyle = Random.Range(0, 3);
            float hs = hairStyle == 0 ? 1.0f : hairStyle == 1 ? 1.04f : 1.1f;
            Piece(b.head, Loft("sac" + hairStyle, new float[,] {
                { 0.12f, 0.1f, 0.108f, -0.012f }, { 0.17f, 0.099f * hs, 0.11f * hs, -0.008f }, { 0.22f, 0.092f * hs, 0.104f * hs, -0.004f },
                { 0.262f + 0.02f * (hs - 1f) * 5f, 0.066f * hs, 0.078f * hs, -0.004f }, { 0.29f + 0.03f * (hs - 1f) * 5f, 0, 0, 0 } }, 18), hair, "Sac");
            Piece(b.head, Sphere, skin, "Burun", new Vector3(0, 0.115f, 0.108f), new Vector3(0.03f, 0.045f, 0.035f), false);
            Piece(b.head, Sphere, skin, "KulakSol", new Vector3(-0.092f, 0.12f, 0.0f), new Vector3(0.022f, 0.05f, 0.032f), false);
            Piece(b.head, Sphere, skin, "KulakSag", new Vector3(0.092f, 0.12f, 0.0f), new Vector3(0.022f, 0.05f, 0.032f), false);
            Piece(b.head, Sphere, dark, "GozSol", new Vector3(-0.036f, 0.145f, 0.094f), new Vector3(0.022f, 0.014f, 0.01f), false);
            Piece(b.head, Sphere, dark, "GozSag", new Vector3(0.036f, 0.145f, 0.094f), new Vector3(0.022f, 0.014f, 0.01f), false);

            // kollar: omuz → (kol + kısa kollu forma) → dirsek → önkol + el
            var sleeveMesh = Loft("kolluk", new float[,] { { 0.04f, 0.07f, 0.075f, 0 }, { -0.1f, 0.068f, 0.068f, 0 }, { -0.21f, 0.062f, 0.062f, 0 }, { -0.215f, 0, 0, 0 } }, 14);
            var upperMesh = Loft("pazu", new float[,] { { -0.12f, 0.052f, 0.054f, 0 }, { -0.2f, 0.05f, 0.05f, 0 }, { -0.29f, 0.043f, 0.043f, 0 }, { -0.3f, 0, 0, 0 } }, 12);
            var foreMesh = Loft("onkol", new float[,] { { 0.02f, 0, 0, 0 }, { 0.01f, 0.042f, 0.042f, 0 }, { -0.08f, 0.045f, 0.042f, 0.004f },
                { -0.2f, 0.034f, 0.03f, 0 }, { -0.24f, 0.032f, 0.028f, 0 }, { -0.245f, 0, 0, 0 } }, 12);
            var longSleeve = Loft("uzunkol", new float[,] { { 0.02f, 0, 0, 0 }, { 0.01f, 0.05f, 0.05f, 0 }, { -0.1f, 0.05f, 0.048f, 0.004f },
                { -0.24f, 0.042f, 0.04f, 0 }, { -0.245f, 0, 0, 0 } }, 12);
            var cuffMesh = Loft("manset", new float[,] { { -0.185f, 0.068f, 0.068f, 0 }, { -0.212f, 0.067f, 0.067f, 0 } }, 14);
            for (int side = -1; side <= 1; side += 2)
            {
                var arm = Pivot(b.torso, new Vector3(0.245f * side, 0.47f, -0.005f), side < 0 ? "KolSol" : "KolSag");
                Piece(arm, sleeveMesh, side < 0 ? sleeveL : sleeveR, "Kolluk");
                if (!keeper) Piece(arm, cuffMesh, trim, "Manset", default, null, false);
                Piece(arm, keeper ? sleeveMesh : upperMesh, keeper ? sleeveR : skin, "Pazu", keeper ? new Vector3(0, -0.08f, 0) : default);
                var elbow = Pivot(arm, new Vector3(0, -0.29f, 0), "Dirsek");
                Piece(elbow, keeper ? longSleeve : foreMesh, keeper ? sleeveR : skin, "OnKol");
                Piece(elbow, Sphere, keeper ? glove : skin, "El", new Vector3(0, -0.29f, 0.005f),
                      keeper ? new Vector3(0.085f, 0.12f, 0.06f) : new Vector3(0.06f, 0.1f, 0.045f), false);
                if (side < 0) { b.armL = arm; b.elbowL = elbow; } else { b.armR = arm; b.elbowR = elbow; }
            }

            // bacaklar: şort paçası, uyluk, diz, tozluk, krampon
            var shortLeg = Loft("pac", new float[,] { { 0.05f, 0.1f, 0.105f, 0 }, { -0.1f, 0.098f, 0.1f, 0 }, { -0.21f, 0.094f, 0.094f, 0.005f }, { -0.215f, 0, 0, 0 } }, 14);
            var thigh = Loft("uyluk", new float[,] { { -0.12f, 0.08f, 0.082f, 0 }, { -0.25f, 0.072f, 0.074f, 0.006f }, { -0.38f, 0.058f, 0.06f, 0.004f },
                { -0.46f, 0.052f, 0.054f, 0.006f }, { -0.47f, 0, 0, 0 } }, 14);
            var calfSkin = Loft("diz", new float[,] { { 0.02f, 0.05f, 0.052f, 0.004f }, { -0.07f, 0.052f, 0.054f, 0 }, { -0.075f, 0, 0, 0 } }, 12);
            var sock = Loft("tozluk", new float[,] { { -0.06f, 0.054f, 0.056f, 0 }, { -0.13f, 0.058f, 0.062f, -0.012f }, { -0.24f, 0.047f, 0.05f, -0.004f },
                { -0.37f, 0.035f, 0.037f, 0 }, { -0.42f, 0.035f, 0.037f, 0 }, { -0.425f, 0, 0, 0 } }, 14);
            var sockBand = Loft("tozlukbant", new float[,] { { -0.065f, 0.057f, 0.059f, 0 }, { -0.1f, 0.059f, 0.062f, -0.006f } }, 14);
            // krampon: ileri doğru (z ekseni boyunca) loft; z kayması negatif = aşağı
            var bootMesh = Loft("krampon", new float[,] {
                { -0.075f, 0, 0, -0.01f }, { -0.07f, 0.04f, 0.045f, -0.005f }, { -0.02f, 0.047f, 0.05f, -0.005f }, { 0.05f, 0.05f, 0.04f, 0.008f },
                { 0.13f, 0.046f, 0.03f, 0.018f }, { 0.185f, 0.032f, 0.022f, 0.024f }, { 0.2f, 0, 0, 0.026f } }, 14, true);
            var soleMesh = Loft("taban", new float[,] {
                { -0.075f, 0.038f, 0.008f, 0.04f }, { 0.0f, 0.046f, 0.008f, 0.042f }, { 0.13f, 0.044f, 0.008f, 0.042f }, { 0.19f, 0.03f, 0.008f, 0.042f },
                { 0.2f, 0, 0, 0.042f } }, 10, true);
            for (int side = -1; side <= 1; side += 2)
            {
                var leg = Pivot(b.hips, new Vector3(0.095f * side, -0.02f, 0), side < 0 ? "BacakSol" : "BacakSag");
                Piece(leg, shortLeg, shorts, "Pac");
                Piece(leg, thigh, skin, "Uyluk");
                var knee = Pivot(leg, new Vector3(0, -0.44f, 0), side < 0 ? "DizSol" : "DizSag");
                Piece(knee, calfSkin, skin, "Diz");
                Piece(knee, sock, socks, "Tozluk");
                if (!keeper) Piece(knee, sockBand, trim, "TozlukBant", default, null, false);
                Piece(knee, bootMesh, boot, "Krampon", new Vector3(0, -0.445f, 0.0f));
                Piece(knee, soleMesh, sole, "Taban", new Vector3(0, -0.445f, 0.0f), null, false);
                if (side < 0) { b.legL = leg; b.kneeL = knee; } else { b.legR = leg; b.kneeR = knee; }
            }

            // sırt numarası forma dokusuna çizildi (gövdenin içinden görünmez)

            b.phase = Random.value * 10f;
            return b;
        }

        static Transform Pivot(Transform parent, Vector3 localPos, string name)
        {
            var t = new GameObject(name).transform;
            t.SetParent(parent, false);
            t.localPosition = localPos;
            return t;
        }

        public void OnState(PState s)
        {
            st = s; stT = 0;
            if (s == PState.Kicking) kickT = 0;
            if (s == PState.Celebrating) celebrateT = 0;
            if (real) OnStateReal(s);
        }

        public void Dive(int side) { diveSide = side; }
        float feintT = -1, feintSide; bool feintSpin;
        /// Çalım: gövdeyi bir yana atma (side -1/0/+1); Spin: topla birlikte tam dönüş (Marsilya)
        public void Feint(float side) { feintT = 0; feintSide = side; feintSpin = false; }
        public void Spin(float side) { feintT = 0; feintSide = side == 0 ? 1 : side; feintSpin = true; }
        /// 0..1 çalım zarfı ve kök dönüşü (her iki gövde de kullanır)
        void FeintTick(float dt, out float lean, out float twist, out Quaternion spin)
        {
            lean = twist = 0; spin = Quaternion.identity;
            if (feintT < 0) return;
            feintT += dt;
            float dur = feintSpin ? 0.6f : 0.4f;
            float k = feintT / dur;
            if (k > 1) { feintT = -1; return; }
            float e = Mathf.Sin(k * Mathf.PI);
            if (feintSpin) spin = Quaternion.Euler(0, feintSide * 360f * Mathf.SmoothStep(0, 1, k), 0);
            else { lean = feintSide * 18f * e; twist = feintSide * 22f * e; }
        }
        public void Header() { headerT = 0; }
        public void CelebrateBig() { big = true; celebrateT = 0; }

        public void Tick(float dt, float speed, bool sprint)
        {
            if (real) { TickReal(dt, speed, sprint); return; }
            stT += dt;
            float runAmt = Mathf.Clamp01(speed / 6.5f);
            phase += dt * (4.5f + speed * 1.35f);
            float s = Mathf.Sin(phase);
            float c = Mathf.Cos(phase);
            float swing = 38f * runAmt + 4f;

            Quaternion rootRot = Quaternion.identity;
            Vector3 rootPos = Vector3.zero;
            float lean = runAmt * (sprint ? 13f : 8f);

            float lL = s * swing, lR = -s * swing;
            float kL = Mathf.Max(0, -c) * 70f * runAmt + 5f, kR = Mathf.Max(0, c) * 70f * runAmt + 5f;
            float aL = -s * swing * 0.9f, aR = s * swing * 0.9f;
            float armSpread = 10f;
            float bob = Mathf.Abs(c) * 0.06f * runAmt;

            if (kickT >= 0)
            {
                kickT += dt;
                float k = kickT / 0.32f;
                if (k > 1) kickT = -1;
                else
                {
                    float a = k < 0.4f ? Mathf.Lerp(0, -55f, k / 0.4f) : Mathf.Lerp(-55f, 85f, (k - 0.4f) / 0.6f);
                    lR = -a; kR = k < 0.4f ? 60f * (k / 0.4f) : Mathf.Lerp(60f, 0f, (k - 0.4f) / 0.6f);
                    lL = 8f; kL = 10f;
                    aL = -30f; aR = 25f; armSpread = 30f;
                    lean = -6f;
                }
            }
            if (headerT >= 0)
            {
                headerT += dt;
                float k = headerT / 0.45f;
                if (k > 1) headerT = -1;
                else
                {
                    rootPos.y = Mathf.Sin(k * Mathf.PI) * 0.45f;
                    lean = Mathf.Sin(k * Mathf.PI) * 25f;
                    aL = aR = -40f; armSpread = 35f;
                }
            }

            switch (st)
            {
                case PState.Sliding:
                {
                    float k = Mathf.Clamp01(stT / 0.15f);
                    rootRot = Quaternion.Euler(-62f * k, 0, 0);
                    rootPos = new Vector3(0, -0.55f * k, 0);
                    lR = -75f; kR = 0f; lL = -55f; kL = 50f;
                    aL = -60f; aR = 10f; armSpread = 40f;
                    lean = 0;
                    break;
                }
                case PState.Diving:
                {
                    float k = Mathf.Clamp01(stT / 0.25f);
                    rootRot = Quaternion.Euler(0, 0, -diveSide * 82f * k);
                    rootPos = new Vector3(0, Mathf.Sin(Mathf.Clamp01(stT / 0.5f) * Mathf.PI) * 0.6f * (1 - Mathf.Clamp01(stT - 0.5f)) , 0);
                    aL = aR = -170f; armSpread = 10f; lL = lR = 0; kL = kR = 5f;
                    lean = 0;
                    break;
                }
                case PState.Down:
                {
                    float k = Mathf.Clamp01(stT / 0.2f);
                    rootRot = Quaternion.Euler(80f * k, 0, 0);
                    rootPos = new Vector3(0, -0.6f * k, 0);
                    lean = 0;
                    break;
                }
                case PState.Holding:
                    aL = aR = -70f; armSpread = 12f; lean = 2f;
                    break;
                case PState.Celebrating:
                {
                    celebrateT += dt;
                    float j = Mathf.Abs(Mathf.Sin(celebrateT * (big ? 7f : 5f)));
                    rootPos.y += j * (big ? 0.35f : 0.18f);
                    aL = aR = -165f + Mathf.Sin(celebrateT * 9f) * 15f; armSpread = 25f;
                    if (big && celebrateT > 1.6f && celebrateT < 2.4f)
                    {
                        // diz kayması
                        rootPos.y = -0.35f; lL = lR = 90f; kL = kR = 90f; lean = -25f;
                    }
                    break;
                }
            }
            if (st != PState.Celebrating) big = false;

            FeintTick(dt, out float fl, out float ft, out var fs);
            root.localRotation = Quaternion.Slerp(root.localRotation, rootRot, 1f - Mathf.Exp(-dt * 18f));
            if (feintSpin && feintT >= 0) root.localRotation = fs * rootRot;
            root.localPosition = Vector3.Lerp(root.localPosition, rootPos + Vector3.up * bob, 1f - Mathf.Exp(-dt * 20f));
            torso.localRotation = Quaternion.Euler(lean, s * 6f * runAmt + ft, -fl);
            legL.localRotation = Quaternion.Euler(lL, 0, 0);
            legR.localRotation = Quaternion.Euler(lR, 0, 0);
            kneeL.localRotation = Quaternion.Euler(kL, 0, 0);
            kneeR.localRotation = Quaternion.Euler(kR, 0, 0);
            armL.localRotation = Quaternion.Euler(aL, 0, -armSpread);
            armR.localRotation = Quaternion.Euler(aR, 0, armSpread);
            float elb = -(18f + 62f * runAmt);
            if (st == PState.Diving || st == PState.Celebrating) elb = -12f;
            if (st == PState.Holding) elb = -40f;
            elbowL.localRotation = Quaternion.Slerp(elbowL.localRotation, Quaternion.Euler(elb, 0, 0), 1f - Mathf.Exp(-dt * 14f));
            elbowR.localRotation = Quaternion.Slerp(elbowR.localRotation, Quaternion.Euler(elb, 0, 0), 1f - Mathf.Exp(-dt * 14f));
        }
    }
}
