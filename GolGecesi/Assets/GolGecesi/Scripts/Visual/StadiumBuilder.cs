using System.Collections.Generic;
using UnityEngine;

namespace GolGecesi
{
    /// MODEL SLOT: Stadyum kodla kuruluyor (saha, çizgiler, kaleler, tribünler, seyirci, ışık kuleleri, akşam aydınlatması).
    /// Gerçek bir stadyum modeli gelince Build() aynı kökü (Stadyum) döndürmeli; saha ölçüsü Pitch sınıfında.
    public static class StadiumBuilder
    {
        public static Transform Root;
        public static List<Light> FloodLights = new List<Light>();
        public static Light MainLight;
        // tribün seyirci şeritleri: hafif kıpırdanır, golde zıplar
        static readonly List<(Transform t, float y, float ph)> crowdRows = new List<(Transform, float, float)>();
        static float cheerUntil;
        public static void Cheer(float seconds) { cheerUntil = Time.time + seconds; }
        public static void TickCrowd()
        {
            float ex = Mathf.Clamp01((cheerUntil - Time.time) / 2f);
            float now = Time.time;
            for (int i = 0; i < crowdRows.Count; i++)
            {
                var (t, y, ph) = crowdRows[i];
                if (t == null) continue;
                float idle = Mathf.Sin(now * 1.7f + ph) * 0.012f;
                float jump = Mathf.Abs(Mathf.Sin(now * 8.5f + ph * 2.3f)) * 0.16f * ex;
                var p = t.localPosition; p.y = y + idle + jump; t.localPosition = p;
            }
        }

        public static Transform Build(TeamInfo home, TeamInfo away)
        {
            if (Root != null) Object.Destroy(Root.gameObject);
            FloodLights.Clear();
            crowdRows.Clear();
            Root = new GameObject("Stadyum").transform;

            BuildGround();
            BuildLines();
            BuildGoal(1);
            BuildGoal(-1);
            BuildStands(home, away);
            BuildBoards();
            BuildLighting();
            return Root;
        }

        static GameObject Quad(string name, Vector3 pos, Vector2 size, Material m, Transform parent, bool shadows = false)
        {
            var g = GameObject.CreatePrimitive(PrimitiveType.Quad);
            g.name = name;
            Object.Destroy(g.GetComponent<Collider>());
            g.transform.SetParent(parent, false);
            g.transform.position = pos;
            g.transform.rotation = Quaternion.Euler(90, 0, 0);
            g.transform.localScale = new Vector3(size.x, size.y, 1);
            var r = g.GetComponent<MeshRenderer>();
            r.sharedMaterial = m;
            r.shadowCastingMode = shadows ? UnityEngine.Rendering.ShadowCastingMode.On : UnityEngine.Rendering.ShadowCastingMode.Off;
            return g;
        }

        static GameObject Box(string name, Vector3 pos, Vector3 size, Material m, Transform parent, bool collider = false)
        {
            var g = GameObject.CreatePrimitive(PrimitiveType.Cube);
            g.name = name;
            if (!collider) Object.Destroy(g.GetComponent<Collider>());
            g.transform.SetParent(parent, false);
            g.transform.position = pos;
            g.transform.localScale = size;
            g.GetComponent<MeshRenderer>().sharedMaterial = m;
            return g;
        }

        // ---------------------------------------------------------- Zemin

