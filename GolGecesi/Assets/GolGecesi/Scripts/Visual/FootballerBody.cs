using UnityEngine;

namespace GolGecesi
{
    /// MODEL SLOT: Geçici insan modeli (ilkel şekillerden) + prosedürel animasyon.
    /// Mixamo/insan modeli gelince aynı arayüzü (Build, Tick, OnState, Dive, Header, CelebrateBig) koruyan bir sınıfla değiştirilecek.
    public class FootballerBody : MonoBehaviour
    {
        Transform root, hips, torso, head, legL, legR, kneeL, kneeR, armL, armR;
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

        static Transform Part(PrimitiveType type, Transform parent, Vector3 localPos, Vector3 scale, Material mat, string name)
        {
            var g = GameObject.CreatePrimitive(type);
            g.name = name;
            Object.Destroy(g.GetComponent<Collider>());
            g.transform.SetParent(parent, false);
            g.transform.localPosition = localPos;
            g.transform.localScale = scale;
            var r = g.GetComponent<MeshRenderer>();
            r.sharedMaterial = mat;
            return g.transform;
        }

        static Transform Pivot(Transform parent, Vector3 localPos, string name)
        {
            var t = new GameObject(name).transform;
            t.SetParent(parent, false);
            t.localPosition = localPos;
            return t;
        }

        public static FootballerBody Build(GameObject go, TeamInfo team, bool keeper, int number)
        {
            var b = go.AddComponent<FootballerBody>();
            Color shirtC = keeper ? team.keeper : team.shirt;
            var shirt = Mat(shirtC, 0.35f);
            var shorts = Mat(keeper ? team.keeper * 0.6f : team.shorts, 0.3f);
            var socks = Mat(keeper ? team.keeper * 0.8f : team.socks, 0.2f);
            float tone = Random.Range(0f, 1f);
            var skin = Mat(Color.Lerp(new Color(0.96f, 0.80f, 0.68f), new Color(0.45f, 0.30f, 0.22f), tone * tone), 0.3f);
            var hair = Mat(Color.Lerp(new Color(0.08f, 0.06f, 0.05f), new Color(0.45f, 0.32f, 0.2f), Random.value * 0.6f), 0.15f);
            var boot = Mat(Random.value < 0.5f ? new Color(0.08f, 0.08f, 0.09f) : new Color(0.95f, 0.95f, 0.95f), 0.6f);

            float h = Random.Range(0.95f, 1.05f);
            b.root = Pivot(go.transform, Vector3.zero, "Govde");
            b.root.localScale = Vector3.one * h;
            b.hips = Pivot(b.root, new Vector3(0, 0.95f, 0), "Kalca");
            Part(PrimitiveType.Capsule, b.hips, new Vector3(0, 0.02f, 0), new Vector3(0.36f, 0.14f, 0.24f), shorts, "Sort");
            b.torso = Pivot(b.hips, new Vector3(0, 0.1f, 0), "Gogus");
            Part(PrimitiveType.Capsule, b.torso, new Vector3(0, 0.3f, 0), new Vector3(0.42f, 0.32f, 0.26f), shirt, "Forma");
            b.head = Pivot(b.torso, new Vector3(0, 0.66f, 0), "Bas");
            Part(PrimitiveType.Sphere, b.head, new Vector3(0, 0.1f, 0), new Vector3(0.21f, 0.25f, 0.23f), skin, "Yuz");
            Part(PrimitiveType.Sphere, b.head, new Vector3(0, 0.17f, -0.02f), new Vector3(0.225f, 0.17f, 0.235f), hair, "Sac");
            Part(PrimitiveType.Cylinder, b.torso, new Vector3(0, 0.6f, 0), new Vector3(0.1f, 0.06f, 0.1f), skin, "Boyun");

            // kollar
            b.armL = Pivot(b.torso, new Vector3(-0.25f, 0.5f, 0), "KolSol");
            Part(PrimitiveType.Capsule, b.armL, new Vector3(0, -0.14f, 0), new Vector3(0.12f, 0.15f, 0.12f), shirt, "Kol");
            Part(PrimitiveType.Capsule, b.armL, new Vector3(0, -0.4f, 0), new Vector3(0.09f, 0.17f, 0.09f), keeper ? shirt : skin, "OnKol");
            b.armR = Pivot(b.torso, new Vector3(0.25f, 0.5f, 0), "KolSag");
            Part(PrimitiveType.Capsule, b.armR, new Vector3(0, -0.14f, 0), new Vector3(0.12f, 0.15f, 0.12f), shirt, "Kol");
            Part(PrimitiveType.Capsule, b.armR, new Vector3(0, -0.4f, 0), new Vector3(0.09f, 0.17f, 0.09f), keeper ? shirt : skin, "OnKol");

            // bacaklar (kalça + diz)
            b.legL = Pivot(b.hips, new Vector3(-0.1f, -0.02f, 0), "BacakSol");
            Part(PrimitiveType.Capsule, b.legL, new Vector3(0, -0.2f, 0), new Vector3(0.15f, 0.22f, 0.15f), skin, "Uyluk");
            b.kneeL = Pivot(b.legL, new Vector3(0, -0.44f, 0), "DizSol");
            Part(PrimitiveType.Capsule, b.kneeL, new Vector3(0, -0.2f, 0), new Vector3(0.12f, 0.21f, 0.12f), socks, "Konc");
            Part(PrimitiveType.Cube, b.kneeL, new Vector3(0, -0.45f, 0.05f), new Vector3(0.1f, 0.07f, 0.25f), boot, "Krampon");
            b.legR = Pivot(b.hips, new Vector3(0.1f, -0.02f, 0), "BacakSag");
            Part(PrimitiveType.Capsule, b.legR, new Vector3(0, -0.2f, 0), new Vector3(0.15f, 0.22f, 0.15f), skin, "Uyluk");
            b.kneeR = Pivot(b.legR, new Vector3(0, -0.44f, 0), "DizSag");
            Part(PrimitiveType.Capsule, b.kneeR, new Vector3(0, -0.2f, 0), new Vector3(0.12f, 0.21f, 0.12f), socks, "Konc");
            Part(PrimitiveType.Cube, b.kneeR, new Vector3(0, -0.45f, 0.05f), new Vector3(0.1f, 0.07f, 0.25f), boot, "Krampon");

            // sırt numarası
            var numGo = new GameObject("Numara");
            numGo.transform.SetParent(b.torso, false);
            numGo.transform.localPosition = new Vector3(0, 0.33f, -0.14f);
            numGo.transform.localRotation = Quaternion.Euler(0, 180f, 0);
            var tm = numGo.AddComponent<TextMesh>();
            tm.text = number.ToString();
            tm.font = MaterialLib.Font;
            tm.fontSize = 64;
            tm.characterSize = 0.035f;
            tm.anchor = TextAnchor.MiddleCenter;
            tm.alignment = TextAlignment.Center;
            tm.fontStyle = FontStyle.Bold;
            tm.color = team.number;
            numGo.GetComponent<MeshRenderer>().sharedMaterial = MaterialLib.FontMaterial;

            foreach (var r in go.GetComponentsInChildren<MeshRenderer>())
                r.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.On;
            numGo.GetComponent<MeshRenderer>().shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
            b.phase = Random.value * 10f;
            return b;
        }

