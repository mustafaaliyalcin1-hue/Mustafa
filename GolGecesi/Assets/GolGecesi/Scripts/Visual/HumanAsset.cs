using System.Collections.Generic;
using System.IO;
using UnityEngine;

namespace GolGecesi
{
    /// Gerçekçi insan modeli: Quaternius "Universal Base Characters" (Superhero Male) + "Universal Animation Library",
    /// ikisi de CC0 1.0 (kamu malı). Dosyalar Resources/GG/Insan (lisans: LISANS.txt). Node betiği
    /// (BENIOKU "İnsan modeli") glb'leri küçük bir ikili biçime çevirir: iskelet, deri ağırlıkları, 30 fps klipler, saçlar.
    public static class HumanAsset
    {
        public class Clip
        {
            public string name; public float fps; public int frames; public bool loop;
            public int[] bone; public byte[] kind; public float[][] data;
            public float Length => (frames - 1) / fps;
        }

        static bool tried, ok;
        public static string[] boneName;
        public static int[] parent;
        public static Vector3[] restT, restS;
        public static Quaternion[] bindR, poseR;
        public static Matrix4x4[] bindWorld;
        public static Mesh mesh, numberMesh;
        public static readonly Dictionary<string, Clip> clips = new Dictionary<string, Clip>();
        public static readonly Dictionary<string, Mesh> hair = new Dictionary<string, Mesh>();
        public static Texture2D normal, eyes, hairTex;
        public static int headBone;
        static Color32[] tenPx, konumPx;
        const int SrcSize = 1024;

        public static int Bone(string n) => System.Array.IndexOf(boneName, n);

        public static bool Load()
        {
            if (tried) return ok;
            tried = true;
            try { ok = LoadInner(); }
            catch (System.Exception e) { Debug.LogWarning("[GolGecesi] İnsan modeli yüklenemedi: " + e.Message); ok = false; }
            return ok;
        }

        static string Str(BinaryReader r) { int n = r.ReadUInt16(); return System.Text.Encoding.UTF8.GetString(r.ReadBytes(n)); }
        static Vector3 V3(BinaryReader r) => new Vector3(r.ReadSingle(), r.ReadSingle(), r.ReadSingle());
        static Quaternion Q(BinaryReader r) => new Quaternion(r.ReadSingle(), r.ReadSingle(), r.ReadSingle(), r.ReadSingle());

        static byte[] Bytes(string n)
        {
            var ta = Resources.Load<TextAsset>("GG/Insan/" + n);
            return ta != null ? ta.bytes : null;
        }