        static void BuildGround()
        {
            var grass = TexGen.GrassHQ(Application.isMobilePlatform ? 512 : 1024, 3, out var grassN);
            // Biçilmiş çim şeritleri: açık / koyu (normal haritası ile yaprak derinliği)
            var light = MaterialLib.LitNormal(grass, grassN, 0.6f, 0.22f);
            light.SetColor("_BaseColor", new Color(1.08f, 1.12f, 1.02f));
            var dark = MaterialLib.LitNormal(grass, grassN, 0.6f, 0.14f);
            dark.SetColor("_BaseColor", new Color(0.8f, 0.86f, 0.76f));

            var parent = new GameObject("Cim").transform;
            parent.SetParent(Root, false);
            float total = 2f * Pitch.HalfL + 12f;
            int stripes = 22;
            float w = total / stripes;
            for (int i = 0; i < stripes; i++)
            {
                float x = -total * 0.5f + w * (i + 0.5f);
                var m = new Material(i % 2 == 0 ? light : dark);
                m.SetTextureScale("_BaseMap", new Vector2(w / 4f, (2f * Pitch.HalfW + 12f) / 4f));
                m.SetTextureOffset("_BaseMap", new Vector2(i * 0.37f, 0));
                var q = Quad("Serit" + i, new Vector3(x, 0, 0), new Vector2(w, 2f * Pitch.HalfW + 12f), m, parent);
                q.GetComponent<MeshRenderer>().receiveShadows = true;
            }
            // dış çevre (koşu bandı, beton)
            var outer = MaterialLib.Lit(new Color(0.16f, 0.32f, 0.12f));
            Quad("DisCim", new Vector3(0, -0.01f, 0), new Vector2(2f * Pitch.HalfL + 30f, 2f * Pitch.HalfW + 30f), outer, parent);

            // fizik zemini
            var floor = new GameObject("ZeminCollider");
            floor.transform.SetParent(Root, false);
            var bc = floor.AddComponent<BoxCollider>();
            bc.size = new Vector3(400, 1, 400);
            bc.center = new Vector3(0, -0.5f, 0);
            var pm = new PhysicsMaterial("Cim") { bounciness = 0.55f, dynamicFriction = 0.35f, staticFriction = 0.4f,
                bounceCombine = PhysicsMaterialCombine.Average, frictionCombine = PhysicsMaterialCombine.Average };
            bc.sharedMaterial = pm;
        }

        // -------------------------------------------------------- Çizgiler

        static readonly List<Vector3> lv = new List<Vector3>();
        static readonly List<int> li = new List<int>();

        static void Seg(Vector3 a, Vector3 b, float w = 0.12f)
        {
            Vector3 d = (b - a); d.y = 0;
            Vector3 n = new Vector3(-d.z, 0, d.x).normalized * w * 0.5f;
            int s = lv.Count;
            float y = 0.012f;
            lv.Add(new Vector3(a.x, y, a.z) - n); lv.Add(new Vector3(a.x, y, a.z) + n);
            lv.Add(new Vector3(b.x, y, b.z) + n); lv.Add(new Vector3(b.x, y, b.z) - n);
            li.Add(s); li.Add(s + 1); li.Add(s + 2); li.Add(s); li.Add(s + 2); li.Add(s + 3);
        }

        static void Arc(Vector3 c, float r, float a0, float a1, int n = 48)
        {
            for (int i = 0; i < n; i++)
            {
                float t0 = Mathf.Lerp(a0, a1, i / (float)n) * Mathf.Deg2Rad;
                float t1 = Mathf.Lerp(a0, a1, (i + 1) / (float)n) * Mathf.Deg2Rad;
                Seg(c + new Vector3(Mathf.Cos(t0), 0, Mathf.Sin(t0)) * r, c + new Vector3(Mathf.Cos(t1), 0, Mathf.Sin(t1)) * r);
            }
        }

        static void Rect(float x0, float z0, float x1, float z1)
        {
            Seg(new Vector3(x0, 0, z0), new Vector3(x1, 0, z0));
            Seg(new Vector3(x1, 0, z0), new Vector3(x1, 0, z1));
            Seg(new Vector3(x1, 0, z1), new Vector3(x0, 0, z1));
            Seg(new Vector3(x0, 0, z1), new Vector3(x0, 0, z0));
        }

