using System.Collections; using UnityEngine; using static Mahalle.Harita;
namespace Mahalle { public static partial class Film {
    /// Kanal profil resmi için kare: Abi ve Kadir, düz renk önünde (kurguda dairenin içine oturur).
    static IEnumerator Pp()
    {
        Sahne(28, 44, 10.2f); YayaYok(true); TrafikYok(true); var abi = Al("abi", 28, 40, 0); var kadir = Al("kadir", 27.35f, 39.1f, .12f); yield return B(1);
        var y = new Yapi { kemik = 0 }; y.Kutu(0, 2.5f, 0, 30, 14, .1f, 0xf2b91f, new Ay { yum = false }); var fon = new Nesne("Fon", y.Ag("Fon", 0)); fon.Koy(28, Zemin(28, 34.5f) - 1, 34.5f, 0); fon.Yaz(0);
        Ac("pp"); abi.bak = () => Oyun.kam.transform.position; kadir.bak = () => abi.Yuz; kadir.jest = "bel"; void C(float a, float uz, float ky, float by, float fov) { var o = abi.Yer; float r = a * Mathf.Deg2Rad; K(o + new Vector3(Mathf.Sin(r) * uz, ky, Mathf.Cos(r) * uz), o + new Vector3(0, by, 0), fov); el = 0; }
        kadir.acik = false; C(-16, 1.7f, 1.56f, 1.49f, 26); yield return B(1); C(18, 1.6f, 1.45f, 1.5f, 27); yield return B(1); abi.poz = Poz.Kas; C(-10, 2.4f, 1.5f, 1.4f, 30); yield return B(1); abi.poz = Poz.Bekle; abi.jest = "kavus"; C(-14, 2.0f, 1.4f, 1.42f, 28); yield return B(1); abi.jest = "omuz"; yield return B(1);
        abi.jest = ""; kadir.acik = true; C(-8, 2.3f, 1.55f, 1.48f, 27); yield return B(1); abi.jest = "alin"; yield return B(1); abi.acik = false; kadir.Koy(28, 40, 0); kadir.bak = () => Oyun.kam.transform.position; C(12, 1.7f, 1.5f, 1.5f, 27); yield return B(1); Kapat(); el = 1;
    }
} }
