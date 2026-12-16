using System.Collections.Generic;
using UnityEngine;

namespace GolGecesi
{
    /// Gerçekçi insan modeli (HumanAsset, CC0). Arayüz aynı: Build, Tick, OnState, Dive, Header, CelebrateBig.
    /// Hareket: dur / yürü / koş / depar + geri ve yan koşu klipleri hıza ve yöne göre harmanlanır.
    /// Şut, kayarak müdahale, plonjon, top tutma: klibin üstüne kemik dönüşleri (prosedürel).
    public partial class FootballerBody
    {
        /// -ilkel: eski ilkel gövdeyi kullan (karşılaştırma için)
        public static bool ForcePrimitive;

        bool real;
        Transform[] bones;
        int bPelvis, bSpine1, bSpine2, bSpine3, bNeck, bHead, bUArmL, bUArmR, bLArmL, bLArmR, bThighL, bThighR, bCalfL, bCalfR, bFootR;
        Transform model;             // gövdenin sağ (X), yukarı (Y), ileri (Z) eksenleri buradan
        float locoPhase, idleT, overW, prevOverW;
        Vector3 lastPos; bool hasLast;
        Vector3 velSmooth;
        HumanAsset.Clip overClip; float overT; bool overHold;

        static readonly Dictionary<string, Material> sharedMats = new Dictionary<string, Material>();
        static readonly string[] HairStyles = { null, "Hair_Buzzed", "Hair_SimpleParted", "Hair_SlickBack", "Hair_Balding", "Hair_Dreads" };
        static readonly string[] Facial = { null, null, "Hair_Beard", "Hair_Moustache", "Hair_MuttonChops" };
        static readonly Color[] HairColors =
        {
            new Color(0.05f, 0.04f, 0.035f), new Color(0.13f, 0.08f, 0.05f), new Color(0.24f, 0.15f, 0.08f), new Color(0.55f, 0.42f, 0.25f),
        };

        static Material Shared(string key, System.Func<Material> make)
        {
            if (sharedMats.TryGetValue(key, out var m) && m != null) return m;
            m = make(); sharedMats[key] = m; return m;
        }

        static bool UseReal => !ForcePrimitive && GameData.SimSeconds <= 0 && HumanAsset.Load();