        static void BuildLines()
        {
            lv.Clear(); li.Clear();
            float L = Pitch.HalfL, W = Pitch.HalfW;
            Rect(-L, -W, L, W);
            Seg(new Vector3(0, 0, -W), new Vector3(0, 0, W));
            Arc(Vector3.zero, 9.15f, 0, 360, 64);
            Arc(Vector3.zero, 0.2f, 0, 360, 10);
            for (int s = -1; s <= 1; s += 2)
            {
                float gx = s * L;
                Rect(gx, -Pitch.BoxHalfW, gx - s * Pitch.BoxDepth, Pitch.BoxHalfW);
                Rect(gx, -9.16f, gx - s * 5.5f, 9.16f);
                Vector3 spot = new Vector3(gx - s * 11f, 0, 0);
                Arc(spot, 0.2f, 0, 360, 10);
                // ceza yayı (kutu dışındaki kısım)
                float ang = Mathf.Acos(5.5f / 9.15f) * Mathf.Rad2Deg;
                if (s > 0) Arc(spot, 9.15f, 180 - ang, 180 + ang, 24);
                else Arc(spot, 9.15f, -ang, ang, 24);
                // korner yayları
                for (int z = -1; z <= 1; z += 2)
                {
                    float a0 = s > 0 ? (z > 0 ? 180 : 90) : (z > 0 ? 270 : 0);
                    Arc(new Vector3(gx, 0, z * W), 1f, a0, a0 + 90, 10);
                }
            }
            var mesh = new Mesh { name = "Cizgiler" };
            mesh.indexFormat = UnityEngine.Rendering.IndexFormat.UInt32;
            mesh.SetVertices(lv);
            mesh.SetTriangles(li, 0);
            var normals = new Vector3[lv.Count];
            for (int i = 0; i < normals.Length; i++) normals[i] = Vector3.up;
            mesh.normals = normals;
            mesh.RecalculateBounds();
            var g = new GameObject("SahaCizgileri");
            g.transform.SetParent(Root, false);
            g.AddComponent<MeshFilter>().sharedMesh = mesh;
            var r = g.AddComponent<MeshRenderer>();
            var m = MaterialLib.Lit(new Color(0.92f, 0.92f, 0.9f));
            m.SetFloat("_Smoothness", 0.1f);
            r.sharedMaterial = m;
            r.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;

            // köşe bayrakları
            var pole = MaterialLib.Lit(new Color(0.95f, 0.95f, 0.95f));
            var flag = MaterialLib.Lit(new Color(1f, 0.85f, 0.1f));
            for (int s = -1; s <= 1; s += 2)
                for (int z = -1; z <= 1; z += 2)
                {
                    Box("BayrakDirek", new Vector3(s * L, 0.75f, z * W), new Vector3(0.04f, 1.5f, 0.04f), pole, Root);
                    Box("Bayrak", new Vector3(s * L - s * 0.2f, 1.35f, z * W), new Vector3(0.4f, 0.28f, 0.01f), flag, Root);
                }
        }

        // ---------------------------------------------------------- Kaleler

