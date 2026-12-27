using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;

namespace Mahalle
{
    /// Malzemeler (Resources'tan) ve hareketli nesnelerin ortak çizim sınıfı.
    public static class Cizim
    {
        public static Material yuzey, kemikli, parca, yazi1, yazi2, deniz, gok, cizgi, yagis;
        public static Transform kok;
        public static void Yukle()
        {
            Material M(string a) => Resources.Load<Material>("Malzeme/" + a);
            yuzey = M("Yuzey"); kemikli = M("Kemikli"); parca = M("Parca"); yazi1 = M("Yazi1"); yazi2 = M("Yazi2"); deniz = M("Deniz"); gok = M("Gok"); yagis = M("Yagis"); cizgi = yuzey;
            kok = new GameObject("Dunya").transform;
        }
        public static MeshRenderer Koy(string ad, Mesh ag, Material m, bool golge = true, bool alir = true, Transform ust = null)
        {
            var g = new GameObject(ad); g.transform.SetParent(ust != null ? ust : kok, false); g.AddComponent<MeshFilter>().sharedMesh = ag; var r = g.AddComponent<MeshRenderer>(); r.sharedMaterial = m; r.shadowCastingMode = golge ? ShadowCastingMode.On : ShadowCastingMode.Off;
            r.receiveShadows = alir; r.lightProbeUsage = LightProbeUsage.Off; r.reflectionProbeUsage = ReflectionProbeUsage.Off; r.motionVectorGenerationMode = MotionVectorGenerationMode.ForceNoMotion; return r;
        }
    }

    /// Kemikli (tek çizimlik) hareketli nesne: insan, motor, araba, kedi, kuş…
    public sealed class Nesne
    {
        static readonly int KEM = Shader.PropertyToID("_Kemikler"), NES = Shader.PropertyToID("_Nesne");
        public readonly GameObject go; public readonly Transform t; public readonly Matrix4x4[] m; readonly MeshRenderer r; readonly MeshFilter f; readonly MaterialPropertyBlock pb = new MaterialPropertyBlock();
        public float isik, parla; float isikSay; bool acik = true;
        public Nesne(string ad, Mesh ag, Matrix4x4[] kemik = null)
        {
            m = kemik ?? new Matrix4x4[16]; if (kemik == null) for (int i = 0; i < 16; i++) m[i] = Matrix4x4.identity;
            r = Cizim.Koy(ad, ag, Cizim.kemikli); go = r.gameObject; t = go.transform; f = go.GetComponent<MeshFilter>(); Yaz(0);
        }
        public Mesh Ag { get => f.sharedMesh; set => f.sharedMesh = value; }
        public bool Acik { get => acik; set { if (acik != value) { acik = value; go.SetActive(value); } } }
        public bool Gorunuyor => r.isVisible;
        public Vector3 Yer { get => t.position; set => t.position = value; }
        public void Koy(float x, float y, float z, float aci) => t.SetPositionAndRotation(new Vector3(x, y, z), Quaternion.AngleAxis(aci * Mathf.Rad2Deg, Vector3.up));
        /// Kemikleri ve üstüne düşen lamba ışığını gölgelendiriciye yollar.
        public void Yaz(float dt)
        {
            isikSay -= dt; if (isikSay <= 0) { isikSay = .12f; isik = Dunya.LambaNokta(t.position); }
            if (parla > 0) parla = Mathf.Max(0, parla - dt * 3); pb.SetMatrixArray(KEM, m); pb.SetVector(NES, new Vector4(isik, parla, 0, 0)); r.SetPropertyBlock(pb);
        }
        public void Sil() { if (go != null) Object.Destroy(go); }
    }

    /// Duman, toz, su, kıvılcım, fren izi, halka… Hepsi tek çizim.
    public sealed class Parcaciklar
    {
        struct P { public Vector3 p, v; public float t, om, b0, b1, a, cekim; public Color32 c; public byte tur; }   // tur: 0 bakan, 1 yerde yatık, 2 bakan ışık, 3 yerde ışık
        const int N = 420; readonly P[] p = new P[N]; int son; readonly Mesh ag; readonly Vector3[] v = new Vector3[N * 4]; readonly Color32[] c = new Color32[N * 4]; readonly Vector4[] uvd = new Vector4[N * 4]; bool bos = true;
        public Parcaciklar()
        {
            ag = new Mesh { name = "Parcacik" }; ag.MarkDynamic(); var ix = new int[N * 6]; for (int i = 0; i < N; i++) { int k = i * 4, q = i * 6; ix[q] = k; ix[q + 1] = k + 1; ix[q + 2] = k + 2; ix[q + 3] = k; ix[q + 4] = k + 2; ix[q + 5] = k + 3; }
            ag.vertices = v; ag.colors32 = c; ag.SetUVs(0, uvd); ag.SetIndices(ix, MeshTopology.Triangles, 0, false); ag.bounds = new Bounds(Vector3.zero, Vector3.one * 4000); Cizim.Koy("Parcacik", ag, Cizim.parca, false, false);
        }
        public void Ekle(Vector3 yer, Vector3 hiz, float omur, float b0, float b1, Color32 renk, float alfa, float cekim = 0, int tur = 0)
        {
            for (int i = 0; i < N; i++) { son = (son + 1) % N; if (p[son].t <= 0) break; }
            p[son] = new P { p = yer, v = hiz, t = omur, om = omur, b0 = b0, b1 = b1, a = alfa, c = renk, cekim = cekim, tur = (byte)tur }; bos = false;
        }
        public void Guncelle(float dt, Transform kam)
        {
            if (bos) return; Vector3 sag = kam.right, ust = kam.up; bool var_ = false;
            for (int i = 0; i < N; i++)
            {
                int k = i * 4; if (p[i].t <= 0) { v[k] = v[k + 1] = v[k + 2] = v[k + 3] = default; continue; }
                var_ = true; p[i].t -= dt; p[i].v.y -= p[i].cekim * dt; p[i].v *= Mathf.Exp(-dt * (p[i].cekim > 0 ? .4f : 1.6f)); p[i].p += p[i].v * dt; float u = 1 - Mathf.Max(0, p[i].t) / p[i].om, b = Mathf.Lerp(p[i].b0, p[i].b1, u); bool yer = p[i].tur == 1 || p[i].tur == 3;
                Vector3 s = yer ? new Vector3(b, 0, 0) : sag * b, y = yer ? new Vector3(0, 0, b) : ust * b, o = p[i].p; v[k] = o - s - y; v[k + 1] = o - s + y; v[k + 2] = o + s + y; v[k + 3] = o + s - y; float z = p[i].tur >= 2 ? 1 : 0;
                uvd[k] = new Vector4(-1, -1, z, 0); uvd[k + 1] = new Vector4(-1, 1, z, 0); uvd[k + 2] = new Vector4(1, 1, z, 0); uvd[k + 3] = new Vector4(1, -1, z, 0); var r = p[i].c; r.a = (byte)(255 * p[i].a * Mathf.Min(1, (1 - u) * 2.2f) * Mathf.Min(1, u * 9 + .3f)); c[k] = c[k + 1] = c[k + 2] = c[k + 3] = r;
            }
            ag.vertices = v; ag.colors32 = c; ag.SetUVs(0, uvd); bos = !var_;
        }
    }
}