        static bool LoadInner()
        {
            var data = Bytes("Oyuncu");
            if (data == null) return false;
            var r = new BinaryReader(new MemoryStream(data));
            if (Str(r) != "GGM1") return false;

            int nb = r.ReadInt32();
            boneName = new string[nb]; parent = new int[nb];
            restT = new Vector3[nb]; restS = new Vector3[nb]; bindR = new Quaternion[nb]; poseR = new Quaternion[nb];
            for (int i = 0; i < nb; i++)
            {
                boneName[i] = Str(r); parent[i] = r.ReadInt32();
                restT[i] = V3(r); bindR[i] = Q(r); poseR[i] = Q(r); restS[i] = V3(r);
            }
            bindWorld = new Matrix4x4[nb];
            for (int i = 0; i < nb; i++)
            {
                var l = Matrix4x4.TRS(restT[i], bindR[i], restS[i]);
                bindWorld[i] = parent[i] >= 0 ? bindWorld[parent[i]] * l : l; // ebeveyn her zaman önce gelir
            }
            headBone = Bone("Head");

            int vc = r.ReadInt32();
            var v = new Vector3[vc]; var n = new Vector3[vc]; var uv = new Vector2[vc];
            for (int i = 0; i < vc; i++) v[i] = V3(r);
            for (int i = 0; i < vc; i++) n[i] = V3(r);
            for (int i = 0; i < vc; i++) uv[i] = new Vector2(r.ReadSingle(), r.ReadSingle());
            var ji = new int[vc * 4];
            for (int i = 0; i < vc * 4; i++) ji[i] = r.ReadUInt16();
            var bw = new BoneWeight[vc];
            var wt = new float[4]; var id = new int[4];
            for (int i = 0; i < vc; i++)
            {
                float sum = 0;
                for (int k = 0; k < 4; k++) { wt[k] = r.ReadSingle(); id[k] = ji[i * 4 + k]; sum += wt[k]; }
                // büyükten küçüğe (mobil 2 kemik ayarı ilk ikisini alır)
                for (int a = 0; a < 4; a++) for (int b = a + 1; b < 4; b++)
                        if (wt[b] > wt[a]) { (wt[a], wt[b]) = (wt[b], wt[a]); (id[a], id[b]) = (id[b], id[a]); }
                if (sum <= 0) sum = 1;
                bw[i] = new BoneWeight
                {
                    boneIndex0 = id[0], weight0 = wt[0] / sum, boneIndex1 = id[1], weight1 = wt[1] / sum,
                    boneIndex2 = id[2], weight2 = wt[2] / sum, boneIndex3 = id[3], weight3 = wt[3] / sum,
                };
            }
            int ns = r.ReadInt32();
            var subs = new int[ns][];
            for (int s = 0; s < ns; s++)
            {
                int c = r.ReadInt32(); subs[s] = new int[c];
                for (int k = 0; k < c; k++) subs[s][k] = r.ReadInt32();
            }
            mesh = new Mesh { name = "Oyuncu" };
            mesh.vertices = v; mesh.normals = n; mesh.uv = uv; mesh.boneWeights = bw;
            mesh.subMeshCount = ns;
            for (int s = 0; s < ns; s++) mesh.SetTriangles(subs[s], s);
            var bp = new Matrix4x4[nb];
            for (int i = 0; i < nb; i++) bp[i] = bindWorld[i].inverse;
            mesh.bindposes = bp;
            mesh.RecalculateTangents();
            mesh.bounds = new Bounds(new Vector3(0, 0.9f, 0), new Vector3(2f, 2f, 1f));
            BuildNumberMesh(v, n, bw, subs[0]);

            int nc = r.ReadInt32();
            for (int c = 0; c < nc; c++)
            {
                var cl = new Clip { name = Str(r), fps = r.ReadSingle(), frames = r.ReadInt32(), loop = r.ReadByte() != 0 };
                int ch = r.ReadInt32();
                cl.bone = new int[ch]; cl.kind = new byte[ch]; cl.data = new float[ch][];
                for (int k = 0; k < ch; k++)
                {
                    cl.bone[k] = r.ReadInt32(); cl.kind[k] = r.ReadByte();
                    int cnt = cl.frames * (cl.kind[k] == 0 ? 4 : 3);
                    var a = new float[cnt];
                    for (int q = 0; q < cnt; q++) a[q] = r.ReadSingle();
                    cl.data[k] = a;
                }
                clips[cl.name] = cl;
            }

            var headInv = bindWorld[headBone].inverse;
            int nh = r.ReadInt32();
            for (int h = 0; h < nh; h++)
            {
                string name = Str(r);
                int hv = r.ReadInt32();
                var p = new Vector3[hv]; var hn = new Vector3[hv]; var hu = new Vector2[hv];
                for (int i = 0; i < hv; i++) p[i] = headInv.MultiplyPoint3x4(V3(r));
                for (int i = 0; i < hv; i++) hn[i] = headInv.MultiplyVector(V3(r)).normalized;
                for (int i = 0; i < hv; i++) hu[i] = new Vector2(r.ReadSingle(), r.ReadSingle());
                int ti = r.ReadInt32(); var tri = new int[ti];
                for (int i = 0; i < ti; i++) tri[i] = r.ReadInt32();
                var m = new Mesh { name = name, vertices = p, normals = hn, uv = hu, triangles = tri };
                m.RecalculateBounds();
                hair[name] = m;
            }

            // dokular
            var ten = new Texture2D(2, 2); ten.LoadImage(Bytes("Ten")); tenPx = ten.GetPixels32(); Object.Destroy(ten);
            var kon = new Texture2D(2, 2); kon.LoadImage(Bytes("Konum")); konumPx = kon.GetPixels32(); Object.Destroy(kon);
            eyes = new Texture2D(2, 2, TextureFormat.RGBA32, true); eyes.LoadImage(Bytes("Goz"), true);
            hairTex = new Texture2D(2, 2, TextureFormat.RGBA32, true); hairTex.LoadImage(Bytes("Sac"), true);
            var nt = new Texture2D(2, 2, TextureFormat.RGBA32, true, true); nt.LoadImage(Bytes("TenNormal"));
            var np = nt.GetPixels32();
            // formanın altında kas çizgileri yarı yarıya yumuşar (kumaş)
            for (int i = 0; i < np.Length; i++)
            {
                int reg = Region(konumPx[i], false, out _);
                float f = reg == 0 ? 0f : reg == 1 ? 0.8f : 0.7f;
                np[i] = new Color32((byte)Mathf.Lerp(np[i].r, 128, f), (byte)Mathf.Lerp(np[i].g, 128, f), (byte)Mathf.Lerp(np[i].b, 255, f), 255);
            }
            int ns2 = TexSize;
            normal = new Texture2D(ns2, ns2, TextureFormat.RGBA32, true, true) { wrapMode = TextureWrapMode.Clamp, anisoLevel = 2 };
            normal.SetPixels32(Downsample(np, ns2));
            normal.Apply(true, true);
            Object.Destroy(nt);
            Debug.Log($"[GolGecesi] İnsan modeli: {nb} kemik, {vc} köşe, {clips.Count} klip, {hair.Count} saç");
            return true;
        }