        static void BuildGoal(int s)
        {
            var g = new GameObject(s > 0 ? "KaleDogu" : "KaleBati").transform;
            g.SetParent(Root, false);
            float x = s * Pitch.HalfL;
            float hw = Pitch.GoalHalfW, h = Pitch.GoalH, depth = 2.2f, r = 0.06f;
            var white = MaterialLib.Lit(Color.white);
            white.SetFloat("_Smoothness", 0.6f);
            var postPm = new PhysicsMaterial("Direk") { bounciness = 0.7f, bounceCombine = PhysicsMaterialCombine.Maximum };

            GameObject Post(Vector3 p, Vector3 size)
            {
                var b = Box("Direk", p, size, white, g, true);
                b.GetComponent<Collider>().sharedMaterial = postPm;
                return b;
            }
            Post(new Vector3(x + s * r, h * 0.5f, -hw - r), new Vector3(r * 2, h, r * 2));
            Post(new Vector3(x + s * r, h * 0.5f, hw + r), new Vector3(r * 2, h, r * 2));
            Post(new Vector3(x + s * r, h + r, 0), new Vector3(r * 2, r * 2, 2 * hw + 4 * r));
            // arka çerçeve
            var frame = MaterialLib.Lit(new Color(0.8f, 0.8f, 0.8f));
            Box("ArkaUst", new Vector3(x + s * depth, h * 0.85f, 0), new Vector3(0.04f, 0.04f, 2 * hw), frame, g);
            Box("ArkaSol", new Vector3(x + s * depth, h * 0.42f, -hw), new Vector3(0.04f, h * 0.85f, 0.04f), frame, g);
            Box("ArkaSag", new Vector3(x + s * depth, h * 0.42f, hw), new Vector3(0.04f, h * 0.85f, 0.04f), frame, g);

            // file (görsel) + top durduran collider'lar
            var netTex = TexGen.Net();
            var netMat = MaterialLib.Transparent(Color.white, netTex);
            netMat.SetTextureScale("_BaseMap", new Vector2(10, 4));
            void Net(Vector3 c, Vector3 size, Vector3 rot)
            {
                var q = GameObject.CreatePrimitive(PrimitiveType.Quad);
                q.name = "File";
                Object.Destroy(q.GetComponent<Collider>());
                q.transform.SetParent(g, false);
                q.transform.position = c;
                q.transform.rotation = Quaternion.Euler(rot);
                q.transform.localScale = new Vector3(size.x, size.y, 1);
                var mr = q.GetComponent<MeshRenderer>();
                mr.sharedMaterial = netMat;
                mr.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
                // iki taraftan görünsün
                var q2 = Object.Instantiate(q, g);
                q2.transform.rotation = Quaternion.Euler(rot) * Quaternion.Euler(0, 180, 0);
            }
            Net(new Vector3(x + s * depth, h * 0.45f, 0), new Vector3(2 * hw, h * 0.9f), new Vector3(0, 90, 0));
            Net(new Vector3(x + s * depth * 0.5f, h * 0.93f, 0), new Vector3(depth, 2 * hw), new Vector3(90, 90, 0));
            Net(new Vector3(x + s * depth * 0.5f, h * 0.5f, -hw), new Vector3(depth, h), new Vector3(0, 0, 0));
            Net(new Vector3(x + s * depth * 0.5f, h * 0.5f, hw), new Vector3(depth, h), new Vector3(0, 0, 0));

            var netPm = new PhysicsMaterial("File") { bounciness = 0.05f, dynamicFriction = 0.9f, staticFriction = 0.9f,
                bounceCombine = PhysicsMaterialCombine.Minimum, frictionCombine = PhysicsMaterialCombine.Maximum };
            void Col(Vector3 c, Vector3 size)
            {
                var o = new GameObject("FileCollider");
                o.transform.SetParent(g, false);
                o.transform.position = c;
                var bc = o.AddComponent<BoxCollider>();
                bc.size = size;
                bc.sharedMaterial = netPm;
            }
            Col(new Vector3(x + s * (depth + 0.15f), h * 0.5f, 0), new Vector3(0.3f, h + 0.4f, 2 * hw + 0.6f));
            Col(new Vector3(x + s * depth * 0.5f, h + 0.25f, 0), new Vector3(depth, 0.3f, 2 * hw + 0.6f));
            Col(new Vector3(x + s * depth * 0.5f, h * 0.5f, -hw - 0.2f), new Vector3(depth, h, 0.2f));
            Col(new Vector3(x + s * depth * 0.5f, h * 0.5f, hw + 0.2f), new Vector3(depth, h, 0.2f));
        }

        // -------------------------------------------------------- Tribünler

