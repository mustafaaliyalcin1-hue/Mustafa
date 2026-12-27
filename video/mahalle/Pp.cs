using System.Collections; using UnityEngine; using static Mahalle.Harita;
namespace Mahalle { public static partial class Film {
    /// Kanal profil resmi için kare: Abi ve Kadir, düz renk önünde (kurguda dairenin içine oturur). Her duruş bir saniye.
    static IEnumerator Pp()
    {
        Sahne(28, 44, 10.2f); YayaYok(true); TrafikYok(true); var abi = Al("abi", 28, 40, 0); var kadir = Al("kadir", 27.5f, 39.62f, .1f); yield return B(1);
        var y = new Yapi { kemik = 0 }; y.Kutu(0, 2.5f, 0, 30, 14, .1f, 0xf2b91f, new Ay { yum = false }); var fon = new Nesne("Fon", y.Ag("Fon", 0)); fon.Koy(28, Zemin(28, 38.4f) - 1, 38.4f, 0); fon.Yaz(0);
        System.Func<Vector3> mercek = () => Oyun.kam.transform.position; Ac("pp"); el = 0; float zy = abi.Yer.y;
        void C(float x, float dx, float uz, float ky, float by, float fov) => K(new Vector3(x + dx, zy + ky, 40 + uz), new Vector3(x, zy + by, 39.8f), fov);
        abi.bak = mercek; kadir.bak = () => abi.Yuz; kadir.jest = "bel"; C(27.77f, .3f, 2.3f, 1.55f, 1.41f, 30); yield return B(1); C(27.77f, .1f, 2.3f, 1.52f, 1.42f, 29); yield return B(1);
        kadir.bak = mercek; C(27.77f, .15f, 2.3f, 1.52f, 1.42f, 29); yield return B(1); Kapat(); el = 1;
    }

    /// Kanal kapağı: çarşı, solda Abi sağda Kadir; ortası tabela için boş kalır.
    static IEnumerator Kapak()
    {
        Sahne(24, 14, 9.6f); YayaYok(true); TrafikYok(true); float y = Zemin(22, 9); var abi = Al("abi", 22, 9 - 3.05f, PI2); var kadir = Al("kadir", 22, 9 + 3.05f, PI2); kadir.jest = "bel"; abi.jest = "omuz"; yield return B(1.2f);
        abi.bak = () => Oyun.kam.transform.position; kadir.bak = () => abi.Yuz; K(new Vector3(28, y + 1.32f, 9), new Vector3(22, y + 1.24f, 9), 40); dofUz = 6; el = 0; Ac("kapak"); yield return B(1.5f); Kapat(); el = 1;
    }
} }