        public void OnState(PState s)
        {
            st = s; stT = 0;
            if (s == PState.Kicking) kickT = 0;
            if (s == PState.Celebrating) celebrateT = 0;
        }

        public void Dive(int side) { diveSide = side; }
        public void Header() { headerT = 0; }
        public void CelebrateBig() { big = true; celebrateT = 0; }

        public void Tick(float dt, float speed, bool sprint)
        {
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
            float armSpread = 8f;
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

            root.localRotation = Quaternion.Slerp(root.localRotation, rootRot, 1f - Mathf.Exp(-dt * 18f));
            root.localPosition = Vector3.Lerp(root.localPosition, rootPos + Vector3.up * bob, 1f - Mathf.Exp(-dt * 20f));
            torso.localRotation = Quaternion.Euler(lean, s * 6f * runAmt, 0);
            legL.localRotation = Quaternion.Euler(lL, 0, 0);
            legR.localRotation = Quaternion.Euler(lR, 0, 0);
            kneeL.localRotation = Quaternion.Euler(kL, 0, 0);
            kneeR.localRotation = Quaternion.Euler(kR, 0, 0);
            armL.localRotation = Quaternion.Euler(aL, 0, -armSpread);
            armR.localRotation = Quaternion.Euler(aR, 0, armSpread);
        }
    }
}