        static void BuildStands(TeamInfo home, TeamInfo away)
        {
            var parent = new GameObject("Tribunler").transform;
            parent.SetParent(Root, false);
            var concrete = MaterialLib.Lit(new Color(0.34f, 0.35f, 0.38f));
            var roofMat = MaterialLib.Lit(new Color(0.12f, 0.13f, 0.15f));
            roofMat.SetFloat("_Smoothness", 0.5f);
            var crowdTex = TexGen.Crowd(512, 64, home.shirt, away.shirt, 11);
            var crowdMat = MaterialLib.LitTex(crowdTex, new Vector2(1, 1), 0.05f);

            float gapX = Pitch.HalfL + 9f, gapZ = Pitch.HalfW + 8f;
            int rows = 22;
            float rowH = 0.55f, rowD = 0.85f;
            // dört kenar: (merkez, yön, uzunluk)
            var sides = new[]
            {
                (new Vector3(0, 0, gapZ), new Vector3(0, 0, 1), 2f * gapX),
                (new Vector3(0, 0, -gapZ), new Vector3(0, 0, -1), 2f * gapX),
                (new Vector3(gapX, 0, 0), new Vector3(1, 0, 0), 2f * gapZ),
                (new Vector3(-gapX, 0, 0), new Vector3(-1, 0, 0), 2f * gapZ),
            };
            int si = 0;
            foreach (var (c, dir, len) in sides)
            {
                var side = new GameObject("Tribun" + si).transform;
                side.SetParent(parent, false);
                Quaternion rot = Quaternion.LookRotation(dir);
                // alt duvar
                var wall = Box("Duvar", c + Vector3.up * 0.6f, new Vector3(len, 1.2f, 0.3f), concrete, side);
                wall.transform.rotation = rot;
                // basamaklar tek blok + seyirci şeritleri
                for (int r = 0; r < rows; r++)
                {
                    Vector3 p = c + dir * (0.6f + r * rowD) + Vector3.up * (1.4f + r * rowH);
                    var step = Box("Basamak", p - Vector3.up * 0.25f, new Vector3(len + r * 2f * rowD, 0.5f, rowD), concrete, side);
                    step.transform.rotation = rot;
                    step.GetComponent<MeshRenderer>().shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
                    var q = GameObject.CreatePrimitive(PrimitiveType.Quad);
                    Object.Destroy(q.GetComponent<Collider>());
                    q.name = "Seyirci";
                    q.transform.SetParent(side, false);
                    q.transform.position = p + Vector3.up * 0.42f - dir * 0.1f;
                    q.transform.rotation = Quaternion.LookRotation(dir);
                    float ql = len + r * 2f * rowD;
                    q.transform.localScale = new Vector3(ql, 0.85f, 1);
                    var mr = q.GetComponent<MeshRenderer>();
                    var cm = new Material(crowdMat);
                    cm.SetTextureScale("_BaseMap", new Vector2(ql / 40f, 1f / 8f));
                    cm.SetTextureOffset("_BaseMap", new Vector2(r * 0.31f, (r % 8) / 8f));
                    mr.sharedMaterial = cm;
                    mr.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
                    crowdRows.Add((q.transform, q.transform.localPosition.y, r * 0.7f + si * 1.9f));
                }
                // arka duvar + çatı
                float topY = 1.4f + rows * rowH;
                Vector3 back = c + dir * (rows * rowD + 1.2f);
                var bw = Box("ArkaDuvar", back + Vector3.up * (topY * 0.5f + 2f), new Vector3(len + rows * 2f * rowD + 4f, topY + 4f, 0.6f), concrete, side);
                bw.transform.rotation = rot;
                var roof = Box("Cati", c + dir * (rows * rowD * 0.55f) + Vector3.up * (topY + 5f), new Vector3(len + rows * 2f * rowD + 4f, 0.4f, rows * rowD + 3f), roofMat, side);
                roof.transform.rotation = rot;
                roof.GetComponent<MeshRenderer>().shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
                // çatı altı ışık şeridi
                var strip = Box("IsikSeridi", c + dir * 2f + Vector3.up * (topY + 4.7f), new Vector3(len * 0.9f, 0.15f, 0.4f), MaterialLib.Emissive(new Color(1f, 0.97f, 0.9f), 6f), side);
                strip.transform.rotation = rot;
                si++;
            }
        }

        static void BuildBoards()
        {
            var parent = new GameObject("Panolar").transform;
            parent.SetParent(Root, false);
            var t1 = TexGen.Board(256, 32, new Color(0.05f, 0.25f, 0.6f), new Color(0.02f, 0.1f, 0.3f), 1);
            var t2 = TexGen.Board(256, 32, new Color(0.7f, 0.25f, 0.05f), new Color(0.3f, 0.1f, 0.02f), 2);
            float z = Pitch.HalfW + 4f;
            for (int i = -5; i < 5; i++)
            {
                var m = MaterialLib.Unlit(Color.white * 1.5f, i % 2 == 0 ? t1 : t2); // LED pano: hafif parlama (bloom)
                for (int s = -1; s <= 1; s += 2)
                {
                    var q = GameObject.CreatePrimitive(PrimitiveType.Quad);
                    Object.Destroy(q.GetComponent<Collider>());
                    q.transform.SetParent(parent, false);
                    q.transform.position = new Vector3(i * 10.5f + 5.25f, 0.5f, s * z);
                    q.transform.rotation = Quaternion.LookRotation(new Vector3(0, 0, s));
                    q.transform.localScale = new Vector3(10.3f, 1f, 1);
                    q.GetComponent<MeshRenderer>().sharedMaterial = m;
                }
            }
        }

        // ------------------------------------------------------ Aydınlatma