        static FootballerBody BuildReal(GameObject go, TeamInfo team, bool keeper, int number)
        {
            var b = go.AddComponent<FootballerBody>();
            b.real = true;
            int seed = (team.name.GetHashCode() & 0x7fff) * 31 + number * 7919;
            var rnd = new System.Random(seed);
            int tone = rnd.Next(100) < 55 ? 0 : rnd.Next(100) < 60 ? 1 : 2;

            b.root = new GameObject("Govde").transform;
            b.root.SetParent(go.transform, false);
            var model = new GameObject("Model").transform;
            model.SetParent(b.root, false);

            int nb = HumanAsset.boneName.Length;
            b.bones = new Transform[nb];
            for (int i = 0; i < nb; i++)
            {
                var t = new GameObject(HumanAsset.boneName[i]).transform;
                int p = HumanAsset.parent[i];
                t.SetParent(p >= 0 ? b.bones[p] : model, false);
                t.localPosition = HumanAsset.restT[i];
                t.localRotation = HumanAsset.poseR[i];
                t.localScale = HumanAsset.restS[i];
                b.bones[i] = t;
            }
            int B(string n) => HumanAsset.Bone(n);
            b.bPelvis = B("pelvis"); b.bSpine1 = B("spine_01"); b.bSpine2 = B("spine_02"); b.bSpine3 = B("spine_03");
            b.bNeck = B("neck_01"); b.bHead = B("Head");
            b.bUArmL = B("upperarm_l"); b.bUArmR = B("upperarm_r"); b.bLArmL = B("lowerarm_l"); b.bLArmR = B("lowerarm_r");
            b.bThighL = B("thigh_l"); b.bThighR = B("thigh_r"); b.bCalfL = B("calf_l"); b.bCalfR = B("calf_r"); b.bFootR = B("foot_r");

            b.model = model;

            // malzemeler
            var kit = Shared("kit/" + team.name + (keeper ? "/k" : "") + tone, () =>
            {
                var m = MaterialLib.LitNormal(HumanAsset.KitAlbedo(team, keeper, tone), HumanAsset.normal, 0.9f, 0.28f);
                return m;
            });
            var eyeM = Shared("goz", () => MaterialLib.LitTex(HumanAsset.eyes, Vector2.one, 0.75f));
            Color hairC = HairColors[tone == 0 ? rnd.Next(HairColors.Length) : rnd.Next(2)];
            int hc = System.Array.IndexOf(HairColors, hairC);
            var hairM = Shared("sac" + hc, () => { var m = MaterialLib.LitTex(HumanAsset.hairTex, Vector2.one, 0.22f); m.SetColor("_BaseColor", hairC * 1.6f); return m; });

            var smr = model.gameObject.AddComponent<SkinnedMeshRenderer>();
            smr.sharedMesh = HumanAsset.mesh;
            smr.bones = b.bones;
            smr.rootBone = model;
            smr.sharedMaterials = new[] { kit, eyeM, hairM };
            smr.localBounds = new Bounds(new Vector3(0, 0.9f, 0), new Vector3(2.4f, 2.4f, 2.4f));
            smr.skinnedMotionVectors = false;

            // sırt numarası
            var numGo = new GameObject("Numara");
            numGo.transform.SetParent(model, false);
            var nsmr = numGo.AddComponent<SkinnedMeshRenderer>();
            nsmr.sharedMesh = HumanAsset.numberMesh;
            nsmr.bones = b.bones;
            nsmr.rootBone = model;
            nsmr.localBounds = smr.localBounds;
            nsmr.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
            Color numC = keeper ? (team.keeper.grayscale > 0.5f ? new Color(0.1f, 0.1f, 0.12f) : Color.white) : team.number;
            nsmr.sharedMaterial = Shared("no/" + number + "/" + ColorUtility.ToHtmlStringRGB(numC), () => MaterialLib.LitCutout(NumberTexture(number, numC), 0.3f));

            // saç / sakal
            string style = HairStyles[rnd.Next(HairStyles.Length)];
            if (style == "Hair_Dreads" && tone == 0) style = "Hair_SimpleParted";
            string face = Facial[rnd.Next(Facial.Length)];
            foreach (var hs in new[] { style, face })
            {
                if (hs == null || !HumanAsset.hair.TryGetValue(hs, out var hm)) continue;
                var hg = new GameObject(hs);
                hg.transform.SetParent(b.bones[b.bHead], false);
                hg.AddComponent<MeshFilter>().sharedMesh = hm;
                var mr = hg.AddComponent<MeshRenderer>();
                mr.sharedMaterial = hairM;
            }

            b.phase = (float)rnd.NextDouble();
            b.locoPhase = b.phase;
            b.idleT = (float)rnd.NextDouble() * 2f;
            return b;
        }

        static Texture2D NumberTexture(int number, Color numC)
        {
            const int S = 128;
            var px = new Color32[S * S];
            string txt = number.ToString();
            float bw = HumanAsset.NumW, bh = HumanAsset.NumY1 - HumanAsset.NumY0;
            const float numH = 0.22f, digW = 0.125f, gap = 0.025f, thick = 0.034f;
            float totalW = txt.Length * digW + (txt.Length - 1) * gap;
            Color outline = numC.grayscale > 0.5f ? new Color(0.08f, 0.08f, 0.1f) : new Color(0.95f, 0.95f, 0.95f);
            for (int y = 0; y < S; y++)
                for (int x = 0; x < S; x++)
                {
                    float mx = ((x + 0.5f) / S - 0.5f) * bw, my = ((y + 0.5f) / S - 0.55f) * bh;
                    float best = 9f;
                    for (int d = 0; d < txt.Length; d++)
                    {
                        float x0 = -totalW * 0.5f + d * (digW + gap);
                        float lx = mx - x0 - thick * 0.5f, ly = my + numH * 0.5f - thick * 0.5f;
                        var path = Digits[txt[d] - '0'];
                        for (int k = 0; k + 3 < path.Length; k += 2)
                        {
                            float dist = SegDist(lx, ly, path[k] * (digW - thick), path[k + 1] * (numH - thick), path[k + 2] * (digW - thick), path[k + 3] * (numH - thick));
                            if (dist < best) best = dist;
                        }
                    }
                    float aIn = Mathf.Clamp01((thick * 0.5f - best) / 0.004f + 0.5f);
                    float aOut = Mathf.Clamp01((thick * 0.5f + 0.011f - best) / 0.004f + 0.5f);
                    Color c = Color.Lerp(outline, numC, aIn);
                    c.a = Mathf.Max(aIn, aOut);
                    px[y * S + x] = c;
                }
            var tx = new Texture2D(S, S, TextureFormat.RGBA32, true) { wrapMode = TextureWrapMode.Clamp, filterMode = FilterMode.Trilinear };
            tx.SetPixels32(px); tx.Apply(true, true);
            return tx;
        }