        static int TexSize => Application.isMobilePlatform || Application.platform == RuntimePlatform.WebGLPlayer ? 512 : 1024;

        static Color32[] Downsample(Color32[] src, int size)
        {
            if (size == SrcSize) return src;
            int st = SrcSize / size;
            var o = new Color32[size * size];
            for (int y = 0; y < size; y++)
                for (int x = 0; x < size; x++) o[y * size + x] = src[(y * st) * SrcSize + x * st];
            return o;
        }

        // ---------------------------------------------------------------- bölgeler (dinlenme pozunda: T duruşu, 1.81 m)
        // 0 ten, 1 forma, 2 şort, 3 çorap, 4 krampon, 5 eldiven; trim: yaka/kol ağzı/çorap bandı
        static int Region(Color32 k, bool keeper, out bool trim)
        {
            trim = false;
            if (k.a < 128) return 0;
            float x = k.r / 255f * 2f - 1f, y = k.g / 255f * 2f, z = k.b / 255f * 0.6f - 0.3f;
            float ax = Mathf.Abs(x);
            if (y < 0.095f) return 4;
            if (y < 0.47f) { trim = y > 0.44f; return 3; }
            if (y < 0.64f) return 0;
            if (y < 0.96f && ax < 0.32f) return 2;
            float sleeve = keeper ? 0.70f : 0.41f;
            if (keeper && ax >= 0.70f && y > 1.2f) return 5;
            float neck = (z < 0 ? 1.515f : 1.48f) + Mathf.Clamp01(ax - 0.05f) * 0.5f;
            if (z >= 0 && ax < 0.05f) neck -= (0.05f - ax) * 0.8f; // küçük V yaka
            if (y >= 0.9f && ax < sleeve && y < neck)
            {
                trim = y > neck - 0.016f || (ax > sleeve - 0.018f && y > 1.25f);
                return 1;
            }
            return 0;
        }

        static readonly Color[] Tones =
        {
            new Color(1.04f, 1.0f, 0.97f), new Color(0.80f, 0.70f, 0.62f), new Color(0.50f, 0.39f, 0.32f),
        };

        static readonly Dictionary<string, Texture2D> kitCache = new Dictionary<string, Texture2D>();