        static void BuildLighting()
        {
            RenderSettings.ambientMode = UnityEngine.Rendering.AmbientMode.Trilight;
            RenderSettings.ambientSkyColor = new Color(0.24f, 0.28f, 0.38f);
            RenderSettings.ambientEquatorColor = new Color(0.14f, 0.16f, 0.2f);
            RenderSettings.ambientGroundColor = new Color(0.06f, 0.08f, 0.06f);
            RenderSettings.fog = true;
            RenderSettings.fogMode = FogMode.Linear;
            RenderSettings.fogColor = new Color(0.05f, 0.06f, 0.1f);
            RenderSettings.fogStartDistance = 120f;
            RenderSettings.fogEndDistance = 320f;
            RenderSettings.skybox = null;

            // Ana ışık: projektörlerin toplamı (gölgeli)
            var lg = new GameObject("AnaIsik");
            lg.transform.SetParent(Root, false);
            MainLight = lg.AddComponent<Light>();
            MainLight.type = LightType.Directional;
            MainLight.color = new Color(1f, 0.97f, 0.92f);
            MainLight.intensity = 1.45f;
            MainLight.shadows = LightShadows.Soft;
            MainLight.shadowStrength = 0.82f;
            MainLight.shadowNormalBias = 0.25f;
            lg.transform.rotation = Quaternion.Euler(55f, -35f, 0);

            // karşı projektörlerden dolgu ışığı (gölgesiz): yüzler kararmasın
            var fg = new GameObject("DolguIsik");
            fg.transform.SetParent(Root, false);
            var fill = fg.AddComponent<Light>();
            fill.type = LightType.Directional;
            fill.color = new Color(0.82f, 0.88f, 1f);
            fill.intensity = 0.4f;
            fill.shadows = LightShadows.None;
            fg.transform.rotation = Quaternion.Euler(40f, 150f, 0);

            // ışık kuleleri
            var tower = MaterialLib.Lit(new Color(0.25f, 0.26f, 0.28f));
            var lamp = MaterialLib.Emissive(new Color(1f, 0.98f, 0.92f), 14f);
            float tx = Pitch.HalfL + 22f, tz = Pitch.HalfW + 22f;
            for (int sx = -1; sx <= 1; sx += 2)
                for (int sz = -1; sz <= 1; sz += 2)
                {
                    Vector3 basePos = new Vector3(sx * tx, 0, sz * tz);
                    var t = new GameObject("IsikKulesi").transform;
                    t.SetParent(Root, false);
                    t.position = basePos;
                    var pole = Box("Direk", basePos + Vector3.up * 21f, new Vector3(1.2f, 42f, 1.2f), tower, t);
                    pole.GetComponent<MeshRenderer>().shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
                    Vector3 head = basePos + Vector3.up * 43f;
                    Vector3 toCenter = (-basePos).normalized;
                    var panel = Box("Panel", head, new Vector3(8f, 5f, 0.6f), tower, t);
                    panel.transform.rotation = Quaternion.LookRotation(toCenter + Vector3.down * 0.5f);
                    for (int i = 0; i < 4; i++)
                        for (int j = 0; j < 3; j++)
                        {
                            var l = Box("Lamba", Vector3.zero, new Vector3(1.4f, 1.1f, 0.2f), lamp, panel.transform);
                            l.transform.localPosition = new Vector3(-0.36f + i * 0.24f, -0.3f + j * 0.3f, 0.6f);
                            l.transform.localRotation = Quaternion.identity;
                            l.transform.localScale = new Vector3(0.18f, 0.2f, 0.4f);
                            l.GetComponent<MeshRenderer>().shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
                        }
                    var sg = new GameObject("Projektor");
                    sg.transform.SetParent(t, false);
                    sg.transform.position = head;
                    sg.transform.rotation = Quaternion.LookRotation(new Vector3(0, 0, 0) - head);
                    var sl = sg.AddComponent<Light>();
                    sl.type = LightType.Spot;
                    sl.range = 180f;
                    sl.spotAngle = 70f;
                    sl.innerSpotAngle = 35f;
                    sl.intensity = 2200f;
                    sl.color = new Color(1f, 0.96f, 0.9f);
                    sl.shadows = LightShadows.None;
                    FloodLights.Add(sl);
                }
        }
    }
}