        // ---------------------------------------------------------------- animasyon
        static Vector4[] acc;
        static Vector3 accPel; static float accPelW;

        static void AccClip(HumanAsset.Clip c, float t, float w)
        {
            if (c == null || w <= 0.0001f) return;
            float f = Mathf.Clamp(t * c.fps, 0, c.frames - 1);
            int i0 = (int)f; int i1 = Mathf.Min(i0 + 1, c.frames - 1); float u = f - i0;
            for (int k = 0; k < c.bone.Length; k++)
            {
                var d = c.data[k]; int bi = c.bone[k];
                if (c.kind[k] == 0)
                {
                    int a = i0 * 4, b = i1 * 4;
                    var q = new Vector4(d[a] + (d[b] - d[a]) * u, d[a + 1] + (d[b + 1] - d[a + 1]) * u, d[a + 2] + (d[b + 2] - d[a + 2]) * u, d[a + 3] + (d[b + 3] - d[a + 3]) * u);
                    var rest = HumanAsset.poseR[bi];
                    if (q.x * rest.x + q.y * rest.y + q.z * rest.z + q.w * rest.w < 0) q = -q;
                    acc[bi] += q * w;
                }
                else
                {
                    int a = i0 * 3, b = i1 * 3;
                    accPel += new Vector3(d[a] + (d[b] - d[a]) * u, d[a + 1] + (d[b + 1] - d[a + 1]) * u, d[a + 2] + (d[b + 2] - d[a + 2]) * u) * w;
                    accPelW += w;
                }
            }
        }

        static HumanAsset.Clip C(string n) => HumanAsset.clips.TryGetValue(n, out var c) ? c : null;

        void StartOver(string clip, bool hold)
        {
            var c = C(clip);
            if (c == null) return;
            overClip = c; overT = 0; overHold = hold;
        }

        void OnStateReal(PState s)
        {
            if (s == PState.Down) StartOver("Hit_Knockback", true);
            else if (s == PState.Celebrating) StartOver(big ? "Dance_Loop" : (Random.value < 0.5f ? "Yes" : "Dance_Loop"), false);
            else overClip = null;
        }

        // kemiği kendi ekleminde gövdenin ekseni çevresinde döndür. X: + geriye (bacak), + öne eğilme (gövde); Z: + sağa açılma
        void Rot(int bi, float deg, bool zAxis = false)
        {
            if (deg == 0) return;
            var t = bones[bi];
            t.rotation = Quaternion.AngleAxis(deg, zAxis ? model.forward : model.right) * t.rotation;
        }

        void RotY(int bi, float deg)
        {
            if (deg == 0) return;
            var t = bones[bi];
            t.rotation = Quaternion.AngleAxis(deg, model.up) * t.rotation;
        }