        /// Takım forması + ten rengi boyanmış gövde dokusu (takım × ten × kaleci başına bir kez).
        public static Texture2D KitAlbedo(TeamInfo t, bool keeper, int tone)
        {
            string key = t.name + (keeper ? "/k" : "") + "/" + tone;
            if (kitCache.TryGetValue(key, out var cached) && cached != null) return cached;
            int size = TexSize, st = SrcSize / size;
            var px = new Color32[size * size];
            Color shirt = keeper ? t.keeper : t.shirt, shirt2 = keeper ? t.keeper : t.shirt2;
            var pat = keeper ? KitPattern.Duz : t.pattern;
            Color trimC = keeper ? t.keeper * 0.55f : t.number;
            Color shorts = keeper ? t.keeper * 0.6f : t.shorts, socks = keeper ? t.keeper * 0.8f : t.socks;
            Color glove = t.keeper.grayscale > 0.5f ? new Color(0.12f, 0.12f, 0.14f) : new Color(0.92f, 0.92f, 0.9f);
            Color boot = new Color(0.07f, 0.07f, 0.08f);
            Color toneC = Tones[Mathf.Clamp(tone, 0, Tones.Length - 1)];
            for (int y = 0; y < size; y++)
                for (int x = 0; x < size; x++)
                {
                    int si = (y * st) * SrcSize + x * st;
                    var k = konumPx[si];
                    Color b = tenPx[si];
                    int reg = Region(k, keeper, out bool trim);
                    float px3 = k.r / 255f * 2f - 1f, py = k.g / 255f * 2f;
                    float n = 0.96f + 0.04f * Mathf.PerlinNoise(x * 0.9f, y * 0.9f); // kumaş dokusu
                    Color c;
                    switch (reg)
                    {
                        case 1:
                            c = shirt;
                            float ax = Mathf.Abs(px3);
                            if (pat == KitPattern.Cubuklu && ax < 0.24f) c = Mathf.Repeat(px3 + 0.025f, 0.1f) < 0.05f ? shirt2 : shirt;
                            else if (pat == KitPattern.Yatay) c = Mathf.Repeat(py, 0.12f) < 0.06f ? shirt2 : shirt;
                            else if (pat == KitPattern.Yarim) c = px3 < 0 ? shirt2 : shirt;
                            if (trim) c = trimC;
                            c *= n; break;
                        case 2: c = shorts * n; break;
                        case 3: c = (trim ? trimC : socks) * n; break;
                        case 4: c = py < 0.02f ? new Color(0.32f, 0.32f, 0.3f) : boot; break;
                        case 5: c = glove * n; break;
                        default: c = new Color(b.r * toneC.r, b.g * toneC.g, b.b * toneC.b); break;
                    }
                    c.a = 1;
                    px[y * size + x] = c;
                }
            var tx = new Texture2D(size, size, TextureFormat.RGBA32, true) { wrapMode = TextureWrapMode.Clamp, filterMode = FilterMode.Trilinear, anisoLevel = 2, name = key };
            tx.SetPixels32(px); tx.Apply(true, true);
            kitCache[key] = tx;
            return tx;
        }

        // ---------------------------------------------------------------- sırt numarası çıkartması (gövdenin sırt üçgenlerinin kopyası)
        public const float NumW = 0.30f, NumY0 = 1.13f, NumY1 = 1.42f;

        static void BuildNumberMesh(Vector3[] v, Vector3[] n, BoneWeight[] bw, int[] body)
        {
            var map = new Dictionary<int, int>();
            var nv = new List<Vector3>(); var nn = new List<Vector3>(); var nu = new List<Vector2>(); var nw = new List<BoneWeight>();
            var tri = new List<int>();
            bool In(int i) => v[i].z < 0 && Mathf.Abs(v[i].x) < NumW * 0.5f + 0.02f && v[i].y > NumY0 - 0.02f && v[i].y < NumY1 + 0.02f && n[i].z < -0.2f;
            for (int t = 0; t < body.Length; t += 3)
            {
                if (!In(body[t]) || !In(body[t + 1]) || !In(body[t + 2])) continue;
                for (int k = 0; k < 3; k++)
                {
                    int i = body[t + k];
                    if (!map.TryGetValue(i, out int j))
                    {
                        j = nv.Count; map[i] = j;
                        nv.Add(v[i] + n[i] * 0.005f); nn.Add(n[i]); nw.Add(bw[i]);
                        nu.Add(new Vector2((v[i].x + NumW * 0.5f) / NumW, (v[i].y - NumY0) / (NumY1 - NumY0)));
                    }
                    tri.Add(j);
                }
            }
            numberMesh = new Mesh { name = "SirtNumara" };
            numberMesh.SetVertices(nv); numberMesh.SetNormals(nn); numberMesh.SetUVs(0, nu);
            numberMesh.boneWeights = nw.ToArray();
            numberMesh.SetTriangles(tri, 0);
            numberMesh.bindposes = mesh.bindposes;
            numberMesh.bounds = mesh.bounds;
        }
    }
}