        void TickReal(float dt, float speed, bool sprint)
        {
            stT += dt;
            int nb = bones.Length;
            if (acc == null || acc.Length < nb) acc = new Vector4[nb];
            for (int i = 0; i < nb; i++) acc[i] = Vector4.zero;
            accPel = Vector3.zero; accPelW = 0;

            // hareket yönü (gövdeye göre)
            var pos = transform.position;
            if (!hasLast) { lastPos = pos; hasLast = true; }
            var vel = dt > 0 ? (pos - lastPos) / dt : Vector3.zero;
            lastPos = pos;
            if (vel.sqrMagnitude > 400f) vel = Vector3.zero; // ışınlama
            velSmooth = Vector3.Lerp(velSmooth, vel, 1f - Mathf.Exp(-dt * 10f));
            var lv = transform.InverseTransformDirection(velSmooth); lv.y = 0;
            float s = Mathf.Max(speed, lv.magnitude * 0.9f);
            float fw = 1, bw = 0, lw = 0, rw = 0;
            if (s > 0.6f && lv.sqrMagnitude > 0.2f)
            {
                var d = lv.normalized;
                fw = Mathf.Max(0, d.z); bw = Mathf.Max(0, -d.z); rw = Mathf.Max(0, d.x); lw = Mathf.Max(0, -d.x);
                float sum = fw + bw + rw + lw; fw /= sum; bw /= sum; rw /= sum; lw /= sum;
            }

            // hız → dur / yürü / koş / depar ağırlıkları
            float wIdle, wWalk, wJog, wSprint;
            if (s < 1.4f) { float k = s / 1.4f; wIdle = 1 - k; wWalk = k; wJog = 0; wSprint = 0; }
            else if (s < 3.8f) { float k = (s - 1.4f) / 2.4f; wIdle = 0; wWalk = 1 - k; wJog = k; wSprint = 0; }
            else { float k = Mathf.Clamp01((s - 3.8f) / 3.0f); if (sprint) k = Mathf.Max(k, 0.6f); wIdle = 0; wWalk = 0; wJog = 1 - k; wSprint = k; }
            // yan/geri hareket deparı bastırır
            float side = bw + lw + rw;
            wJog += wSprint * side; wSprint *= 1 - side;
            float stride = wWalk * 1.9f + wJog * 3.3f + wSprint * 4.6f + wIdle * 1.9f;
            locoPhase += dt * s / Mathf.Max(0.5f, stride);
            idleT += dt;

            // büyük klip (yere düşme, sevinç) karışımı
            float target = overClip != null && (st == PState.Down || st == PState.Celebrating) ? 1f : 0f;
            overW = Mathf.MoveTowards(overW, target, dt / 0.18f);
            float lw0 = 1f - overW;
            var walk = C("Walk_Loop"); var jog = C("Jog_Fwd_Loop"); var spr = C("Sprint_Loop");
            AccClip(C("Idle_Loop"), Mathf.Repeat(idleT, C("Idle_Loop").Length), wIdle * lw0);
            float ph = Mathf.Repeat(locoPhase, 1f);
            AccClip(walk, ph * walk.Length, wWalk * lw0 * fw);
            AccClip(jog, ph * jog.Length, wJog * lw0 * fw);
            AccClip(spr, ph * spr.Length, wSprint * lw0);
            float mv = (wWalk + wJog) * lw0;
            var jb = C("Jog_Bwd_Loop"); AccClip(jb, ph * jb.Length, mv * bw);
            var jl = C("Jog_Left_Loop"); AccClip(jl, ph * jl.Length, mv * lw);
            var jr = C("Jog_Right_Loop"); AccClip(jr, ph * jr.Length, mv * rw);
            if (overClip != null)
            {
                overT += dt;
                float t = overClip.loop || !overHold ? Mathf.Repeat(overT, overClip.Length) : Mathf.Min(overT, overClip.Length);
                AccClip(overClip, t, overW);
            }
            else if (overW > 0 && prevClip != null) AccClip(prevClip, prevT, overW);
            if (overClip != null) { prevClip = overClip; prevT = overClip.loop || !overHold ? Mathf.Repeat(overT, overClip.Length) : Mathf.Min(overT, overClip.Length); }

            // uygula
            for (int i = 0; i < nb; i++)
            {
                var a = acc[i];
                float m = a.magnitude;
                if (m < 1e-5f) continue;
                a /= m;
                bones[i].localRotation = new Quaternion(a.x, a.y, a.z, a.w);
            }
            if (accPelW > 0.0001f) bones[bPelvis].localPosition = accPel / accPelW;

            // ---------------------------------------------------------------- prosedürel katman
            Quaternion rootRot = Quaternion.identity;
            Vector3 rootPos = Vector3.zero;
            float lean = sprint ? 6f * Mathf.Clamp01(s / 7f) : 0f;

            if (kickT >= 0)
            {
                kickT += dt;
                float k = kickT / 0.34f;
                if (k > 1) kickT = -1;
                else
                {
                    // geri çekiş → vuruş → takip
                    float hip = k < 0.38f ? Mathf.Lerp(0, 45f, k / 0.38f) : Mathf.Lerp(45f, -80f, Mathf.SmoothStep(0, 1, (k - 0.38f) / 0.62f));
                    float knee = k < 0.38f ? Mathf.Lerp(10f, 85f, k / 0.38f) : Mathf.Lerp(85f, 5f, Mathf.Clamp01((k - 0.38f) / 0.35f));
                    float env = Mathf.Sin(Mathf.Clamp01(k) * Mathf.PI);
                    float blendK = Mathf.Clamp01(k * 6f) * Mathf.Clamp01((1 - k) * 5f);
                    // koşu pozunu kemiklerden sil, vuruş pozunu ekle
                    bones[bThighR].localRotation = Quaternion.Slerp(bones[bThighR].localRotation, HumanAsset.poseR[bThighR], blendK);
                    bones[bCalfR].localRotation = Quaternion.Slerp(bones[bCalfR].localRotation, HumanAsset.poseR[bCalfR], blendK);
                    Rot(bThighR, hip * blendK);
                    Rot(bCalfR, knee * blendK);
                    Rot(bThighL, -8f * env); Rot(bCalfL, 18f * env);
                    Rot(bUArmL, -40f * env, true); Rot(bUArmR, 22f * env, true);
                    lean -= 8f * env;
                    RotY(bSpine2, -14f * env);
                }
            }
            if (headerT >= 0)
            {
                headerT += dt;
                float k = headerT / 0.45f;
                if (k > 1) headerT = -1;
                else
                {
                    float e = Mathf.Sin(k * Mathf.PI);
                    rootPos.y = e * 0.45f;
                    lean += (k < 0.5f ? -12f : 28f) * e;
                    Rot(bUArmL, -40f * e, true); Rot(bUArmR, 40f * e, true);
                    Rot(bThighL, -25f * e); Rot(bCalfL, 50f * e); Rot(bCalfR, 30f * e);
                }
            }

            switch (st)
            {
                case PState.Sliding:
                {
                    float k = Mathf.Clamp01(stT / 0.15f);
                    rootRot = Quaternion.Euler(-62f * k, 0, 0);
                    rootPos = new Vector3(0, -0.55f * k, 0);
                    Rot(bThighR, -60f * k); Rot(bCalfR, -10f * k);
                    Rot(bThighL, -40f * k); Rot(bCalfL, 55f * k);
                    Rot(bUArmL, -45f * k, true); Rot(bUArmR, 30f * k, true);
                    lean = 0;
                    break;
                }
                case PState.Diving:
                {
                    float k = Mathf.Clamp01(stT / 0.25f);
                    rootRot = Quaternion.Euler(0, 0, -diveSide * 82f * k);
                    rootPos = new Vector3(0, Mathf.Sin(Mathf.Clamp01(stT / 0.5f) * Mathf.PI) * 0.6f * (1 - Mathf.Clamp01(stT - 0.5f)), 0);
                    Rot(bUArmL, -150f * k, true); Rot(bUArmR, 150f * k, true);
                    Rot(bThighL, -10f * k); Rot(bThighR, 8f * k);
                    lean = 0;
                    break;
                }
                case PState.Holding:
                {
                    // topu elde tutan: kaleci (göğüste) ya da taç atan (başın üstünde); diğer duran top kullananlar normal durur
                    var f = me != null ? me : (me = GetComponent<Footballer>());
                    var m = Match.Current;
                    bool throwIn = m != null && f != null && m.state == MatchState.Restart && m.restartType == RestartType.ThrowIn && m.restartTeam == f.team;
                    float k = Mathf.Clamp01(stT / 0.2f);
                    if (throwIn)
                    {
                        Rot(bUArmL, -165f * k); Rot(bUArmR, -165f * k); Rot(bLArmL, -55f * k); Rot(bLArmR, -55f * k);
                    }
                    else if (f != null && f.IsKeeper)
                    {
                        Rot(bUArmL, -50f * k); Rot(bUArmR, -50f * k); Rot(bLArmL, -60f * k); Rot(bLArmR, -60f * k);
                        Rot(bUArmL, 12f * k, true); Rot(bUArmR, -12f * k, true);
                    }
                    break;
                }
                case PState.Celebrating:
                    celebrateT += dt;
                    break;
            }
            if (st != PState.Celebrating) big = false;
            Rot(bSpine1, lean * 0.5f); Rot(bSpine2, lean * 0.5f);
            FeintTick(dt, out float fl, out float ft, out var fs);
            if (fl != 0) { Rot(bSpine1, -fl * 0.6f, true); Rot(bSpine2, -fl * 0.6f, true); }
            if (ft != 0) { RotY(bSpine2, ft); RotY(bSpine3, ft * 0.5f); }

            root.localRotation = Quaternion.Slerp(root.localRotation, rootRot, 1f - Mathf.Exp(-dt * 18f));
            if (feintSpin && feintT >= 0) root.localRotation = fs * rootRot;
            root.localPosition = Vector3.Lerp(root.localPosition, rootPos, 1f - Mathf.Exp(-dt * 20f));
        }

        HumanAsset.Clip prevClip; float prevT;
        Footballer me;
    }
}
